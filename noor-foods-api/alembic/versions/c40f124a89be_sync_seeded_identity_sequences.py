"""synchronize identities after explicit demo-data imports

Revision ID: c40f124a89be
Revises: be15ac7e3b21
Create Date: 2026-12-02
"""
from typing import Sequence, Union

from alembic import op

revision: str = "c40f124a89be"
down_revision: Union[str, Sequence[str], None] = "be15ac7e3b21"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        DO $$
        DECLARE
            target record;
            sequence_name text;
            highest_id bigint;
        BEGIN
            FOR target IN
                SELECT * FROM (VALUES
                    ('cities', 'city_id'),
                    ('customers', 'customer_id'),
                    ('categories', 'category_id'),
                    ('suppliers', 'supplier_id'),
                    ('products', 'product_id'),
                    ('riders', 'rider_id'),
                    ('orders', 'order_id'),
                    ('payments', 'payment_id'),
                    ('reviews', 'review_id'),
                    ('rider_shifts', 'shift_id')
                ) AS identity_columns(table_name, column_name)
            LOOP
                sequence_name := pg_get_serial_sequence(
                    format('%I', target.table_name),
                    target.column_name
                );
                IF sequence_name IS NOT NULL THEN
                    EXECUTE format(
                        'SELECT COALESCE(MAX(%I), 0) FROM %I',
                        target.column_name,
                        target.table_name
                    ) INTO highest_id;
                    PERFORM setval(
                        sequence_name,
                        GREATEST(highest_id, 1),
                        highest_id > 0
                    );
                END IF;
            END LOOP;
        END
        $$;
        """
    )


def downgrade() -> None:
    pass
