from fastapi.testclient import TestClient

from app.core.rag import RetrievedChunk, retrieve_relevant_chunks
from app.domains.cognexa.prompts import build_mode_prompt
from app.main import app, llm


def test_rag_threshold_and_top_five():
    chunks = [
        RetrievedChunk(source_id=f"s{i}", title=f"T{i}", content=f"C{i}", score=0.2 + i * 0.1)
        for i in range(8)
    ]
    # score < 0.25 (s0=0.2) is filtered out; remaining 7 are sorted desc and capped at 5
    res = retrieve_relevant_chunks("query", chunks)
    assert len(res) == 5
    assert res[0].source_id == "s7"
    assert all(c.score >= 0.25 for c in res)


def test_all_tutor_modes_build_prompts():
    for mode in ("explain", "hint", "solution", "check", "simpler"):
        prompt = build_mode_prompt(mode, hint_level=2, question_stem="Q?", student_answer="A")
        assert "Q?" in prompt


def test_stream_error_does_not_leak_internal_exception(monkeypatch):
    async def failing_stream(*args, **kwargs):
        raise RuntimeError("SECRET_API_KEY_LEAK")
        yield ""

    monkeypatch.setattr(llm, "stream", failing_stream)
    client = TestClient(app)
    res = client.post("/tutor/ask/stream", json={"query": "Explain paging", "mode": "explain"})
    assert res.status_code == 200
    assert "event: error" in res.text
    assert "Unable to complete response right now." in res.text
    assert "SECRET_API_KEY_LEAK" not in res.text
