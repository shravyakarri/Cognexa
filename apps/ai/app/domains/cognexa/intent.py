import re
from typing import Literal, Union
from pydantic import BaseModel


class OpenSyllabusTopicAction(BaseModel):
    type: Literal["OPEN_SYLLABUS_TOPIC"]
    topicQuery: str


class OpenPyqAction(BaseModel):
    type: Literal["OPEN_PYQ"]
    subjectCode: str | None = None


class OpenMistakesAction(BaseModel):
    type: Literal["OPEN_MISTAKES"]


class OpenPlannerAction(BaseModel):
    type: Literal["OPEN_PLANNER"]


class OpenInsightsAction(BaseModel):
    type: Literal["OPEN_INSIGHTS"]
    subjectCode: str | None = None


class ProposeMockAction(BaseModel):
    type: Literal["PROPOSE_MOCK"]
    durationMinutes: int | None = None


TutorAction = Union[
    OpenSyllabusTopicAction,
    OpenPyqAction,
    OpenMistakesAction,
    OpenPlannerAction,
    OpenInsightsAction,
    ProposeMockAction,
]

SUBJECT_ALIASES: dict[str, str] = {
    "dbms": "DBMS",
    "database": "DBMS",
    "databases": "DBMS",
    "os": "OS",
    "operating system": "OS",
    "operating systems": "OS",
    "algo": "ALGO",
    "algorithms": "ALGO",
    "cn": "CN",
    "computer networks": "CN",
    "toc": "TOC",
    "theory of computation": "TOC",
    "coa": "COA",
    "compiler": "CD",
    "digital logic": "DL",
}


def _extract_subject(q_lower: str) -> str | None:
    for alias, code in SUBJECT_ALIASES.items():
        if re.search(rf"\b{re.escape(alias)}\b", q_lower):
            return code
    return None


def detect_intent(query: str, mode: str = "explain") -> TutorAction | None:
    """
    Lightweight deterministic intent detector on the student's raw query.
    Never inspects retrieved documents or question_context, and never emits admin/privileged actions.
    """
    if mode != "explain":
        return None

    q = query.strip()
    q_lower = q.lower()

    if any(p in q_lower for p in ("admin", "review queue", "publish", "role")):
        return None

    if "explain this question" in q_lower:
        return None

    if re.search(r"\b(pyq|pyqs|previous[- ]year)\b", q_lower):
        return OpenPyqAction(type="OPEN_PYQ", subjectCode=_extract_subject(q_lower))

    if re.search(r"\b(mistake|mistakes|mistake notebook)\b", q_lower):
        return OpenMistakesAction(type="OPEN_MISTAKES")

    if re.search(r"\b(plan|planner|schedule)\b", q_lower) and any(
        w in q_lower for w in ("preparation", "week", "study", "my")
    ):
        return OpenPlannerAction(type="OPEN_PLANNER")

    if re.search(r"\b(performance|analytics|progress|insights)\b", q_lower):
        return OpenInsightsAction(type="OPEN_INSIGHTS", subjectCode=_extract_subject(q_lower))

    if re.search(r"\b(start|take|begin)\b.*\bmock\b", q_lower):
        m = re.search(r"(\d+)\s*[- ]?\s*min", q_lower)
        mins = int(m.group(1)) if m else None
        return ProposeMockAction(type="PROPOSE_MOCK", durationMinutes=mins)

    teach_match = re.match(r"^(?:teach me|open lesson on|show lesson on)\s+(.+)$", q_lower)
    if teach_match:
        topic_q = teach_match.group(1).strip(" .?!")
        if topic_q:
            return OpenSyllabusTopicAction(type="OPEN_SYLLABUS_TOPIC", topicQuery=topic_q)

    return None
