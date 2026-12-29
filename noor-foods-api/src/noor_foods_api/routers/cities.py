from fastapi import APIRouter
from sqlmodel import col, select

from ..dependencies import SessionDep
from ..models import City

router = APIRouter(prefix="/cities", tags=["cities"])


@router.get("")
def list_cities(session: SessionDep) -> list[City]:
    return list(session.exec(select(City).order_by(col(City.name))).all())
