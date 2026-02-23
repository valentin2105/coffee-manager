from fastapi import APIRouter

from models import ConsumeRequest
from services.core import BusinessError, consume

router = APIRouter(tags=["consume"])


@router.post("/consume")
def consume_post(payload: ConsumeRequest):
    try:
        consume(payload.agent_id, payload.count, payload.note)
        return {"status": "ok"}
    except BusinessError as exc:
        status = 404 if exc.code == "AGENT_NOT_FOUND" else 400
        raise exc.to_http(status)
