from typing import List, Optional

from pydantic import BaseModel, Field


class SkinTypeOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None


class IngredientOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    skin_type_id: int


class ProductOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    image_filename: Optional[str] = None
    skin_type_id: int


class SkinTypeListOut(BaseModel):
    skin_types: List[SkinTypeOut]


class RecommendationsOut(BaseModel):
    skin_type: SkinTypeOut
    ingredients: List[IngredientOut]
    products: List[ProductOut]
    tips: List[str]


class ProductListOut(BaseModel):
    products: List[ProductOut]


class IngredientListOut(BaseModel):
    ingredients: List[IngredientOut]


class SkinTypeCreateIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = None


class SkinTypeUpdateIn(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    description: Optional[str] = None


class IngredientCreateIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    skin_type_id: int


class IngredientUpdateIn(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = None
    skin_type_id: Optional[int] = None


class SkinTypeEnvelope(BaseModel):
    skin_type: SkinTypeOut


class ProductEnvelope(BaseModel):
    product: ProductOut


class IngredientEnvelope(BaseModel):
    ingredient: IngredientOut


class MessageOut(BaseModel):
    message: str
