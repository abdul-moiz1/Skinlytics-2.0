from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class BlogAuthorOut(BaseModel):
    id: int
    username: str


class BlogPostOut(BaseModel):
    id: int
    title: str
    content: str
    featured_image: Optional[str] = None
    author_id: int
    author: Optional[BlogAuthorOut] = None
    created_at: Optional[datetime]
    updated_at: Optional[datetime]


class BlogPostListOut(BaseModel):
    posts: List[BlogPostOut]


class BlogPostEnvelope(BaseModel):
    post: BlogPostOut


class MessageOut(BaseModel):
    message: str
