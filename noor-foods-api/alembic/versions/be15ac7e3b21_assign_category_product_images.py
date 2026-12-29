"""assign local category photography to products without images

Revision ID: be15ac7e3b21
Revises: c3d94b76a12e
Create Date: 2026-12-02
"""
from typing import Sequence, Union

from alembic import op

revision: str = "be15ac7e3b21"
down_revision: Union[str, Sequence[str], None] = "c3d94b76a12e"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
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
        WHERE image_path IS NULL
        """
    )


def downgrade() -> None:
    op.execute(
        """
        UPDATE products
        SET image_path = NULL
        WHERE image_path IN (
            'images/products/spices.jpg',
            'images/products/lentils.jpg',
            'images/products/tea.jpg',
            'images/products/dairy.jpg',
            'images/products/snacks.jpg',
            'images/products/beverages.jpg',
            'images/products/household.jpg',
            'images/products/frozen-food.jpg'
        )
        """
    )
