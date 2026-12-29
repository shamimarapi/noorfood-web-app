from decimal import Decimal

from fastapi import HTTPException, status
from sqlmodel import Session, col, select

from ..models import City, Customer, Order, OrderItem, Product, utc_now
from ..schemas import OrderCreate, OrderRead

DELIVERY_FEE = Decimal("150.00")


def _order_response(session: Session, order: Order) -> OrderRead:
    customer = session.get(Customer, order.customer_id)
    if customer is None:
        raise RuntimeError(f"Customer for order {order.order_id} was not found")

    rows = session.exec(
        select(OrderItem, Product)
        .join(Product, Product.product_id == OrderItem.product_id)
        .where(OrderItem.order_id == order.order_id)
        .order_by(col(Product.product_id))
    ).all()
    items = [
        {
            "product_id": item.product_id,
            "product_name": product.name,
            "image_path": product.image_path,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
        }
        for item, product in rows
    ]
    subtotal = sum(
        (item["unit_price"] * item["quantity"] for item in items),
        start=Decimal("0"),
    )
    delivery_city = (
        session.get(City, order.delivery_city_id)
        if order.delivery_city_id is not None
        else None
    )
    return OrderRead(
        order_id=order.order_id,
        customer_email=customer.email,
        ordered_at=order.ordered_at,
        status=order.status,
        delivery_fee=order.delivery_fee,
        delivery_city=delivery_city.name if delivery_city else None,
        delivery_address=order.delivery_address,
        items=items,
        total=subtotal + order.delivery_fee,
    )


def place_order(session: Session, payload: OrderCreate) -> OrderRead:
    quantities: dict[int, int] = {}
    for item in payload.items:
        quantities[item.product_id] = (
            quantities.get(item.product_id, 0) + item.quantity
        )
    if any(quantity > 99 for quantity in quantities.values()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A product quantity cannot exceed 99.",
        )

    city = session.get(City, payload.city_id)
    if city is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Choose a valid delivery city.",
        )

    products = session.exec(
        select(Product)
        .where(col(Product.product_id).in_(quantities))
        .with_for_update()
    ).all()
    by_id = {product.product_id: product for product in products}
    for product_id, quantity in quantities.items():
        product = by_id.get(product_id)
        if product is None or product.is_discontinued:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product {product_id} is no longer available.",
            )
        if product.stock_quantity < quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Not enough stock for {product.name}.",
            )

    customer = session.exec(
        select(Customer).where(Customer.email == payload.email.lower())
    ).first()
    if customer is None:
        customer = Customer(
            full_name=payload.full_name.strip(),
            email=payload.email.lower(),
            phone=payload.phone,
            city_id=payload.city_id,
            signed_up_at=utc_now(),
        )
        session.add(customer)
        session.flush()
    else:
        customer.full_name = payload.full_name
        customer.phone = payload.phone
        customer.city_id = payload.city_id
        session.add(customer)

    subtotal = sum(
        (by_id[product_id].unit_price * quantity
         for product_id, quantity in quantities.items()),
        start=Decimal("0"),
    )
    delivery_fee = (
        Decimal("0") if subtotal >= Decimal("5000") else DELIVERY_FEE
    )
    order = Order(
        customer_id=customer.customer_id,
        ordered_at=utc_now(),
        status="pending",
        delivery_fee=delivery_fee,
        delivery_city_id=payload.city_id,
        delivery_address=payload.delivery_address,
    )
    session.add(order)
    session.flush()

    for product_id, quantity in quantities.items():
        product = by_id[product_id]
        product.stock_quantity -= quantity
        session.add(
            OrderItem(
                order_id=order.order_id,
                product_id=product_id,
                quantity=quantity,
                unit_price=product.unit_price,
            )
        )

    session.commit()
    session.refresh(order)
    return _order_response(session, order)


def list_customer_orders(session: Session, email: str) -> list[OrderRead]:
    customer = session.exec(
        select(Customer).where(Customer.email == email.strip().lower())
    ).first()
    if customer is None:
        return []
    orders = session.exec(
        select(Order)
        .where(Order.customer_id == customer.customer_id)
        .order_by(col(Order.ordered_at).desc())
        .limit(100)
    ).all()
    return [_order_response(session, order) for order in orders]
