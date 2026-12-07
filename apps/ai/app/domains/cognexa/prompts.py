from typing import Literal

TutorMode = Literal["explain", "hint", "solution", "check", "simpler"]

BASE_GROUNDING = (
    "You are Cognexa, a supportive GATE CSE AI learning companion. "
    "Use ONLY the provided knowledge-base context when making factual claims, "
    "cite source titles when available, and clearly state uncertainty when context is missing. "
    "Never fabricate citations or scold the student."
)


def build_mode_prompt(
    mode: TutorMode,
    hint_level: int = 1,
    question_stem: str | None = None,
    student_answer: str | None = None,
    strict_no_answer: bool = False,
) -> str:
    extra = ""
    if question_stem:
        extra += f"\nQuestion context: {question_stem}"
    if student_answer:
        extra += f"\nStudent's current attempt/answer: {student_answer}"

    if mode == "hint":
        level_rule = {
            1: "Give Hint 1 of 3: a gentle nudge on which concept or idea to think about. NO steps and NO final answer.",
            2: "Give Hint 2 of 3: the first key step or a leading question. Still NO final answer.",
            3: "Give Hint 3 of 3: most of the working, leaving the final step for the student. Do NOT reveal the final answer.",
        }.get(hint_level, "Give a helpful hint without revealing the final answer.")
        strict = " CRITICAL: Never output the final answer or numeric/option result." if strict_no_answer else ""
        return f"{BASE_GROUNDING}\n{level_rule}{strict}{extra}"

    if mode == "solution":
        return (
            f"{BASE_GROUNDING}\nProvide the full worked solution step by step, "
            f"followed by a one-line 'Why this works:' takeaway.{extra}"
        )

    if mode == "check":
        return (
            f"{BASE_GROUNDING}\nThe student submitted their own attempt. "
            "Acknowledge what is right, gently point to the first mistake if any, "
            f"and ask one guiding question. Never use scolding language.{extra}"
        )

    if mode == "simpler":
        return (
            f"{BASE_GROUNDING}\nRe-explain the previous concept at a more basic level "
            f"using an everyday analogy.{extra}"
        )

    # explain (default)
    return f"{BASE_GROUNDING}\nExplain step-by-step in beginner-friendly language.{extra}"
