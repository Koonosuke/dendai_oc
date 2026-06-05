import json
from pathlib import Path
from typing import AsyncGenerator, Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.llm import answer, answer_stream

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


@app.post("/ask/stream")
async def ask_stream(req: AskRequest):
    async def event_generator() -> AsyncGenerator[str, None]:
        try:
            if req.mode == "disaster":
                # 防災モードは一括配信（完全な文章を一度に表示）
                text = answer(req.question)
                yield f"data: {json.dumps({'delta': text, 'done': False})}\n\n"
            else:
                # 大学案内・研究室案内はストリーミング配信
                async for delta in answer_stream(req.question):
                    yield f"data: {json.dumps({'delta': delta, 'done': False})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
        finally:
            yield f"data: {json.dumps({'delta': '', 'done': True})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


if STATIC_DIR.exists():
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
