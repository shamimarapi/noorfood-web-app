# Noor Foods

A responsive grocery storefront backed by a FastAPI API and the existing
PostgreSQL catalogue/order database. The site is served locally and stores
cart contents in the browser; checkout creates real orders and decrements stock
in a single database transaction.

## Start the complete application

1. Start Docker Desktop.
2. Double-click `start-noor-foods.bat`, or run from this folder:

   ```powershell
   docker compose -f noor-foods-db\compose.yaml up -d --build --wait
   ```

3. Open <http://localhost:5500>. The API and interactive docs are at
   <http://localhost:8000> and <http://localhost:8000/docs>.

The first database start may take a few minutes while the demo data is
generated. The Postgres volume is retained when containers stop. Stop the
application with:

```powershell
docker compose -f noor-foods-db\compose.yaml down
```

The database is exposed on port `5433`; API and web ports are `8000` and
`5500`. The sample database uses the practice credentials documented in
`noor-foods-db/README.md` and is intended for local development only.

## Project structure

- `web_interface/`: accessible, responsive vanilla-JS storefront, local
  product-by-product brand packshots, and supporting editorial photography.
- `noor-foods-api/src/noor_foods_api/routers/`: category, city, product, and
  order HTTP endpoints.
- `noor-foods-api/src/noor_foods_api/schemas.py`: checkout and order response
  validation/serialization.
- `noor-foods-api/src/noor_foods_api/services/orders.py`: transactional
  checkout, inventory reservation, and order history.
- `noor-foods-api/src/noor_foods_api/crud.py`: catalogue queries.
- `noor-foods-api/alembic/versions/`: forward-only database evolution,
  including product descriptions and image paths.
- `noor-foods-db/db/`: Postgres schema and sample data.
- `noor-foods-db/compose.yaml`: local database, API, and storefront services.

## Storefront features

Browse all products or categories, search and filter the catalogue, view
recently added products and product details, create/edit/delete categories,
maintain a persistent cart, place cash-on-delivery orders, and look up order
history by checkout email. Categories assigned to products or order history
cannot be deleted. Product stock and prices are checked again by the API when
an order is submitted.
Checkout stores the delivery city and street address on each order; delivery
is complimentary on orders of Rs 5,000 or more.

Each seeded product gets a distinct local brand packshot named for its SKU,
with its catalogue brand, product name and package size. Run
`uv run --project noor-foods-api python web_interface/scripts/generate_product_packshots.py`
to regenerate these illustrations. The latest Alembic migration updates
catalogue image paths to their matching local files.
