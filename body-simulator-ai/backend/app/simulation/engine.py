"""Deterministic simulation engine (Python mirror of the frontend engine).

The browser runs the TypeScript engine for realtime playback; this one exists so
the API can return a projected curve to any client, including scripts and tests.
Both use the same rules and the same limits.
"""
from __future__ import annotations

import math

from app.models.schemas import SimulationAction
from app.simulation.rules import BASELINE, TAU, action_effects, coupling
from app.simulation.validation import clamp_state

RATE_FIELDS = ("hydration", "fatigue", "energy", "bloodGlucose")
SLOW_RETURN = {"hydration": 0.0, "fatigue": -1.5, "energy": +2.0}


def baseline_state() -> dict[str, float]:
    return dict(BASELINE)


def merge_state(partial: dict[str, float | None] | None) -> dict[str, float]:
    state = baseline_state()
    for key, value in (partial or {}).items():
        if key in state and value is not None:
            state[key] = float(value)
    return clamp_state(state)


def step(state: dict[str, float], action: SimulationAction | None, dt: float) -> dict[str, float]:
    """Advance the body by dt hours, optionally under one active action."""
    targets = {key: BASELINE[key] for key in TAU}
    rates = dict(SLOW_RETURN)
    rates["hydration"] = -0.6  # insensible losses

    if action is not None:
        a_targets, a_rates = action_effects(action.action, action.parameters)
        targets.update({k: v for k, v in a_targets.items() if k in targets})
        for key, value in a_rates.items():
            rates[key] = rates.get(key, 0.0) + value

    targets = coupling(targets, state)
    rates["hydration"] -= targets["sweating"] * 0.03

    nxt = dict(state)
    for key, tau in TAU.items():
        alpha = 1.0 - math.exp(-dt / tau)
        nxt[key] = state[key] + (targets[key] - state[key]) * alpha

    for key in RATE_FIELDS:
        if key == "bloodGlucose":
            continue
        nxt[key] = state[key] + rates.get(key, 0.0) * dt
    nxt["bloodGlucose"] += rates.get("bloodGlucose", 0.0) * dt

    return clamp_state(nxt)


def project(
    initial: dict[str, float], action: SimulationAction, frames: int = 60
) -> list[dict[str, float]]:
    """Run one action over its own duration plus a short recovery tail."""
    total = action.durationHours * 1.4
    dt = total / max(1, frames)
    state = dict(initial)
    out: list[dict[str, float]] = [{"timeHours": 0.0, **state}]
    for index in range(frames):
        elapsed = index * dt
        active = action if elapsed < action.durationHours else None
        state = step(state, active, dt)
        out.append({"timeHours": round(elapsed + dt, 4), **{k: round(v, 3) for k, v in state.items()}})
    return out
