"""assign an individual branded image to every seeded product

Revision ID: a61ce52fd713
Revises: dc31f9b4a1f2
Create Date: 2026-12-02
"""
from typing import Sequence, Union

from alembic import op

revision: str = "a61ce52fd713"
down_revision: Union[str, Sequence[str], None] = "dc31f9b4a1f2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE products
        SET image_path = 'images/products/' || lower(sku) || '.svg'
        WHERE image_path IS DISTINCT FROM
            'images/products/' || lower(sku) || '.svg'
        """
    )


def downgrade() -> None:
    op.execute(
        """
        UPDATE products
        SET image_path = CASE category_id
            WHEN 1 THEN 'images/products/rice-grains.webp'
            WHEN 2 THEN 'images/products/flour-sacks.webp'
            WHEN 3 THEN 'images/products/sunflower-oil.jpg'
            WHEN 4 THEN 'images/products/spices.jpg'
            WHEN 5 THEN 'images/products/lentils.jpg'
            WHEN 6 THEN 'images/products/tea.jpg'
            WHEN 7 THEN 'images/products/dairy.jpg'
            WHEN 8 THEN 'images/products/snacks.jpg'
            WHEN 9 THEN 'images/products/beverages.jpg'
            WHEN 10 THEN 'images/products/household.jpg'
            WHEN 11 THEN 'images/products/frozen-food.jpg'
        END
        """
    )
