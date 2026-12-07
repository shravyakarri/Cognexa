import asyncio
import json
import logging
import re
import uuid
from collections.abc import AsyncIterator
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.core.llm_adapter import LLMAdapter
from app.core.rag import RetrievedChunk, build_grounded_prompts, retrieve_relevant_chunks
from app.core.schemas import Citation, HistoryMessage
from app.core.streaming import format_sse_event
from app.domains.cognexa.intent import detect_intent
from app.domains.cognexa.prompts import TutorMode, build_mode_prompt

logger = logging.getLogger("cognexa.ai")
app = FastAPI(title="Cognexa AI Service", version="0.3.0")
llm = LLMAdapter()


class HistoryMessage(BaseModel):
    role: str
    content: str


class QuestionContext(BaseModel):
    stem: str | None = None
    student_answer: str | None = None
    correct_answer: str | None = None


class TutorAskRequest(BaseModel):
    query: str = Field(min_length=1)
    context_chunks: list[RetrievedChunk] = Field(default_factory=list)
    mode: TutorMode = "explain"
    hint_level: int = Field(default=1, ge=1, le=3)
    history: list[HistoryMessage] = Field(default_factory=list)
    question_context: QuestionContext | None = None


class Citation(BaseModel):
    source_id: str
    title: str


class TutorAskResponse(BaseModel):
    answer: str
    citations: list[Citation]
    is_uncertain: bool


@app.get("/health")
def health() -> dict[str, str]:
    """Liveness check for the AI orchestration service."""
    return {"status": "ok", "service": "cognexa-ai"}


@app.post("/tutor/ask", response_model=TutorAskResponse)
async def tutor_ask(payload: TutorAskRequest) -> TutorAskResponse:
    ranked = retrieve_relevant_chunks(payload.query, payload.context_chunks)
    system_prompt, user_prompt, is_uncertain = build_grounded_prompts(payload.query, ranked)
    answer = await llm.generate(system_prompt, user_prompt)
    citations = [Citation(source_id=c.source_id, title=c.title) for c in ranked]
    return TutorAskResponse(answer=answer, citations=citations, is_uncertain=is_uncertain)


def _sse_event(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


MAX_HINT_BUFFER_CHARS = 16_000
SAFE_HINT_FALLBACK = (
    "Let's focus on the underlying concept first. "
    "Try breaking the problem into smaller steps and check your assumptions."
)


def _contains_answer(text: str, correct_ans: str) -> bool:
    needle = correct_ans.strip().lower()
    return bool(needle) and needle in text.lower()


async def _collect_bounded(
    prompt: str,
    user_prompt: str,
    history: list[dict[str, str]],
    request: Request,
    max_chars: int = MAX_HINT_BUFFER_CHARS,
) -> str:
    collected: list[str] = []
    total = 0
    async for delta in llm.stream(prompt, user_prompt, history):
        if await request.is_disconnected():
            raise asyncio.CancelledError()
        if total + len(delta) > max_chars:
            remaining = max_chars - total
            if remaining > 0:
                collected.append(delta[:remaining])
            break
        collected.append(delta)
        total += len(delta)
    return "".join(collected)


_VALID_REQUEST_ID = re.compile(r"^[a-zA-Z0-9._-]{8,64}$")


def _resolve_request_id(raw: str | None) -> str:
    if raw and _VALID_REQUEST_ID.match(raw):
        return raw
    return str(uuid.uuid4())


@app.post("/tutor/ask/stream")
async def tutor_ask_stream(payload: TutorAskRequest, request: Request) -> StreamingResponse:
    request_id = _resolve_request_id(request.headers.get("x-request-id"))
    logger.info("tutor_ask_stream started request_id=%s mode=%s", request_id, payload.mode)
    ranked = retrieve_relevant_chunks(payload.query, payload.context_chunks)
    _, user_prompt, is_uncertain = build_grounded_prompts(payload.query, ranked)
    citations = [{"source_id": c.source_id, "title": c.title} for c in ranked]
    history = [{"role": m.role, "content": m.content} for m in payload.history[-8:]]

    system_prompt = build_mode_prompt(
        mode=payload.mode,
        hint_level=payload.hint_level,
        question_stem=payload.question_context.stem if payload.question_context else None,
        student_answer=payload.question_context.student_answer if payload.question_context else None,
    )

    action = detect_intent(payload.query, payload.mode)

    async def event_generator() -> AsyncIterator[str]:
        yield _sse_event(
            "meta",
            {
                "citations": citations,
                "is_uncertain": is_uncertain,
                "mode": payload.mode,
                "hintLevel": payload.hint_level if payload.mode == "hint" else None,
                "action": action.model_dump() if action else None,
            },
        )
        try:
            correct_ans = payload.question_context.correct_answer if payload.question_context else None
            if payload.mode == "hint" and correct_ans and correct_ans.strip():
                buffered = await _collect_bounded(system_prompt, user_prompt, history, request)
                if _contains_answer(buffered, correct_ans):
                    logger.warning("Hint mode output contained answer; retrying with stricter prompt.")
                    if await request.is_disconnected():
                        return
                    stricter = build_mode_prompt(
                        mode="hint",
                        hint_level=payload.hint_level,
                        question_stem=payload.question_context.stem if payload.question_context else None,
                        student_answer=payload.question_context.student_answer if payload.question_context else None,
                        strict_no_answer=True,
                    )
                    retry_buffered = await _collect_bounded(stricter, user_prompt, history, request)
                    final_text = (
                        SAFE_HINT_FALLBACK
                        if _contains_answer(retry_buffered, correct_ans) or not retry_buffered.strip()
                        else retry_buffered
                    )
                else:
                    final_text = buffered

                if final_text:
                    yield format_sse_event("token", {"text": final_text})
            else:
                async for delta in llm.stream(system_prompt, user_prompt, history):
                    if await request.is_disconnected():
                        return
                    yield format_sse_event("token", {"text": delta})

            yield format_sse_event("done", {})
        except asyncio.CancelledError:
            return
        except Exception:
            logger.exception("Error while streaming tutor response")
            yield format_sse_event("error", {"message": "Unable to complete response right now."})

    return StreamingResponse(event_generator(), media_type="text/event-stream")
