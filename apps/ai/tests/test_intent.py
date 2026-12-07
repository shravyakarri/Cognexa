from app.domains.cognexa.intent import detect_intent


def test_detects_navigation_intents() -> None:
    a1 = detect_intent("Teach me deadlocks")
    assert a1 is not None and a1.type == "OPEN_SYLLABUS_TOPIC" and a1.topicQuery == "deadlocks"

    a2 = detect_intent("Give me DBMS PYQs")
    assert a2 is not None and a2.type == "OPEN_PYQ" and a2.subjectCode == "DBMS"

    a3 = detect_intent("Show my recent mistakes")
    assert a3 is not None and a3.type == "OPEN_MISTAKES"

    a4 = detect_intent("Plan my preparation for next week")
    assert a4 is not None and a4.type == "OPEN_PLANNER"

    a5 = detect_intent("Show my OS performance")
    assert a5 is not None and a5.type == "OPEN_INSIGHTS" and a5.subjectCode == "OS"

    a6 = detect_intent("Start a 30-minute mock")
    assert a6 is not None and a6.type == "PROPOSE_MOCK" and a6.durationMinutes == 30


def test_ordinary_tutoring_and_privileged_requests_return_none() -> None:
    assert detect_intent("Explain this question") is None
    assert detect_intent("What is Round Robin scheduling?") is None
    assert detect_intent("Open admin review queue") is None
