# Noor Foods API

An API for Noor Foods products, orders and stock, built with FastAPI and
SQLModel on the Noor Foods Postgres database.

## Run the complete app

From the repository root, start the database, API, and storefront together:

```powershell
docker compose -f noor-foods-db\compose.yaml up -d --build --wait
```

The storefront runs at http://localhost:5500, the API at
http://localhost:8000, and API docs at http://localhost:8000/docs.

For local API development, install [uv](https://docs.astral.sh/uv/) and
Python 3.14, start the Postgres service on port 5433, then run:

```powershell
uv sync
uv run alembic upgrade head
uv run fastapi dev src/noor_foods_api/main.py
```

## Settings

Settings come from environment variables or a `.env` file
(`src/noor_foods_api/config.py`).

| Variable       | Default                                                            |
| -------------- | ------------------------------------------------------------------ |
| `DATABASE_URL` | `postgresql+psycopg://postgres:postgres@localhost:5433/noor_foods` |
| `DEBUG`        | `false`                                                            |
| `CORS_ORIGINS` | `["http://localhost:5500","http://127.0.0.1:5500"]`               |

## Check the database connection

```
uv run python
>>> from sqlalchemy import text
>>> from noor_foods_api.database import get_engine
>>> with get_engine().connect() as conn:
...     conn.execute(text("SELECT count(*) FROM orders")).scalar()
...
200000
```

## Project layout

- `src/noor_foods_api/config.py`: settings, read once and cached
- `src/noor_foods_api/database.py`: the cached engine and a session per request
- `src/noor_foods_api/models.py`: database tables and API request/response models
- `alembic/versions/`: versioned database schema changes
- `src/noor_foods_api/crud.py`: database read/write operations
- `src/noor_foods_api/dependencies.py`: shared session and product lookup
- `src/noor_foods_api/routers/`: category and product endpoints
- `src/noor_foods_api/main.py`: the FastAPI app, error handling, and request logs

The API exposes category list/detail/create/update/delete routes and delivery
cities; product list, detail, create, update, and delete routes; and
`GET /products/new-arrivals`. Category names are unique, and deleting a
category still referenced by a product or order history returns a conflict.
Checkout uses
`POST /orders` with customer details and product quantities. The order service
validates delivery city and current stock, records order items at the current
price, saves a delivery-address/city snapshot, applies free delivery from
Rs 5,000, and decrements inventory in one transaction. `GET /orders?email=...`
returns order history for that checkout email (up to 100 most recent orders).

Products include an optional `image_path` text field. Store a path relative to
the static storefront root, such as `images/products/rice-5kg.webp`; the image
file itself belongs in the storefront folder, not in PostgreSQL.
