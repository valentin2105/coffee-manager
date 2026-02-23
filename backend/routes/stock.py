from fastapi import APIRouter

from models import StockAction, StockAdjust
from services.core import BusinessError, add_stock, adjust_stock_admin, get_stock

router = APIRouter(prefix="/stock", tags=["stock"])


@router.get("")
def stock_get():
    return get_stock()


@router.post("/add")
def stock_add(payload: StockAction):
    add_stock(payload.amount, payload.note)
    return {"status": "ok"}


@router.post("/adjust")
def stock_adjust(payload: StockAdjust):
    try:
        adjust_stock_admin(payload.amount_delta, payload.note)
        return {"status": "ok"}
    except BusinessError as exc:
        raise exc.to_http(400)
