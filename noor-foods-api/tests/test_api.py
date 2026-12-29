import unittest
from decimal import Decimal
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from noor_foods_api.database import get_session
from noor_foods_api.main import app


class ApiTests(unittest.TestCase):
    def setUp(self) -> None:
        app.dependency_overrides[get_session] = lambda: object()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()

    def test_missing_category_returns_404(self) -> None:
        with patch(
            "noor_foods_api.routers.categories.crud.get_category",
            return_value=None,
        ):
            response = self.client.get("/categories/99")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {"detail": "Category not found"})

    def test_category_create_returns_created_category(self) -> None:
        category = {"category_id": 12, "name": "Frozen treats"}
        with patch(
            "noor_foods_api.routers.categories.crud.create_category",
            return_value=category,
        ) as create_category:
            response = self.client.post(
                "/categories", json={"name": " Frozen treats "}
            )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json(), category)
        self.assertEqual(
            create_category.call_args.args[1].name, "Frozen treats"
        )

    def test_duplicate_category_name_returns_safe_conflict(self) -> None:
        with patch(
            "noor_foods_api.routers.categories.crud.create_category",
            side_effect=IntegrityError(
                "insert", {}, Exception("internal database detail")
            ),
        ):
            response = self.client.post("/categories", json={"name": "Rice"})

        self.assertEqual(response.status_code, 409)
        self.assertNotIn("internal database detail", response.text)

    def test_category_update_returns_updated_category(self) -> None:
        category = {"category_id": 4, "name": "Herbs"}
        with (
            patch(
                "noor_foods_api.routers.categories.crud.get_category",
                return_value=category,
            ),
            patch(
                "noor_foods_api.routers.categories.crud.update_category",
                return_value=category,
            ) as update_category,
        ):
            response = self.client.patch(
                "/categories/4", json={"name": "Herbs"}
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), category)
        self.assertEqual(update_category.call_args.args[2].name, "Herbs")

    def test_category_delete_in_use_returns_safe_conflict(self) -> None:
        category = {"category_id": 4, "name": "Rice"}
        with (
            patch(
                "noor_foods_api.routers.categories.crud.get_category",
                return_value=category,
            ),
            patch(
                "noor_foods_api.routers.categories.crud.delete_category",
                side_effect=IntegrityError(
                    "delete", {}, Exception("internal database detail")
                ),
            ),
        ):
            response = self.client.delete("/categories/4")

        self.assertEqual(response.status_code, 409)
        self.assertNotIn("internal database detail", response.text)

    def test_local_web_origin_is_allowed_by_cors(self) -> None:
        response = self.client.options(
            "/categories",
            headers={
                "Origin": "http://127.0.0.1:5500",
                "Access-Control-Request-Method": "GET",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "http://127.0.0.1:5500",
        )

    def test_product_filters_are_forwarded(self) -> None:
        with patch(
            "noor_foods_api.routers.products.crud.list_products",
            return_value=[],
        ) as list_products:
            response = self.client.get(
                "/products?category_id=4&in_stock=true&max_price=150"
                "&limit=3&offset=2"
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            list_products.call_args.kwargs,
            {
                "category_id": 4,
                "search": None,
                "in_stock": True,
                "max_price": Decimal("150"),
                "limit": 3,
                "offset": 2,
            },
        )

    def test_new_arrivals_use_the_dedicated_catalogue_query(self) -> None:
        with patch(
            "noor_foods_api.routers.products.crud.list_new_arrivals",
            return_value=[],
        ) as list_new_arrivals:
            response = self.client.get("/products/new-arrivals?limit=7")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(list_new_arrivals.call_args.kwargs, {"limit": 7})

    def test_order_creation_delegates_validated_checkout_details(self) -> None:
        order = {
            "order_id": 321,
            "customer_email": "shopper@example.com",
            "ordered_at": "2026-12-02T10:00:00Z",
            "status": "pending",
            "delivery_fee": "150.00",
            "delivery_city": "Karachi",
            "delivery_address": "12 Garden Street",
            "items": [],
            "total": "150.00",
        }
        with patch(
            "noor_foods_api.routers.orders.order_service.place_order",
            return_value=order,
        ) as place_order:
            response = self.client.post(
                "/orders",
                json={
                    "full_name": "Ayesha Khan",
                    "email": "shopper@example.com",
                    "city_id": 1,
                    "delivery_address": "12 Garden Street",
                    "items": [{"product_id": 5, "quantity": 2}],
                },
            )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["order_id"], 321)
        self.assertEqual(
            place_order.call_args.args[1].items[0].model_dump(),
            {"product_id": 5, "quantity": 2},
        )

    def test_order_history_requires_an_email(self) -> None:
        response = self.client.get("/orders")
        self.assertEqual(response.status_code, 422)

    def test_product_image_path_is_accepted_and_returned(self) -> None:
        product = {
            "product_id": 101,
            "sku": "TEST-101",
            "name": "Test product",
            "description": "A useful product description.",
            "image_path": "images/products/test-product.webp",
            "category_id": 1,
            "supplier_id": 1,
            "unit_price": "10.00",
            "stock_quantity": 5,
            "is_discontinued": False,
            "attributes": {},
            "added_on": "2026-11-30",
        }
        with patch(
            "noor_foods_api.routers.products.crud.create_product",
            return_value=product,
        ) as create_product:
            response = self.client.post(
                "/products",
                json={
                    "sku": "TEST-101",
                    "name": "Test product",
                    "description": "A useful product description.",
                    "image_path": "images/products/test-product.webp",
                    "category_id": 1,
                    "supplier_id": 1,
                    "unit_price": "10.00",
                },
            )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response.json()["description"], "A useful product description."
        )
        self.assertEqual(
            response.json()["image_path"], "images/products/test-product.webp"
        )
        self.assertEqual(
            create_product.call_args.args[1].description,
            "A useful product description.",
        )
        self.assertEqual(
            create_product.call_args.args[1].image_path,
            "images/products/test-product.webp",
        )

    def test_missing_product_returns_404(self) -> None:
        with patch(
            "noor_foods_api.dependencies.crud.get_product",
            return_value=None,
        ):
            response = self.client.get("/products/9999")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {"detail": "Product not found"})

    def test_integrity_error_returns_safe_409(self) -> None:
        with patch(
            "noor_foods_api.routers.products.crud.create_product",
            side_effect=IntegrityError(
                "insert", {}, Exception("internal database detail")
            ),
        ):
            response = self.client.post(
                "/products",
                json={
                    "sku": "ABC",
                    "name": "Product",
                    "category_id": 1,
                    "supplier_id": 1,
                    "unit_price": "1.00",
                },
            )

        self.assertEqual(response.status_code, 409)
        self.assertNotIn("internal database detail", response.text)
