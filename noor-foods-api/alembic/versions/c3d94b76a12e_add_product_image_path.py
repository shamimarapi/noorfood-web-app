"""add product image path

Revision ID: c3d94b76a12e
Revises: a47c9d12e630
Create Date: 2026-11-30

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "c3d94b76a12e"
down_revision: Union[str, Sequence[str], None] = "a47c9d12e630"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    if not any(
        column["name"] == "image_path"
        for column in sa.inspect(op.get_bind()).get_columns("products")
    ):
        op.add_column(
            "products",
            sa.Column("image_path", sa.Text(), nullable=True),
        )


def downgrade() -> None:
    if any(
        column["name"] == "image_path"
        for column in sa.inspect(op.get_bind()).get_columns("products")
    ):
        op.drop_column("products", "image_path")
