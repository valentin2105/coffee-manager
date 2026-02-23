from typing import Optional

from fastapi import APIRouter, Query

from services.core import list_transactions

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("")
def transactions_get(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    type: Optional[str] = None,
    agent_id: Optional[int] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
):
    return list_transactions(limit, offset, type, agent_id, start_date, end_date)
