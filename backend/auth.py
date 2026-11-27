
import os
from datetime import datetime, timedelta, timezone

from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from database import get_db
from models import User

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-this-secret")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

bearer_scheme = HTTPBearer()


# Hash the password using PBKDF2
def hash_password(password: str) -> str:
    from hashlib import pbkdf2_hmac
    import os

    salt = os.urandom(16)
    hashed = pbkdf2_hmac("sha256", password.encode(), salt, 100000)

    return salt.hex() + ":" + hashed.hex()


# Verify the password
def verify_password(password: str, stored_password: str) -> bool:
    from hashlib import pbkdf2_hmac
    import hmac

    salt_hex, hash_hex = stored_password.split(":")
    salt = bytes.fromhex(salt_hex)

    new_hash = pbkdf2_hmac("sha256", password.encode(), salt, 100000)

    return hmac.compare_digest(new_hash.hex(), hash_hex)


# Generate JWT access token
def create_access_token(user_id: int):
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Invalid or expired token"
    )

    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload.get("sub"))
    except (JWTError, ValueError, TypeError):
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise credentials_exception

    return user