import asyncio
from fastapi.testclient import TestClient

from app.main import MAX_HINT_BUFFER_CHARS, SAFE_HINT_FALLBACK, app, llm


def _hint_payload(correct_answer: str = "42") -> dict:
    return {
        "query": "Give me a hint",
        "mode": "hint",
        "hint_level": 1,
        "question_context": {
            "stem": "What is the answer?",
            "student_answer": "10",
            "correct_answer": correct_answer,
        },
    }


def test_clean_hint_emitted_after_validation(monkeypatch):
    async def fake_stream(prompt, user_prompt, history=None):
        yield "Think about "
        yield "the base case."

    monkeypatch.setattr(llm, "stream", fake_stream)
    client = TestClient(app)
    res = client.post("/tutor/ask/stream", json=_hint_payload("42"))
    assert res.status_code == 200
    assert "Think about the base case." in res.text
    assert res.text.index("event: meta") < res.text.index("event: token") < res.text.index("event: done")


def test_leaked_first_response_retries_and_emits_only_clean_retry(monkeypatch):
    calls = 0

    async def fake_stream(prompt, user_prompt, history=None):
        nonlocal calls
        calls += 1
        if calls == 1:
            yield "The answer is 42."
        else:
            yield "Try checking the boundary condition."

    monkeypatch.setattr(llm, "stream", fake_stream)
    client = TestClient(app)
    res = client.post("/tutor/ask/stream", json=_hint_payload("42"))
    assert res.status_code == 200
    assert calls == 2
    assert "42" not in res.text
    assert "Try checking the boundary condition." in res.text


def test_double_leak_emits_safe_fallback_without_answer(monkeypatch):
    async def fake_stream(prompt, user_prompt, history=None):
        yield "Still 42!"

    monkeypatch.setattr(llm, "stream", fake_stream)
    client = TestClient(app)
    res = client.post("/tutor/ask/stream", json=_hint_payload("42"))
    assert res.status_code == 200
    assert "42" not in res.text
    assert SAFE_HINT_FALLBACK in res.text


def test_provider_failure_does_not_expose_buffered_content(monkeypatch):
    async def fake_stream(prompt, user_prompt, history=None):
        yield "Partial secret 42"
        raise RuntimeError("upstream crash")

    monkeypatch.setattr(llm, "stream", fake_stream)
    client = TestClient(app)
    res = client.post("/tutor/ask/stream", json=_hint_payload("42"))
    assert res.status_code == 200
    assert "Partial secret" not in res.text
    assert "42" not in res.text
    assert "event: error" in res.text


def test_cancellation_prevents_retry(monkeypatch):
    calls = 0

    async def fake_stream(prompt, user_prompt, history=None):
        nonlocal calls
        calls += 1
        raise asyncio.CancelledError()
        yield ""

    monkeypatch.setattr(llm, "stream", fake_stream)
    client = TestClient(app)
    res = client.post("/tutor/ask/stream", json=_hint_payload("42"))
    assert res.status_code == 200
    assert calls == 1
    assert "event: token" not in res.text


def test_buffer_limit_enforced(monkeypatch):
    async def fake_stream(prompt, user_prompt, history=None):
        yield "a" * (MAX_HINT_BUFFER_CHARS + 500)

    monkeypatch.setattr(llm, "stream", fake_stream)
    client = TestClient(app)
    res = client.post("/tutor/ask/stream", json=_hint_payload("42"))
    assert res.status_code == 200
    assert "a" * MAX_HINT_BUFFER_CHARS in res.text
    assert "a" * (MAX_HINT_BUFFER_CHARS + 1) not in res.text


def test_non_hint_mode_streams_directly(monkeypatch):
    async def fake_stream(prompt, user_prompt, history=None):
        yield "Step 1. "
        yield "Answer is 42."

    monkeypatch.setattr(llm, "stream", fake_stream)
    client = TestClient(app)
    res = client.post(
        "/tutor/ask/stream",
        json={"query": "Explain", "mode": "explain", "question_context": {"correct_answer": "42"}},
    )
    assert res.status_code == 200
    assert "Step 1. " in res.text
    assert "Answer is 42." in res.text
