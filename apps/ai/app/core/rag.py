from pydantic import BaseModel


class RetrievedChunk(BaseModel):
    source_id: str
    title: str
    content: str
    score: float


def retrieve_relevant_chunks(query: str, chunks: list[RetrievedChunk], min_score: float = 0.25) -> list[RetrievedChunk]:
    """Filter and rank retrieved chunks by relevance score."""
    filtered = [c for c in chunks if c.score >= min_score]
    return sorted(filtered, key=lambda c: c.score, reverse=True)[:5]


def build_grounded_prompts(query: str, chunks: list[RetrievedChunk]) -> tuple[str, str, bool]:
    """Build constrained system/user prompts and flag uncertainty when evidence is missing."""
    is_uncertain = len(chunks) == 0
    system_prompt = (
        "You are Cognexa, a GATE CSE AI tutor. Answer step-by-step using ONLY the provided "
        "knowledge-base context. Cite source titles. If context is insufficient, clearly state "
        "that you are uncertain rather than inventing facts."
    )
    if is_uncertain:
        user_prompt = f"Question: {query}\n\nContext: None available. State uncertainty clearly."
    else:
        context_block = "\n\n".join(f"[{c.title}] {c.content}" for c in chunks)
        user_prompt = f"Context:\n{context_block}\n\nQuestion: {query}"
    return system_prompt, user_prompt, is_uncertain
