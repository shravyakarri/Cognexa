from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_tutor_ask_flags_uncertainty_when_no_context() -> None:
    resp = client.post("/tutor/ask", json={"query": "What is Round Robin?", "context_chunks": []})
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_uncertain"] is True
    assert data["citations"] == []


def test_tutor_ask_returns_citations_when_context_provided() -> None:
    resp = client.post(
        "/tutor/ask",
        json={
            "query": "Explain Round Robin scheduling",
            "context_chunks": [
                {
                    "source_id": "src-1",
                    "title": "OS CPU Scheduling",
                    "content": "Round Robin assigns a fixed time quantum to each process.",
                    "score": 0.9,
                }
            ],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_uncertain"] is False
    assert len(data["citations"]) == 1
    assert data["citations"][0]["title"] == "OS CPU Scheduling"
