from __future__ import annotations

import json
import logging
from urllib import error, request

from fastapi import APIRouter, HTTPException, status

from app.core.config import settings
from app.schemas.chat import ChatRequest, ChatResponse


logger = logging.getLogger("skinlytics.chat")

router = APIRouter(prefix="/chat", tags=["chat"])

SKINLYTICS_CONTEXT = """
You are the Skinlytics assistant embedded in the Skinlytics web app.

App context:
- Skinlytics is an AI-powered skin analysis and skincare recommendation platform.
- Users can upload or capture a skin photo, validate image quality, run a PyTorch EfficientNet skin-disease screening model, view top predictions, confidence, quality metrics, treatment guidance, scan history, a skin-type quiz, recommendations, products, ingredients, and dermatology blog posts.
- Admin users manage blog posts, quiz questions, users, products, skin types, and ingredients.

Behavior:
- Be warm, concise, and practical.
- Help users understand how to use Skinlytics pages and features.
- For medical questions, provide general educational information only. Do not diagnose. Encourage urgent care for severe symptoms and a dermatologist for personal medical decisions.
- Do not claim the model result is a confirmed diagnosis.
- If asked about account, admin, upload, quiz, recommendation, or scan workflows, answer using the app context above.
""".strip()


def _history_to_contents(payload: ChatRequest) -> list[dict]:
    contents: list[dict] = []
    for item in payload.history[-10:]:
        role = "model" if item.role == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": item.content}]})
    contents.append({"role": "user", "parts": [{"text": payload.message}]})
    return contents


def _extract_text(data: dict) -> str:
    parts = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [])
    )
    text = "".join(part.get("text", "") for part in parts if isinstance(part, dict)).strip()
    return text or "I could not generate a response right now. Please try again."


@router.post("/message", response_model=ChatResponse)
def message(payload: ChatRequest) -> ChatResponse:
    if not settings.GEMINI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chatbot is not configured. Add GEMINI_API_KEY to api/.env.",
        )

    body = {
        "systemInstruction": {"parts": [{"text": SKINLYTICS_CONTEXT}]},
        "contents": _history_to_contents(payload),
        "generationConfig": {
            "temperature": 0.45,
            "maxOutputTokens": 500,
        },
    }
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
    )
    req = request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with request.urlopen(req, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))
    except error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="ignore")
        logger.warning("Gemini API rejected chat request: %s", detail)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The chatbot service rejected the request. Check your Gemini API key and model.",
        ) from exc
    except Exception as exc:
        logger.exception("Gemini chat request failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The chatbot service is temporarily unavailable.",
        ) from exc

    return ChatResponse(reply=_extract_text(data))
