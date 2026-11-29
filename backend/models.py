
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Float,
    Text,
    ForeignKey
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
