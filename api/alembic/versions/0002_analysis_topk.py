"""add top_predictions_json + treatment_key to analyses

Revision ID: 0002
Revises: 0001
Create Date: 2026-05-09

Additive columns to support the real PyTorch analyzer's richer output (top-K
predictions and a treatment lookup key) without re-running inference for the
result page. Legacy mock analyzer only stored top-1 condition + confidence.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("analyses", sa.Column("top_predictions_json", sa.Text(), nullable=True))
    op.add_column("analyses", sa.Column("treatment_key", sa.String(length=64), nullable=True))


def downgrade() -> None:
    op.drop_column("analyses", "treatment_key")
    op.drop_column("analyses", "top_predictions_json")
