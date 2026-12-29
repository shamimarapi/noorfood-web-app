from fastapi import APIRouter, Query, status

from ..dependencies import SessionDep
from ..schemas import OrderCreate, OrderRead
from ..services import orders as order_service

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
def create_order(payload: OrderCreate, session: SessionDep) -> OrderRead:
    return order_service.place_order(session, payload)


@router.get("", response_model=list[OrderRead])
def list_orders(
    session: SessionDep,
    email: str = Query(min_length=6, max_length=254),
) -> list[OrderRead]:
    return order_service.list_customer_orders(session, email)
