"""Quiz endpoints — port of Skinlytics/app/quiz/routes.py and api/quiz.py.

Scoring rule preserved exactly from the legacy app:
  - Tally answers a/b/c
  - Take the dominant letter (ties resolved by Python's max())
  - Map mostly_a -> Dry, mostly_b -> Normal, mostly_c -> Oily
  - Hardcoded recommendations text per skin type
"""
from __future__ import annotations

from typing import Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_admin, get_current_user, get_db
from app.models import QuizQuestion, QuizResult, User
from app.schemas.quiz import (
    MessageOut,
    QuizQuestionCreateIn,
    QuizQuestionEnvelope,
    QuizQuestionListOut,
    QuizQuestionOut,
    QuizQuestionUpdateIn,
    QuizResultEnvelope,
    QuizResultOut,
    QuizSubmitIn,
)


# Verbatim from Skinlytics/app/quiz/routes.py:9 and api/quiz.py:7
SKIN_TYPE_MAP: Dict[str, Dict[str, str]] = {
    "mostly_a": {
        "type": "Dry",
        "recommendations": (
            "Your skin tends to be dry and may feel tight. Focus on hydrating products "
            "with hyaluronic acid, ceramides, and rich moisturizers. Avoid harsh "
            "cleansers and use gentle, cream-based products. Always apply moisturizer "
            "while your skin is still damp."
        ),
    },
    "mostly_b": {
        "type": "Normal",
        "recommendations": (
            "You have well-balanced skin! Maintain your routine with gentle cleansers, "
            "lightweight moisturizers, and daily sunscreen. Add antioxidant serums like "
            "vitamin C for extra protection. Your skin is adaptable, so focus on "
            "prevention and maintenance."
        ),
    },
    "mostly_c": {
        "type": "Oily",
        "recommendations": (
            "Your skin produces excess oil, especially in the T-zone. Use oil-free, "
            "non-comedogenic products. Incorporate salicylic acid or niacinamide to "
            "control sebum. Don't skip moisturizer — use a lightweight, gel-based one. "
            "Clay masks weekly can help absorb excess oil."
        ),
    },
}


router = APIRouter(tags=["quiz"])


# ---- Public-ish (auth required) endpoints ----

@router.get("/quiz/questions", response_model=QuizQuestionListOut)
def list_questions(
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> QuizQuestionListOut:
    rows = db.scalars(select(QuizQuestion).order_by(QuizQuestion.order)).all()
    return QuizQuestionListOut(
        questions=[QuizQuestionOut.model_validate(q, from_attributes=True) for q in rows]
    )


@router.post("/quiz/submit", response_model=QuizResultEnvelope, status_code=status.HTTP_201_CREATED)
def submit(
    payload: QuizSubmitIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> QuizResultEnvelope:
    # Same scoring as legacy: count answers, take dominant, map to skin type
    questions = db.scalars(select(QuizQuestion).order_by(QuizQuestion.order)).all()

    counts = {"a": 0, "b": 0, "c": 0}
    for q in questions:
        ans = payload.answers.get(str(q.id))
        if ans in counts:
            counts[ans] += 1

    dominant = max(counts, key=counts.get)
    key = f"mostly_{dominant}"
    result_data = SKIN_TYPE_MAP.get(key, SKIN_TYPE_MAP["mostly_b"])

    quiz_result = QuizResult(
        user_id=user.id,
        skin_type_result=result_data["type"],
        recommendations_text=result_data["recommendations"],
    )
    db.add(quiz_result)
    db.commit()
    db.refresh(quiz_result)
    return QuizResultEnvelope(result=QuizResultOut.model_validate(quiz_result, from_attributes=True))


@router.get("/quiz/result/{result_id}", response_model=QuizResultEnvelope)
def get_result(
    result_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> QuizResultEnvelope:
    quiz_result = db.get(QuizResult, result_id)
    if quiz_result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result not found.")
    if quiz_result.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    return QuizResultEnvelope(result=QuizResultOut.model_validate(quiz_result, from_attributes=True))


# ---- Admin: question CRUD ----

@router.get("/admin/quiz/questions", response_model=QuizQuestionListOut)
def admin_list_questions(
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> QuizQuestionListOut:
    rows = db.scalars(select(QuizQuestion).order_by(QuizQuestion.order)).all()
    return QuizQuestionListOut(
        questions=[QuizQuestionOut.model_validate(q, from_attributes=True) for q in rows]
    )


@router.post(
    "/admin/quiz/questions",
    response_model=QuizQuestionEnvelope,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_question(
    payload: QuizQuestionCreateIn,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> QuizQuestionEnvelope:
    question = QuizQuestion(
        question_text=payload.question_text,
        option_a=payload.option_a,
        option_b=payload.option_b,
        option_c=payload.option_c,
        correct_answer=payload.correct_answer,
        order=payload.order,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return QuizQuestionEnvelope(question=QuizQuestionOut.model_validate(question, from_attributes=True))


@router.put("/admin/quiz/questions/{question_id}", response_model=QuizQuestionEnvelope)
def admin_update_question(
    question_id: int,
    payload: QuizQuestionUpdateIn,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> QuizQuestionEnvelope:
    question = db.get(QuizQuestion, question_id)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    for attr, value in payload.model_dump(exclude_unset=True).items():
        setattr(question, attr, value)
    db.commit()
    db.refresh(question)
    return QuizQuestionEnvelope(question=QuizQuestionOut.model_validate(question, from_attributes=True))


@router.delete("/admin/quiz/questions/{question_id}", response_model=MessageOut)
def admin_delete_question(
    question_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> MessageOut:
    question = db.get(QuizQuestion, question_id)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    db.delete(question)
    db.commit()
    return MessageOut(message="Question deleted.")
