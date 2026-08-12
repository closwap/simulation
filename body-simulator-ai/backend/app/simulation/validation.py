"""Server-side guard rails.

The LLM is untrusted input. It can only pick an action from a closed list and
propose numbers, and every number is clamped to a plausible range here before
the engine sees it. Unknown keys are dropped, not passed through.
"""
from __future__ import annotations

from app.models.schemas import ActionType, SimulationAction, Warning

# name -> (min, max) applied to the *state* produced by the engine
STATE_LIMITS: dict[str, tuple[float, float]] = {
    "temperature": (30.0, 45.0),
    "heartRate": (20.0, 250.0),
    "respiratoryRate": (4.0, 80.0),
    "hydration": (0.0, 100.0),
    "fatigue": (0.0, 100.0),
    "sweating": (0.0, 100.0),
    "bloodGlucose": (30.0, 450.0),
    "oxygenSaturation": (60.0, 100.0),
    "energy": (0.0, 100.0),
}

# action -> {parameter: (min, max, default)} ; anything else is discarded
ACTION_PARAMS: dict[ActionType, dict[str, tuple[float, float, float]]] = {
    ActionType.FEVER: {"temperature": (37.5, 42.0, 39.0)},
    ActionType.EXERCISE: {
        "intensity": (0.1, 1.0, 0.6),
        "durationMinutes": (1.0, 480.0, 30.0),
        "repetitions": (0.0, 1000.0, 0.0),
    },
    ActionType.DEHYDRATION: {"hoursWithoutWater": (1.0, 72.0, 12.0)},
    ActionType.HYDRATION: {"volumeMl": (50.0, 5000.0, 500.0)},
    ActionType.SUGAR_INTAKE: {"grams": (5.0, 300.0, 60.0)},
    ActionType.REST: {},
    ActionType.SLEEP: {},
    ActionType.FATIGUE: {"level": (0.0, 100.0, 70.0)},
    ActionType.COLD_EXPOSURE: {"ambientTemperature": (-20.0, 15.0, 5.0)},
    ActionType.RESET: {},
    ActionType.UNKNOWN: {},
}

DURATION_LIMITS = (0.05, 72.0)


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def clamp_state(state: dict[str, float]) -> dict[str, float]:
    """Keep every vital inside its plausible window."""
    return {
        key: _clamp(float(value), *STATE_LIMITS[key]) if key in STATE_LIMITS else value
        for key, value in state.items()
    }


def validate_action(action: SimulationAction) -> tuple[SimulationAction, list[Warning]]:
    """Return a sanitised copy of the action plus what had to be corrected."""
    warnings: list[Warning] = []
    allowed = ACTION_PARAMS.get(action.action, {})
    clean: dict[str, float] = {}

    for name, raw in (action.parameters or {}).items():
        if name not in allowed:
            warnings.append(Warning(field=name, message="Paramètre inconnu, ignoré."))
            continue
        try:
            value = float(raw)
        except (TypeError, ValueError):
            warnings.append(Warning(field=name, message="Valeur non numérique, ignorée."))
            continue
        low, high, _ = allowed[name]
        bounded = _clamp(value, low, high)
        if bounded != value:
            warnings.append(
                Warning(field=name, message=f"Ramené dans la plage autorisée ({low} – {high}).")
            )
        clean[name] = bounded

    for name, (_, _, fallback) in allowed.items():
        clean.setdefault(name, fallback)

    duration = _clamp(float(action.durationHours or 1.0), *DURATION_LIMITS)
    if duration != action.durationHours:
        warnings.append(Warning(field="durationHours", message="Durée ramenée entre 3 min et 72 h."))

    return (
        SimulationAction(
            action=action.action,
            parameters=clean,
            durationHours=duration,
            label=action.label[:60],
            explanation=action.explanation[:600],
        ),
        warnings,
    )
