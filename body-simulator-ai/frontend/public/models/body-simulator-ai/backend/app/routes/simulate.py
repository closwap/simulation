import logging

from fastapi import APIRouter, HTTPException

from app.models.schemas import SimulateRequest, SimulateResponse
from app.services.command_parser import parse_instruction
from app.services.llm import provider
from app.simulation.engine import merge_state, project
from app.simulation.validation import validate_action

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/simulate", response_model=SimulateResponse)
async def simulate(request: SimulateRequest) -> SimulateResponse:
    """Turn one sentence into one validated action.

    The interpreter proposes; this endpoint disposes. Whatever comes back is
    clamped to the published limits before the client ever sees it.
    """
    state = merge_state(request.currentState.model_dump())
    source = provider.name

    try:
        raw_action = await provider.interpret(request.instruction, state, request.locale)
    except Exception as error:  # network, quota, malformed answer
        logger.warning("Interpreter %s failed, falling back to the offline parser: %s", source, error)
        raw_action = parse_instruction(request.instruction)
        source = f"{source}-fallback"

    action, warnings = validate_action(raw_action)

    projection = None
    if request.preview:
        try:
            projection = project(state, action)
        except Exception as error:
            logger.exception("Projection failed")
            raise HTTPException(status_code=500, detail="Projection impossible.") from error

    return SimulateResponse(
        action=action, source=source, warnings=warnings, projection=projection
    )
