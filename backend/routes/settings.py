from fastapi import APIRouter

from models import SettingsUpdate
from services.core import get_settings, update_settings

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("")
def settings_get():
    return get_settings()


@router.put("")
def settings_put(payload: SettingsUpdate):
    update_settings(payload.model_dump())
    return {"status": "ok"}
