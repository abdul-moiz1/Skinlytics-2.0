from typing import List, Optional

from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class SkinType(Base):
    __tablename__ = "skin_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    ingredients: Mapped[List["Ingredient"]] = relationship(back_populates="skin_type", cascade="all, delete-orphan")
    products: Mapped[List["Product"]] = relationship(back_populates="skin_type", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
        }


class Ingredient(Base):
    __tablename__ = "ingredients"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    skin_type_id: Mapped[int] = mapped_column(Integer, ForeignKey("skin_types.id"), nullable=False)

    skin_type: Mapped["SkinType"] = relationship(back_populates="ingredients")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "skin_type_id": self.skin_type_id,
        }


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    image_filename: Mapped[Optional[str]] = mapped_column(String(256), nullable=True)
    skin_type_id: Mapped[int] = mapped_column(Integer, ForeignKey("skin_types.id"), nullable=False)

    skin_type: Mapped["SkinType"] = relationship(back_populates="products")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "image_filename": self.image_filename,
            "skin_type_id": self.skin_type_id,
        }
