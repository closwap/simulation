"""Simplified physiological rules.

These are teaching heuristics, not physiology. Every variable relaxes toward a
target; actions move the targets and add direct per-hour drains or gains.
Change the numbers here without touching the engine, the API or the UI.
"""
from __future__ import annotations

from app.models.schemas import ActionType

BASELINE: dict[str, float] = {
    "temperature": 37.0,
    "heartRate": 72.0,
    "respiratoryRate": 16.0,
    # A rested adult, not a perfect score: the headroom is what makes
    # "drink 2 L" and "sleep 8 h" visible on the gauges.
    "hydration": 88.0,
    "fatigue": 0.0,
    "sweating": 0.0,
    "bloodGlucose": 90.0,
    "oxygenSaturation": 98.0,
    "energy": 95.0,
}

# how fast a variable chases its target, in hours
TAU: dict[str, float] = {
    "temperature": 0.8,
    "heartRate": 0.12,
    "respiratoryRate": 0.12,
    "sweating": 0.35,
    "bloodGlucose": 1.4,
    "oxygenSaturation": 0.4,
}


def action_effects(action: ActionType, params: dict[str, float]) -> tuple[dict[str, float], dict[str, float]]:
    """Return (target overrides/offsets, per-hour rates) for one active action."""
    targets: dict[str, float] = {}
    rates: dict[str, float] = {}

    if action is ActionType.FEVER:
        targets["temperature"] = params.get("temperature", 39.0)
        rates["hydration"] = -1.4
        rates["energy"] = -6.0
        rates["fatigue"] = +7.0

    elif action is ActionType.EXERCISE:
        intensity = params.get("intensity", 0.6)
        targets["temperature"] = 37.0 + 1.3 * intensity
        targets["heartRate"] = 72.0 + 115.0 * intensity
        targets["respiratoryRate"] = 16.0 + 26.0 * intensity
        targets["sweating"] = 25.0 + 70.0 * intensity
        targets["oxygenSaturation"] = 98.0 - 1.5 * intensity
        rates["hydration"] = -(2.0 + 5.0 * intensity)
        rates["bloodGlucose"] = -(10.0 + 20.0 * intensity)
        rates["energy"] = -(12.0 + 30.0 * intensity)
        rates["fatigue"] = +(10.0 + 28.0 * intensity)

    elif action is ActionType.DEHYDRATION:
        rates["hydration"] = -1.6
        rates["fatigue"] = +1.5
        rates["energy"] = -1.5

    elif action is ActionType.HYDRATION:
        volume = params.get("volumeMl", 500.0)
        rates["hydration"] = +volume * 0.05
        rates["fatigue"] = -3.0

    elif action is ActionType.SUGAR_INTAKE:
        grams = params.get("grams", 60.0)
        targets["bloodGlucose"] = 90.0 + grams * 1.6
        rates["energy"] = +6.0

    elif action is ActionType.REST:
        targets["heartRate"] = 62.0
        targets["respiratoryRate"] = 13.0
        rates["fatigue"] = -9.0
        rates["energy"] = +7.0

    elif action is ActionType.SLEEP:
        targets["heartRate"] = 54.0
        targets["respiratoryRate"] = 11.0
        targets["temperature"] = 36.6
        rates["fatigue"] = -16.0
        rates["energy"] = +13.0
        rates["hydration"] = -0.4

    elif action is ActionType.FATIGUE:
        level = params.get("level", 70.0)
        rates["fatigue"] = (level - 0.0) * 0.6
        rates["energy"] = -(level * 0.5)

    elif action is ActionType.COLD_EXPOSURE:
        ambient = params.get("ambientTemperature", 5.0)
        targets["temperature"] = 37.0 - max(0.0, (15.0 - ambient)) * 0.05
        targets["heartRate"] = 84.0
        rates["energy"] = -5.0

    return targets, rates


def coupling(targets: dict[str, float], state: dict[str, float]) -> dict[str, float]:
    """Cross-effects between systems, applied to the targets."""
    out = dict(targets)
    fever = out["temperature"] - BASELINE["temperature"]
    thirst = max(0.0, 85.0 - state["hydration"])

    out["heartRate"] += 11.0 * fever + 0.22 * state["fatigue"] + 0.55 * thirst
    out["respiratoryRate"] += 2.2 * fever + 0.04 * state["fatigue"]
    out["sweating"] += max(0.0, fever * 32.0)
    out["oxygenSaturation"] -= 0.015 * state["fatigue"] + 0.02 * thirst
    return out
