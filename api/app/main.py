import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings


logger = logging.getLogger("skinlytics.api")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    logger.info("Upload dir: %s", settings.upload_path)
    # Eagerly warm the PyTorch model so the first /scan/upload isn't slow.
    try:
        from app.ml.analyzer import load_model

        load_model()
    except Exception as exc:
        logger.warning("ML model failed to load on startup: %s", exc)
    yield


app = FastAPI(title="Skinlytics API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def limit_upload_size(request: Request, call_next):
    if request.method in {"POST", "PUT", "PATCH"}:
        cl = request.headers.get("content-length")
        if cl is not None and cl.isdigit() and int(cl) > settings.MAX_UPLOAD_BYTES:
            return JSONResponse(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                content={"detail": "File too large. Maximum allowed size is 5 MB. Please choose a smaller image."},
            )
    return await call_next(request)


# Static mount for uploaded images. Created on startup if missing.
os.makedirs(settings.upload_path, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


from app.routers.auth import admin_router as user_admin_router  # noqa: E402
from app.routers.auth import router as auth_router  # noqa: E402
from app.routers.blog import router as blog_router  # noqa: E402
from app.routers.chat import router as chat_router  # noqa: E402
from app.routers.quiz import router as quiz_router  # noqa: E402
from app.routers.recommendation import router as recommendation_router  # noqa: E402
from app.routers.scan import router as scan_router  # noqa: E402

app.include_router(auth_router)
app.include_router(user_admin_router)
app.include_router(chat_router)
app.include_router(scan_router)
app.include_router(quiz_router)
app.include_router(recommendation_router)
app.include_router(blog_router)
