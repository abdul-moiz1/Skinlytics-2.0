"""add margin, entropy, quality_metrics_json to analyses

Revision ID: 0003
Revises: 0002
Create Date: 2026-05-09

Additive columns to support the OpenCV skin guard + uncertainty abstention:
  * margin               — top-1 vs top-2 softmax margin (percentage points)
  * entropy              — softmax entropy in nats (uncertainty across all classes)
  * quality_metrics_json — OpenCV-derived skin_ratio / blur_score / brightness as JSON

All three are nullable so existing analyses rows from before the guard rolled
out remain valid (legacy mock + Phase 2C rows).
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("analyses", sa.Column("margin", sa.Float(), nullable=True))
    op.add_column("analyses", sa.Column("entropy", sa.Float(), nullable=True))
    op.add_column("analyses", sa.Column("quality_metrics_json", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("analyses", "quality_metrics_json")
    op.drop_column("analyses", "entropy")
    op.drop_column("analyses", "margin")
