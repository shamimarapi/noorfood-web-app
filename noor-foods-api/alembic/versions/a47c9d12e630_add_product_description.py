"""add product description

Revision ID: a47c9d12e630
Revises: 8cdbe7e57616
Create Date: 2026-11-30

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "a47c9d12e630"
down_revision: Union[str, Sequence[str], None] = "8cdbe7e57616"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    if not any(
        column["name"] == "description"
        for column in sa.inspect(op.get_bind()).get_columns("products")
    ):
        op.add_column(
            "products",
            sa.Column("description", sa.Text(), nullable=True),
        )


def downgrade() -> None:
    if any(
        column["name"] == "description"
        for column in sa.inspect(op.get_bind()).get_columns("products")
    ):
        op.drop_column("products", "description")
