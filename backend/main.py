import os
import uuid

from fastapi import UploadFile, File,FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ingestion import process_pdf
from rag_engine import (
    add_chunks_to_vector_db,
    answer_question,
    analyze_topic_coverage,
    generate_diagnostic_questions
)
from pydantic import BaseModel


class QuizAnswerRequest(BaseModel):
    question_id: int
    selected_answer: str


class RevisionPlanRequest(BaseModel):
    study_time_minutes: int = 120


class ChatRequest(BaseModel):
    question: str


from database import Base, engine, get_db
from models import (
    User,
    Topic,
    DocumentTopicMapping,
    Quiz,
    QuizQuestion,
    QuizAnswer
)
from schemas import (
    RegisterRequest,
    LoginRequest,
    UserResponse,
    TokenResponse
)
from auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="GapFinder AI",
    description="AI-Powered Diagnostic Study Assistant",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "Welcome to GapFinder AI!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


# Student registration
@app.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(data: RegisterRequest, db: Session = Depends(get_db)):

    if len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters"
        )

    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_user = User(
        name=data.name,
        email=data.email,
        hashed_password=hash_password(data.password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# Student login
@app.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):

    user = db.query(User).filter(
        User.email == data.email
    ).first()

    if not user or not verify_password(
        data.password, user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password"
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer"
    }


# Protected student profile
@app.get("/me", response_model=UserResponse)
def get_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user



UPLOAD_DIR = "uploads"


@app.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    # Accept PDF files only
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    # Read uploaded file
    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded PDF is empty"
        )

    # Limit upload size to 15 MB
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="PDF size must be less than 15 MB"
        )

    # Create a separate folder for each student
    user_folder = os.path.join(UPLOAD_DIR, str(current_user.id))
    os.makedirs(user_folder, exist_ok=True)

    # Generate a unique filename
    stored_filename = f"{uuid.uuid4().hex}.pdf"
    file_path = os.path.join(user_folder, stored_filename)

    try:
        # Save uploaded PDF
        with open(file_path, "wb") as pdf_file:
            pdf_file.write(content)

        # Extract text and create chunks
        result = process_pdf(
            file_path=file_path,
            filename=file.filename,
            user_id=current_user.id
        )

        stored_chunks = add_chunks_to_vector_db(
            result["chunks"]
        )

        return {
            "message": "PDF uploaded and processed successfully",
            "original_filename": file.filename,
            "student_id": current_user.id,
            "total_pages": result["total_pages"],
            "total_chunks": result["total_chunks"],
            "chunks_preview": result["chunks"][:3],
            "stored_chunks": stored_chunks,
        }

    except Exception as error:
        if os.path.exists(file_path):
            os.remove(file_path)

        raise HTTPException(
            status_code=400,
            detail=f"Could not process PDF: {str(error)}"
        )

    finally:
        await file.close()



class QuestionRequest(BaseModel):
    question: str


@app.post("/chat/ask")
def ask_question(
    data: QuestionRequest,
    current_user: User = Depends(get_current_user)
):
    if not data.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    try:
        result = answer_question(
            question=data.question,
            user_id=current_user.id
        )

        return result

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"AI processing failed: {str(error)}"
        )


# Request schema for creating syllabus topics
class TopicCreate(BaseModel):
    subject: str
    name: str
    description: str | None = None
    exam_weightage: float = 0.0


# Create a syllabus topic
@app.post("/topics")
def create_topic(
    data: TopicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not data.subject.strip() or not data.name.strip():
        raise HTTPException(
            status_code=400,
            detail="Subject and topic name are required"
        )

    if not 0 <= data.exam_weightage <= 100:
        raise HTTPException(
            status_code=400,
            detail="Exam weightage must be between 0 and 100"
        )

    topic = Topic(
        user_id=current_user.id,
        subject=data.subject.strip(),
        name=data.name.strip(),
        description=data.description,
        exam_weightage=data.exam_weightage
    )

    db.add(topic)
    db.commit()
    db.refresh(topic)

    return {
        "message": "Topic created successfully",
        "topic": {
            "id": topic.id,
            "subject": topic.subject,
            "name": topic.name,
            "description": topic.description,
            "exam_weightage": topic.exam_weightage
        }
    }


# Get topics belonging to the logged-in student
@app.get("/topics")
def get_topics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topics = db.query(Topic).filter(
        Topic.user_id == current_user.id
    ).all()

    return {
        "total_topics": len(topics),
        "topics": topics
    }



# Request schema for document-topic mapping
class TopicMappingRequest(BaseModel):
    topic_id: int
    document_name: str
    coverage_status: str
    confidence_score: float = 0.0


# Create document-topic mapping
@app.post("/topic-mappings")
def create_topic_mapping(
    data: TopicMappingRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if data.coverage_status not in [
        "covered",
        "partially_covered",
        "not_found"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Invalid coverage status"
        )

    if not 0 <= data.confidence_score <= 1:
        raise HTTPException(
            status_code=400,
            detail="Confidence score must be between 0 and 1"
        )

    topic = db.query(Topic).filter(
        Topic.id == data.topic_id,
        Topic.user_id == current_user.id
    ).first()

    if not topic:
        raise HTTPException(
            status_code=404,
            detail="Topic not found"
        )

    mapping = DocumentTopicMapping(
        user_id=current_user.id,
        topic_id=data.topic_id,
        document_name=data.document_name,
        coverage_status=data.coverage_status,
        confidence_score=data.confidence_score
    )

    db.add(mapping)
    db.commit()
    db.refresh(mapping)

    return {
        "message": "Topic mapping created successfully",
        "mapping_id": mapping.id,
        "topic": topic.name,
        "document": mapping.document_name,
        "coverage_status": mapping.coverage_status,
        "confidence_score": mapping.confidence_score
    }


# Get document-topic mappings for the logged-in student
@app.get("/topic-mappings")
def get_topic_mappings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    mappings = db.query(DocumentTopicMapping).filter(
        DocumentTopicMapping.user_id == current_user.id
    ).all()

    return {
        "total_mappings": len(mappings),
        "mappings": [
            {
                "id": mapping.id,
                "topic_id": mapping.topic_id,
                "document_name": mapping.document_name,
                "coverage_status": mapping.coverage_status,
                "confidence_score": mapping.confidence_score
            }
            for mapping in mappings
        ]
    }



# Automatically analyze syllabus topic coverage using AI
@app.post("/topics/{topic_id}/analyze")
def analyze_topic(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find the topic belonging to the logged-in student
    topic = db.query(Topic).filter(
        Topic.id == topic_id,
        Topic.user_id == current_user.id
    ).first()

    if not topic:
        raise HTTPException(
            status_code=404,
            detail="Topic not found"
        )

    try:
        # Ask AI to analyze uploaded study materials
        result = analyze_topic_coverage(
            topic_name=topic.name,
            subject=topic.subject,
            user_id=current_user.id
        )

        # Save the analysis in the database
        mapping = DocumentTopicMapping(
            user_id=current_user.id,
            topic_id=topic.id,
            document_name="Uploaded study materials",
            coverage_status=result["coverage_status"],
            confidence_score=result["confidence_score"]
        )

        db.add(mapping)
        db.commit()
        db.refresh(mapping)

        return {
            "message": "Topic analysis completed successfully",
            "topic": topic.name,
            "subject": topic.subject,
            "coverage_status": result["coverage_status"],
            "confidence_score": result["confidence_score"],
            "evidence": result["evidence"],
            "mapping_id": mapping.id
        }

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Topic analysis failed: {str(error)}"
        )


# Request schema for generating a quiz
class QuizGenerateRequest(BaseModel):
    topic_id: int
    number_of_questions: int = 5


# Generate a diagnostic quiz
@app.post("/quizzes/generate")
def generate_quiz(
    data: QuizGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not 1 <= data.number_of_questions <= 10:
        raise HTTPException(
            status_code=400,
            detail="Question count must be between 1 and 10"
        )

    # Find the student's topic
    topic = db.query(Topic).filter(
        Topic.id == data.topic_id,
        Topic.user_id == current_user.id
    ).first()

    if not topic:
        raise HTTPException(
            status_code=404,
            detail="Syllabus topic not found"
        )

    try:
        # Generate questions using uploaded study materials
        questions = generate_diagnostic_questions(
            topic_name=topic.name,
            subject=topic.subject,
            user_id=current_user.id,
            number_of_questions=data.number_of_questions
        )

        # Create quiz record
        quiz = Quiz(
            user_id=current_user.id,
            subject=topic.subject,
            title=f"{topic.name} Diagnostic Quiz"
        )

        db.add(quiz)
        db.flush()

        # Save questions in database
        saved_questions = []

        for item in questions:
            question = QuizQuestion(
                quiz_id=quiz.id,
                topic_id=topic.id,
                question_text=item["question"],
                options=item["options"],
                correct_answer=item["correct_answer"],
                explanation=item["explanation"],
                source_filename=item["source_filename"],
                source_page=item["source_page"]
            )

            db.add(question)
            saved_questions.append(question)

        db.commit()

        for question in saved_questions:
            db.refresh(question)

        # Never expose correct answers before submission
        return {
            "message": "Quiz generated successfully",
            "quiz_id": quiz.id,
            "subject": topic.subject,
            "topic": topic.name,
            "total_questions": len(saved_questions),
            "questions": [
                {
                    "question_id": question.id,
                    "question": question.question_text,
                    "options": question.options,
                    "source": {
                        "filename": question.source_filename,
                        "page": question.source_page
                    }
                }
                for question in saved_questions
            ]
        }

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Quiz generation failed: {str(error)}"
        )



@app.post("/quizzes/{quiz_id}/submit")
def submit_quiz_answer(
    quiz_id: int,
    data: QuizAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find quiz belonging to the logged-in student
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id,
        Quiz.user_id == current_user.id
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=404,
            detail="Quiz not found"
        )

    # Find the question inside this quiz
    question = db.query(QuizQuestion).filter(
        QuizQuestion.id == data.question_id,
        QuizQuestion.quiz_id == quiz_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=404,
            detail="Question not found in this quiz"
        )

    # Validate selected option
    selected_answer = data.selected_answer.strip().upper()

    if selected_answer not in ["A", "B", "C", "D"]:
        raise HTTPException(
            status_code=400,
            detail="Select a valid option: A, B, C, or D"
        )

    if selected_answer not in question.options:
        raise HTTPException(
            status_code=400,
            detail="Selected option does not exist"
        )

    # Evaluate answer
    is_correct = (
        selected_answer == question.correct_answer.strip().upper()
    )

    try:
        # Update an existing submission or create a new one
        existing_answer = db.query(QuizAnswer).filter(
            QuizAnswer.question_id == question.id,
            QuizAnswer.user_id == current_user.id
        ).first()

        if existing_answer:
            existing_answer.selected_answer = selected_answer
            existing_answer.is_correct = int(is_correct)
        else:
            answer = QuizAnswer(
                question_id=question.id,
                user_id=current_user.id,
                selected_answer=selected_answer,
                is_correct=int(is_correct)
            )
            db.add(answer)

        db.commit()

        return {
            "message": "Answer evaluated successfully",
            "question_id": question.id,
            "selected_answer": selected_answer,
            "is_correct": is_correct,
            "correct_answer": question.correct_answer,
            "explanation": question.explanation,
            "source": {
                "filename": question.source_filename,
                "page": question.source_page
            }
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not save quiz answer"
        )


@app.get("/analytics/topic-performance")
def get_topic_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Get all topics belonging to this student
    topics = db.query(Topic).filter(
        Topic.user_id == current_user.id
    ).all()

    performance = []

    for topic in topics:

        # Get all quiz questions associated with this topic
        questions = db.query(QuizQuestion).join(
            Quiz, QuizQuestion.quiz_id == Quiz.id
        ).filter(
            Quiz.user_id == current_user.id,
            QuizQuestion.topic_id == topic.id
        ).all()

        total_questions = len(questions)

        if total_questions == 0:
            performance.append({
                "topic_id": topic.id,
                "topic": topic.name,
                "subject": topic.subject,
                "total_questions": 0,
                "attempted": 0,
                "correct": 0,
                "accuracy": 0,
                "knowledge_level": "Not Attempted"
            })
            continue

        question_ids = [q.id for q in questions]

        # Get the student's submitted answers
        answers = db.query(QuizAnswer).filter(
            QuizAnswer.user_id == current_user.id,
            QuizAnswer.question_id.in_(question_ids)
        ).all()

        attempted = len(answers)
        correct = sum(
            1 for answer in answers if answer.is_correct == 1
        )

        accuracy = (
            round((correct / attempted) * 100, 2)
            if attempted > 0 else 0
        )

        if attempted == 0:
            knowledge_level = "Not Attempted"
        elif accuracy < 50:
            knowledge_level = "Weak"
        elif accuracy < 80:
            knowledge_level = "Medium"
        else:
            knowledge_level = "Strong"

        performance.append({
            "topic_id": topic.id,
            "topic": topic.name,
            "subject": topic.subject,
            "total_questions": total_questions,
            "attempted": attempted,
            "correct": correct,
            "accuracy": accuracy,
            "knowledge_level": knowledge_level
        })

    return {
        "total_topics": len(topics),
        "topic_performance": performance
    }


@app.post("/revision-plan/generate")
def generate_revision_plan(
    data: RevisionPlanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not 15 <= data.study_time_minutes <= 1440:
        raise HTTPException(
            status_code=400,
            detail="Study time must be between 15 and 1440 minutes"
        )

    topics = db.query(Topic).filter(
        Topic.user_id == current_user.id
    ).all()

    if not topics:
        raise HTTPException(
            status_code=404,
            detail="No syllabus topics found. Add topics first."
        )

    revision_topics = []

    for topic in topics:

        # Find quiz questions for this topic
        questions = db.query(QuizQuestion).join(
            Quiz, QuizQuestion.quiz_id == Quiz.id
        ).filter(
            Quiz.user_id == current_user.id,
            QuizQuestion.topic_id == topic.id
        ).all()

        question_ids = [q.id for q in questions]

        answers = []

        if question_ids:
            answers = db.query(QuizAnswer).filter(
                QuizAnswer.user_id == current_user.id,
                QuizAnswer.question_id.in_(question_ids)
            ).all()

        attempted = len(answers)

        correct = sum(
            1 for answer in answers
            if answer.is_correct == 1
        )

        accuracy = (
            correct / attempted
            if attempted > 0 else 0
        )

        # Calculate priority using exam weightage
        priority_score = (
            (1 - accuracy) * topic.exam_weightage
        )

        if attempted == 0:
            knowledge_level = "Not Attempted"
            recommendation = "Study this topic and attempt a diagnostic quiz."
        elif accuracy < 0.50:
            knowledge_level = "Weak"
            recommendation = "Relearn the fundamentals and practice questions."
        elif accuracy < 0.80:
            knowledge_level = "Medium"
            recommendation = "Revise important concepts and solve practice questions."
        else:
            knowledge_level = "Strong"
            recommendation = "Maintain your understanding with quick revision."

        revision_topics.append({
            "topic_id": topic.id,
            "topic": topic.name,
            "subject": topic.subject,
            "accuracy": round(accuracy * 100, 2),
            "exam_weightage": topic.exam_weightage,
            "knowledge_level": knowledge_level,
            "priority_score": round(priority_score, 2),
            "recommendation": recommendation
        })

    # Highest priority topics come first
    revision_topics.sort(
        key=lambda item: item["priority_score"],
        reverse=True
    )

    total_priority = sum(
        item["priority_score"]
        for item in revision_topics
    )

    # Allocate available study time proportionally
    for item in revision_topics:
        if total_priority > 0:
            allocated_minutes = round(
                data.study_time_minutes
                * item["priority_score"]
                / total_priority
            )
        else:
            allocated_minutes = 0

        item["allocated_minutes"] = allocated_minutes

    return {
        "message": "Personalized revision plan generated successfully",
        "total_study_time_minutes": data.study_time_minutes,
        "total_topics": len(revision_topics),
        "revision_plan": revision_topics
    }


@app.get("/revision-plan/summary")
def revision_plan_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topics = db.query(Topic).filter(
        Topic.user_id == current_user.id
    ).all()

    summary = {
        "Weak": 0,
        "Medium": 0,
        "Strong": 0,
        "Not Attempted": 0
    }

    for topic in topics:

        questions = db.query(QuizQuestion).join(
            Quiz, QuizQuestion.quiz_id == Quiz.id
        ).filter(
            Quiz.user_id == current_user.id,
            QuizQuestion.topic_id == topic.id
        ).all()

        question_ids = [q.id for q in questions]

        answers = []

        if question_ids:
            answers = db.query(QuizAnswer).filter(
                QuizAnswer.user_id == current_user.id,
                QuizAnswer.question_id.in_(question_ids)
            ).all()

        if not answers:
            summary["Not Attempted"] += 1
            continue

        accuracy = (
            sum(a.is_correct == 1 for a in answers)
            / len(answers)
        )

        if accuracy < 0.50:
            summary["Weak"] += 1
        elif accuracy < 0.80:
            summary["Medium"] += 1
        else:
            summary["Strong"] += 1

    return {
        "total_topics": len(topics),
        "knowledge_summary": summary
    }


@app.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topics = db.query(Topic).filter(
        Topic.user_id == current_user.id
    ).all()

    total_quizzes = db.query(Quiz).filter(
        Quiz.user_id == current_user.id
    ).count()

    total_questions = db.query(QuizQuestion).join(
        Quiz, QuizQuestion.quiz_id == Quiz.id
    ).filter(
        Quiz.user_id == current_user.id
    ).count()

    total_answers = db.query(QuizAnswer).filter(
        QuizAnswer.user_id == current_user.id
    ).count()

    correct_answers = db.query(QuizAnswer).filter(
        QuizAnswer.user_id == current_user.id,
        QuizAnswer.is_correct == 1
    ).count()

    accuracy = (
        round((correct_answers / total_answers) * 100, 2)
        if total_answers else 0
    )

    weak_topics = 0
    medium_topics = 0
    strong_topics = 0
    unattempted_topics = 0

    for topic in topics:

        questions = db.query(QuizQuestion).join(
            Quiz, QuizQuestion.quiz_id == Quiz.id
        ).filter(
            Quiz.user_id == current_user.id,
            QuizQuestion.topic_id == topic.id
        ).all()

        ids = [q.id for q in questions]

        answers = []

        if ids:
            answers = db.query(QuizAnswer).filter(
                QuizAnswer.user_id == current_user.id,
                QuizAnswer.question_id.in_(ids)
            ).all()

        if not answers:
            unattempted_topics += 1
            continue

        score = sum(
            a.is_correct == 1 for a in answers
        ) / len(answers)

        if score < 0.50:
            weak_topics += 1
        elif score < 0.80:
            medium_topics += 1
        else:
            strong_topics += 1

    return {
        "student": {
            "name": current_user.name,
            "email": current_user.email
        },
        "statistics": {
            "total_topics": len(topics),
            "total_quizzes": total_quizzes,
            "total_questions": total_questions,
            "attempted_questions": total_answers,
            "correct_answers": correct_answers,
            "overall_accuracy": accuracy
        },
        "knowledge_gaps": {
            "weak_topics": weak_topics,
            "medium_topics": medium_topics,
            "strong_topics": strong_topics,
            "unattempted_topics": unattempted_topics
        }
    }


@app.get("/documents")
def list_documents(
    current_user: User = Depends(get_current_user)
):
    from rag_engine import collection

    results = collection.get(
        where={"user_id": str(current_user.id)},
        include=["metadatas"]
    )

    documents = {}

    for metadata in results.get("metadatas", []):
        filename = metadata["filename"]

        if filename not in documents:
            documents[filename] = {
                "filename": filename,
                "total_chunks": 0,
                "pages": set()
            }

        documents[filename]["total_chunks"] += 1
        documents[filename]["pages"].add(
            metadata["page_number"]
        )

    return {
        "total_documents": len(documents),
        "documents": [
            {
                "filename": item["filename"],
                "total_chunks": item["total_chunks"],
                "total_pages": len(item["pages"])
            }
            for item in documents.values()
        ]
    }




@app.post("/chat/ask")
def chat_with_study_material(
    data: ChatRequest,
    current_user: User = Depends(get_current_user)
):
    if not data.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    try:
        result = answer_question(
            question=data.question,
            user_id=current_user.id
        )

        return result

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Could not generate an answer. Please try again."
        )
