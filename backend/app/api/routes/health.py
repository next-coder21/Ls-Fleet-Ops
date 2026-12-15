from fastapi import APIRouter

from app.core.config import get_settings

router = APIRouter()


@router.get("/health/live")
def liveness() -> dict[str, str]:
    """Process liveness endpoint suitable for an orchestrator probe."""

    return {"status": "ok", "service": get_settings().app_name}
