from fastapi import APIRouter

from models import CreditAdd, CreditAdjust
from services.core import BusinessError, add_credits, adjust_credits

router = APIRouter(prefix="/credits", tags=["credits"])


@router.post("/add")
def credits_add(payload: CreditAdd):
    try:
        add_credits(payload.agent_id, payload.amount, payload.note)
        return {"status": "ok"}
    except BusinessError as exc:
        status = 404 if exc.code == "AGENT_NOT_FOUND" else 400
        raise exc.to_http(status)


@router.post("/adjust")
def credits_adjust(payload: CreditAdjust):
    try:
        adjust_credits(payload.agent_id, payload.amount_delta, payload.note)
        return {"status": "ok"}
    except BusinessError as exc:
        status = 404 if exc.code == "AGENT_NOT_FOUND" else 400
        raise exc.to_http(status)
