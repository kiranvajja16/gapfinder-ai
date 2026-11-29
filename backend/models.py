
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Float,
    Text,
    ForeignKey,
    JSON
)
from sqlalchemy.sql import func

from database import Base


# Student account model
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# Syllabus topic model
class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, index=True)

    # Each topic belongs to a student
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Subject and topic information
    subject = Column(String(150), nullable=False)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)

    # Exam importance in percentage (0 to 100)
    exam_weightage = Column(Float, default=0.0, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())



# Document and syllabus topic mapping model
class DocumentTopicMapping(Base):
    __tablename__ = "document_topic_mappings"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    topic_id = Column(
        Integer,
        ForeignKey("topics.id"),
        nullable=False
    )

    document_name = Column(String(255), nullable=False)

    coverage_status = Column(
        String(50),
        default="not_assessed",
        nullable=False
    )

    confidence_score = Column(Float, default=0.0)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# Diagnostic quiz model
class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    subject = Column(String(150), nullable=False)
    title = Column(String(255), nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# Questions belonging to a quiz
class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(Integer, primary_key=True, index=True)

    quiz_id = Column(
        Integer,
        ForeignKey("quizzes.id"),
        nullable=False
    )

    topic_id = Column(
        Integer,
        ForeignKey("topics.id"),
        nullable=True
    )

    question_text = Column(Text, nullable=False)

    # Stores multiple-choice options
    options = Column(JSON, nullable=False)

    # Correct answer is stored privately
    correct_answer = Column(String(500), nullable=False)

    explanation = Column(Text, nullable=False)

    source_filename = Column(String(255), nullable=True)
    source_page = Column(Integer, nullable=True)


# Student quiz answers
class QuizAnswer(Base):
    __tablename__ = "quiz_answers"

    id = Column(Integer, primary_key=True, index=True)

    question_id = Column(
        Integer,
        ForeignKey("quiz_questions.id"),
        nullable=False
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    selected_answer = Column(String(500), nullable=False)

    is_correct = Column(Integer, nullable=False)

    submitted_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

