import json
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.llm_adapter import LLMAdapter
from app.core.schemas import SseErrorPayload, SseMetaPayload, SseTokenPayload
from app.core.streaming import format_sse_event
from app.main import app


def test_shared_sse_fixture_parity():
    fixture_path = (
        Path(__file__).resolve().parents[3]
        / "packages"
        / "assistant-contracts"
        / "fixtures"
        / "sse-events.json"
    )
    fixture = json.loads(fixture_path.read_text(encoding="utf-8"))

    meta = SseMetaPayload.model_validate(fixture["meta"])
    assert meta.conversationId == "conv-123"
    assert meta.is_uncertain is False
    assert len(meta.citations) == 1

    token = SseTokenPayload.model_validate(fixture["token"])
    assert token.text == "Hello "

    err = SseErrorPayload.model_validate(fixture["error"])
    assert "Unable" in err.message

    formatted = format_sse_event("token", {"text": token.text})
    assert formatted.startswith("event: token\ndata: ")
    assert formatted.endswith("\n\n")


def test_malformed_sse_payloads_rejected():
    with pytest.raises(ValidationError):
        SseMetaPayload.model_validate({"is_uncertain": "not-a-bool"})

    with pytest.raises(ValidationError):
        SseTokenPayload.model_validate({"text": 123})

    with pytest.raises(ValidationError):
        SseErrorPayload.model_validate({"message": ""})


def test_malformed_tutor_request_returns_422():
    client = TestClient(app)
    res = client.post("/tutor/ask", json={"query": ""})
    assert res.status_code == 422


def test_core_modules_do_not_import_cognexa_domain():
    core_dir = Path(__file__).resolve().parents[1] / "app" / "core"
    for py_file in core_dir.glob("*.py"):
        content = py_file.read_text(encoding="utf-8")
        assert "domains.cognexa" not in content
        assert "app.intent" not in content
        assert "app.prompts" not in content


@pytest.mark.anyio
async def test_generic_llm_adapter_offline_fallback():
    adapter = LLMAdapter()
    adapter.api_key = ""
    out = await adapter.generate("sys", "usr")
    assert "Offline/Mock Tutor" in out

    chunks = [c async for c in adapter.stream("sys", "usr")]
    assert len(chunks) > 0
