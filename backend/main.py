
from fastapi import FastAPI, Depends, HTTPException, status
from sqlalchemy.orm import Session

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
