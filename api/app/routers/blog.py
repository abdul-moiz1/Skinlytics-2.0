"""Blog endpoints — port of Skinlytics/app/blog/routes.py and api/blog.py.

featured_image is stored as a BARE filename (no `uploads/` prefix) to match
the legacy convention. Compare with products which store `uploads/<filename>`.
"""
from __future__ import annotations

import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.deps import get_current_admin, get_db
from app.models import BlogPost, User
from app.schemas.blog import (
    BlogAuthorOut,
    BlogPostEnvelope,
    BlogPostListOut,
    BlogPostOut,
    MessageOut,
)


ALLOWED_IMAGE_EXTS = {"jpg", "jpeg", "png"}

router = APIRouter(tags=["blog"])


def _serialize(post: BlogPost) -> BlogPostOut:
    author = (
        BlogAuthorOut(id=post.author.id, username=post.author.username)
        if post.author is not None
        else None
    )
    return BlogPostOut(
        id=post.id,
        title=post.title,
        content=post.content,
        featured_image=post.featured_image,
        author_id=post.author_id,
        author=author,
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


def _save_featured_image(image: UploadFile) -> str:
    raw = image.filename or "blog.png"
    ext = raw.rsplit(".", 1)[-1].lower() if "." in raw else "png"
    if ext not in ALLOWED_IMAGE_EXTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG and PNG images are allowed.",
        )
    filename = f"blog_{uuid.uuid4().hex}.{ext}"
    filepath = Path(settings.upload_path) / filename
    contents = image.file.read()
    if len(contents) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large. Maximum allowed size is 5 MB. Please choose a smaller image.",
        )
    filepath.write_bytes(contents)
    return filename  # bare — matches legacy


# ---- Public ----

@router.get("/blog/posts", response_model=BlogPostListOut)
def list_posts(db: Session = Depends(get_db)) -> BlogPostListOut:
    rows = (
        db.scalars(
            select(BlogPost)
            .options(joinedload(BlogPost.author))
            .order_by(BlogPost.created_at.desc())
        ).all()
    )
    return BlogPostListOut(posts=[_serialize(p) for p in rows])


@router.get("/blog/posts/{post_id}", response_model=BlogPostEnvelope)
def get_post(post_id: int, db: Session = Depends(get_db)) -> BlogPostEnvelope:
    post = db.scalar(
        select(BlogPost).options(joinedload(BlogPost.author)).where(BlogPost.id == post_id)
    )
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
    return BlogPostEnvelope(post=_serialize(post))


# ---- Admin ----

@router.post(
    "/admin/blog/posts",
    response_model=BlogPostEnvelope,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_post(
    title: str = Form(...),
    content: str = Form(...),
    featured_image: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
) -> BlogPostEnvelope:
    title = title.strip()
    content = content.strip()
    if not title or not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Title and content are required.")

    image_filename = (
        _save_featured_image(featured_image)
        if featured_image and featured_image.filename
        else None
    )
    post = BlogPost(
        title=title,
        content=content,
        featured_image=image_filename,
        author_id=admin.id,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    # Reload with author relationship populated
    post = db.scalar(
        select(BlogPost).options(joinedload(BlogPost.author)).where(BlogPost.id == post.id)
    )
    return BlogPostEnvelope(post=_serialize(post))


@router.put("/admin/blog/posts/{post_id}", response_model=BlogPostEnvelope)
def admin_update_post(
    post_id: int,
    title: Optional[str] = Form(default=None),
    content: Optional[str] = Form(default=None),
    featured_image: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> BlogPostEnvelope:
    post = db.scalar(
        select(BlogPost).options(joinedload(BlogPost.author)).where(BlogPost.id == post_id)
    )
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")

    if title is not None:
        post.title = title.strip()
    if content is not None:
        post.content = content.strip()
    if featured_image and featured_image.filename:
        post.featured_image = _save_featured_image(featured_image)
    # author_id intentionally not updated — matches legacy edit behavior

    db.commit()
    db.refresh(post)
    return BlogPostEnvelope(post=_serialize(post))


@router.delete("/admin/blog/posts/{post_id}", response_model=MessageOut)
def admin_delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_current_admin),
) -> MessageOut:
    post = db.get(BlogPost, post_id)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
    db.delete(post)
    db.commit()
    return MessageOut(message="Post deleted.")
