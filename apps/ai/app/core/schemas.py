from pydantic import BaseModel, Field


class HistoryMessage(BaseModel):
    role: str
    content: str


class RetrievedChunk(BaseModel):
    source_id: str
    title: str
    content: str
    score: float


class Citation(BaseModel):
    source_id: str
    title: str


class SseMetaPayload(BaseModel):
    conversationId: str | None = None
    citations: list[Citation] = Field(default_factory=list)
    is_uncertain: bool
    mode: str | None = None
    action: dict[str, object] | None = None


class SseTokenPayload(BaseModel):
    text: str


class SseErrorPayload(BaseModel):
    message: str = Field(min_length=1)
