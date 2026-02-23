from fastapi import APIRouter

from models import AgentCreate, AgentUpdate
from services.core import BusinessError, create_agent, get_agent_details, list_agents_with_balances, update_agent

router = APIRouter(prefix="/agents", tags=["agents"])


@router.get("")
def list_agents():
    return list_agents_with_balances()


@router.post("")
def post_agent(payload: AgentCreate):
    try:
        return create_agent(payload.name, payload.email)
    except BusinessError as exc:
        raise exc.to_http(400)


@router.patch("/{agent_id}")
def patch_agent(agent_id: int, payload: AgentUpdate):
    try:
        return update_agent(agent_id, payload.name, payload.email, payload.is_active)
    except BusinessError as exc:
        status = 404 if exc.code == "AGENT_NOT_FOUND" else 400
        raise exc.to_http(status)


@router.get("/{agent_id}")
def get_agent(agent_id: int):
    try:
        return get_agent_details(agent_id)
    except BusinessError as exc:
        raise exc.to_http(404)
