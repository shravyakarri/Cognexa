from fastapi.testclient import TestClient
from app.main import app
from app.domains.cognexa.prompts import build_mode_prompt

client = TestClient(app)


def test_hint_prompts_forbid_final_answer() -> None:
    for lvl in (1, 2, 3):
        p = build_mode_prompt("hint", hint_level=lvl)
        assert "NO final answer" in p or "Do NOT reveal the final answer" in p


def test_stream_yields_meta_tokens_done_and_uncertainty() -> None:
    with client.stream(
        "POST",
        "/tutor/ask/stream",
        json={"query": "Explain Round Robin", "mode": "hint", "hint_level": 2, "context_chunks": []},
    ) as resp:
        assert resp.status_code == 200
        body = "".join(resp.iter_text())
        assert "event: meta" in body
        assert '"is_uncertain": true' in body
        assert "event: token" in body
        assert "event: done" in body
