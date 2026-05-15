from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class QuizQuestionOut(BaseModel):
    id: int
    question_text: str
    option_a: str
    option_b: str
    option_c: str
    correct_answer: str
    order: int


class QuizQuestionListOut(BaseModel):
    questions: List[QuizQuestionOut]


class QuizSubmitIn(BaseModel):
    # Keys are question ids as strings (matches legacy API), values are 'a' | 'b' | 'c'
    answers: Dict[str, Literal["a", "b", "c"]]


class QuizResultOut(BaseModel):
    id: int
    user_id: int
    skin_type_result: str
    recommendations_text: Optional[str] = None
    created_at: Optional[datetime]


class QuizResultEnvelope(BaseModel):
    result: QuizResultOut


class QuizQuestionCreateIn(BaseModel):
    question_text: str = Field(..., min_length=1)
    option_a: str = Field(..., min_length=1, max_length=200)
    option_b: str = Field(..., min_length=1, max_length=200)
    option_c: str = Field(..., min_length=1, max_length=200)
    correct_answer: Literal["a", "b", "c"]
    order: int = Field(..., ge=1)


class QuizQuestionUpdateIn(BaseModel):
    question_text: Optional[str] = None
    option_a: Optional[str] = Field(default=None, max_length=200)
    option_b: Optional[str] = Field(default=None, max_length=200)
    option_c: Optional[str] = Field(default=None, max_length=200)
    correct_answer: Optional[Literal["a", "b", "c"]] = None
    order: Optional[int] = Field(default=None, ge=1)


class QuizQuestionEnvelope(BaseModel):
    question: QuizQuestionOut


class MessageOut(BaseModel):
    message: str
