from fastapi import APIRouter

from app.services.llm import provider
from app.simulation.validation import ACTION_PARAMS, STATE_LIMITS

router = APIRouter()


@router.get("/health")
async def health() -> dict:
    """Used by the UI to light up the ONLINE badge and show which brain is loaded."""
    return {
        "status": "ok",
        "interpreter": provider.name,
        "aiEnabled": provider.name != "demo-parser",
    }


@router.get("/limits")
async def limits() -> dict:
    """The contract the frontend can display and test against."""
    return {
        "state": {key: {"min": low, "max": high} for key, (low, high) in STATE_LIMITS.items()},
        "actions": {
            action.value: {
                name: {"min": low, "max": high, "default": default}
                for name, (low, high, default) in params.items()
            }
            for action, params in ACTION_PARAMS.items()
        },
    }
