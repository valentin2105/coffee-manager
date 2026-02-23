from fastapi import APIRouter

from services.core import get_stats

router = APIRouter(tags=["stats"])


@router.get("/stats")
def stats_get():
    return get_stats()
