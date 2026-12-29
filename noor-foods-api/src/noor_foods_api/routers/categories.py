from fastapi import APIRouter, HTTPException, status
from fastapi.responses import Response
from sqlalchemy.exc import IntegrityError

from .. import crud
from ..dependencies import SessionDep
from ..models import Category, CategoryCreate, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("")
def list_categories(session: SessionDep) -> list[Category]:
    return crud.list_categories(session)


@router.get("/{category_id}")
def get_category(category_id: int, session: SessionDep) -> Category:
    category = crud.get_category(session, category_id)
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
        )
    return category


@router.post("", response_model=Category, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate, session: SessionDep) -> Category:
    try:
        return crud.create_category(session, payload)
    except IntegrityError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name already exists.",
        ) from error


@router.patch("/{category_id}", response_model=Category)
def update_category(
    category_id: int, payload: CategoryUpdate, session: SessionDep
) -> Category:
    category = crud.get_category(session, category_id)
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
        )
    try:
        return crud.update_category(session, category, payload)
    except IntegrityError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name already exists.",
        ) from error


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, session: SessionDep) -> Response:
    category = crud.get_category(session, category_id)
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
        )
    try:
        crud.delete_category(session, category)
    except IntegrityError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This category is still used by products or order history.",
        ) from error
    return Response(status_code=status.HTTP_204_NO_CONTENT)
