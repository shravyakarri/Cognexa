from app.main import _resolve_request_id


def test_resolve_request_id_accepts_valid_and_rejects_injection():
    assert _resolve_request_id("req-12345678") == "req-12345678"

    sanitized = _resolve_request_id("bad\nFAKE_LOG")
    assert "\n" not in sanitized
    assert len(sanitized) == 36
