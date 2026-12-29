from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import Field, StringConstraints
from sqlmodel import SQLModel

DeliveryAddress = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=6, max_length=300),
]


class OrderItemCreate(SQLModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(ge=1, le=99)


class OrderCreate(SQLModel):
    full_name: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=2,
            max_length=160,
        ),
    ]
    email: str = Field(
        min_length=6,
        max_length=254,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
    )
    phone: str | None = Field(default=None, max_length=32)
    city_id: int = Field(gt=0)
    delivery_address: DeliveryAddress
    items: list[OrderItemCreate] = Field(min_length=1, max_length=50)


class OrderItemRead(SQLModel):
    product_id: int
    product_name: str
    image_path: str | None
    quantity: int
    unit_price: Decimal


class OrderRead(SQLModel):
    order_id: int
    customer_email: str
    ordered_at: datetime
    status: str
    delivery_fee: Decimal
    delivery_city: str | None
    delivery_address: str | None
    items: list[OrderItemRead]
    total: Decimal
