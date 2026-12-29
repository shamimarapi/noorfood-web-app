Every catalog product has its own locally served brand packshot, generated
from its live SKU, brand, product name and size. Files are named after the
product SKU (for example images/products/ric-001.svg), so products never share
a category placeholder image.

To regenerate all 60 packshots while the local Docker API is running, run
from the repository root:

    uv run --project noor-foods-api python web_interface/scripts/generate_product_packshots.py

The Alembic migration assigns each product its matching image path. The
separate category photographs remain available as aisle and editorial imagery.
