import os
import uuid

from fastapi import UploadFile, File,FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ingestion import process_pdf
from rag_engine import add_chunks_to_vector_db, answer_question
from pydantic import BaseModel

from database import Base, engine, get_db
from models import User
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

