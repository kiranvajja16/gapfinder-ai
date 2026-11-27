
from fastapi import FastAPI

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
