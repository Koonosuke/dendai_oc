from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.llm import answer

app = FastAPI(title="TDU Offline Campus & Disaster Guide AI")

STATIC_DIR = Path(__file__).parent / "static"


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1)
    mode: Optional[Literal["campus", "lab", "disaster"]] = None


class AskResponse(BaseModel):
    answer: str
    sources: list[str]
    offline: bool


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/ask", response_model=AskResponse)
def ask(req: AskRequest) -> AskResponse:
    try:
        text = answer(req.question)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"LLM backend error: {e}")
    return AskResponse(answer=text, sources=[], offline=True)


if STATIC_DIR.exists():
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
