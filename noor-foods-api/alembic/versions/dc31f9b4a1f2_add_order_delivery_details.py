"""add delivery address and city snapshots to orders

Revision ID: dc31f9b4a1f2
Revises: c40f124a89be
Create Date: 2026-12-02
"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "dc31f9b4a1f2"
down_revision: Union[str, Sequence[str], None] = "c40f124a89be"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "orders",
        sa.Column("delivery_city_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        "fk_orders_delivery_city_id_cities",
        "orders",
        "cities",
        ["delivery_city_id"],
        ["city_id"],
    )
    op.add_column(
        "orders",
        sa.Column("delivery_address", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("orders", "delivery_address")
    op.drop_constraint(
        "fk_orders_delivery_city_id_cities",
        "orders",
        type_="foreignkey",
    )
    op.drop_column("orders", "delivery_city_id")
