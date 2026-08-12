"""Offline instruction parser (French + English).

This is the DEMO interpreter: it runs with no API key, and it is also the
fallback whenever a remote model is unreachable or answers with nonsense.
"""
from __future__ import annotations

import re
import unicodedata

from app.models.schemas import ActionType, SimulationAction

# Matched as whole-word prefixes, in this order: the first hit wins, so the
# negated forms ("pas bu") must be tested before the positive ones ("bu").
KEYWORDS: list[tuple[ActionType, tuple[str, ...]]] = [
    (ActionType.RESET, ("reset", "reinitialis", "a zero", "remet tout", "remets tout")),
    (ActionType.FEVER, ("fievre", "fever", "febrile", "hyperthermie")),
    (ActionType.DEHYDRATION, (
        "deshydrat", "dehydrat", "pas bu", "rien bu", "sans boire", "sans eau",
        "soif", "thirst", "n'a pas bu",
    )),
    (ActionType.HYDRATION, ("boire", "boit", "bu", "hydrat", "drink", "water", "eau", "verre", "gorgee")),
    (ActionType.SUGAR_INTAKE, ("sucre", "sugar", "glucose", "soda", "bonbon", "dessert", "glucide")),
    (ActionType.SLEEP, ("dormir", "dort", "sommeil", "sleep", "nuit", "sieste", "nap")),
    (ActionType.REST, ("repos", "repose", "rest", "recupere", "calme", "assis")),
    (ActionType.FATIGUE, ("fatigue", "epuise", "tired", "exhaust", "creve")),
    (ActionType.COLD_EXPOSURE, ("froid", "cold", "gel", "neige", "glace")),
    (ActionType.EXERCISE, (
        "cour", "run", "jog", "sprint", "pompe", "push-up", "pushup", "squat",
        "exercice", "exercise", "sport", "muscul", "velo", "bike", "nage", "swim",
        "marche", "walk", "entrain", "workout", "abdo", "traction",
    )),
]

LABELS: dict[ActionType, str] = {
    ActionType.FEVER: "Fièvre",
    ActionType.EXERCISE: "Exercice",
    ActionType.DEHYDRATION: "Déshydratation",
    ActionType.HYDRATION: "Hydratation",
    ActionType.SUGAR_INTAKE: "Apport de sucre",
    ActionType.REST: "Repos",
    ActionType.SLEEP: "Sommeil",
    ActionType.FATIGUE: "Fatigue",
    ActionType.COLD_EXPOSURE: "Exposition au froid",
    ActionType.RESET: "Réinitialisation",
    ActionType.UNKNOWN: "Instruction non reconnue",
}

EXPLANATIONS: dict[ActionType, str] = {
    ActionType.FEVER: "Le point de consigne thermique monte : le cœur et la respiration accélèrent, la transpiration augmente et l'hydratation baisse.",
    ActionType.EXERCISE: "L'effort augmente la demande en oxygène : fréquence cardiaque, respiration et température montent, le glucose et l'énergie descendent.",
    ActionType.DEHYDRATION: "Sans apport d'eau, le volume hydrique baisse progressivement et le cœur compense en accélérant.",
    ActionType.HYDRATION: "L'apport hydrique fait remonter l'hydratation et allège la charge cardiaque.",
    ActionType.SUGAR_INTAKE: "La glycémie monte rapidement puis revient vers sa valeur de repos, avec un léger contrecoup sur la fatigue.",
    ActionType.REST: "Au repos, le rythme cardiaque et la respiration redescendent et la fatigue se dissipe lentement.",
    ActionType.SLEEP: "Le sommeil ralentit le métabolisme : température, pouls et respiration descendent, l'énergie remonte.",
    ActionType.FATIGUE: "La fatigue accumulée pèse sur l'énergie disponible et fait légèrement monter le pouls.",
    ActionType.COLD_EXPOSURE: "L'exposition au froid tire la température vers le bas ; l'organisme compense en accélérant le pouls.",
    ActionType.RESET: "Retour à l'état de repos de référence.",
    ActionType.UNKNOWN: "Instruction non comprise. Essayez par exemple « 39,5 °C de fièvre pendant 6 heures ».",
}


def _fold(text: str) -> str:
    stripped = unicodedata.normalize("NFD", text.lower())
    return "".join(ch for ch in stripped if unicodedata.category(ch) != "Mn")


def _numbers(text: str) -> list[float]:
    return [float(m.replace(",", ".")) for m in re.findall(r"-?\d+(?:[.,]\d+)?", text)]


def _duration_hours(text: str, default: float) -> float:
    hours = re.search(r"(\d+(?:[.,]\d+)?)\s*(h\b|heure|hour)", text)
    if hours:
        return float(hours.group(1).replace(",", "."))
    minutes = re.search(r"(\d+(?:[.,]\d+)?)\s*(min|minute)", text)
    if minutes:
        return float(minutes.group(1).replace(",", ".")) / 60.0
    days = re.search(r"(\d+(?:[.,]\d+)?)\s*(j\b|jour|day)", text)
    if days:
        return float(days.group(1).replace(",", ".")) * 24.0
    return default


def detect_action(text: str) -> ActionType:
    folded = _fold(text)
    for action, needles in KEYWORDS:
        # \b keeps "eau" out of "beaucoup" and "bu" out of "but"
        if any(re.search(r"\b" + re.escape(needle), folded) for needle in needles):
            return action
    # a bare temperature: warm reads as fever, cold as exposure
    bare = re.search(r"(-?\d+(?:[.,]\d+)?)\s*(°|deg|c\b)", folded)
    if bare:
        value = float(bare.group(1).replace(",", "."))
        return ActionType.FEVER if value >= 37.5 else ActionType.COLD_EXPOSURE
    return ActionType.UNKNOWN


def parse_instruction(instruction: str) -> SimulationAction:
    folded = _fold(instruction)
    action = detect_action(instruction)
    numbers = _numbers(folded)
    params: dict[str, float] = {}
    duration = 1.0

    if action is ActionType.FEVER:
        degrees = [n for n in numbers if 35.0 <= n <= 45.0]
        params["temperature"] = degrees[0] if degrees else 39.0
        duration = _duration_hours(folded, 6.0)

    elif action is ActionType.EXERCISE:
        minutes = re.search(r"(\d+(?:[.,]\d+)?)\s*(min|minute|h\b|heure)", folded)
        reps = re.search(r"(\d+)\s*(pompe|push|squat|abdo|traction|rep)", folded)
        duration = _duration_hours(folded, 0.5)
        if reps and not minutes:
            count = float(reps.group(1))
            params["repetitions"] = count
            duration = max(0.05, count * 2.5 / 3600.0)  # ~2.5 s per repetition
        intensity = 0.75 if reps else 0.6
        if reps:
            pass
        elif any(word in folded for word in ("sprint", "intense", "max", "fond", "hiit")):
            intensity = 0.95
        elif any(word in folded for word in ("marche", "walk", "leger", "tranquille", "doux")):
            intensity = 0.25
        elif "cour" in folded or "run" in folded:
            intensity = 0.7
        if any(word in folded for word in ("sprint", "hiit")):
            intensity = 0.95
        params["intensity"] = intensity
        params["durationMinutes"] = duration * 60.0

    elif action is ActionType.DEHYDRATION:
        hours = _duration_hours(folded, 12.0)
        params["hoursWithoutWater"] = hours
        duration = hours

    elif action is ActionType.HYDRATION:
        litres = re.search(r"(\d+(?:[.,]\d+)?)\s*(l\b|litre|liter)", folded)
        millilitres = re.search(r"(\d+(?:[.,]\d+)?)\s*(ml|cl)", folded)
        if litres:
            volume = float(litres.group(1).replace(",", ".")) * 1000.0
        elif millilitres:
            raw = float(millilitres.group(1).replace(",", "."))
            volume = raw * 10.0 if "cl" in millilitres.group(2) else raw
        else:
            volume = 500.0
        params["volumeMl"] = volume
        duration = _duration_hours(folded, 0.5)

    elif action is ActionType.SUGAR_INTAKE:
        grams = [n for n in numbers if 1.0 <= n <= 300.0]
        params["grams"] = grams[0] if grams else 80.0
        duration = _duration_hours(folded, 2.0)

    elif action is ActionType.FATIGUE:
        level = 70.0
        if any(word in folded for word in ("tres", "extreme", "epuise", "very", "completement")):
            level = 90.0
        elif any(word in folded for word in ("un peu", "leger", "slightly")):
            level = 40.0
        params["level"] = level
        duration = _duration_hours(folded, 1.0)

    elif action in (ActionType.REST, ActionType.SLEEP):
        duration = _duration_hours(folded, 8.0 if action is ActionType.SLEEP else 1.0)

    elif action is ActionType.COLD_EXPOSURE:
        temps = [n for n in numbers if -20.0 <= n <= 15.0]
        params["ambientTemperature"] = temps[0] if temps else 5.0
        duration = _duration_hours(folded, 1.0)

    return SimulationAction(
        action=action,
        parameters=params,
        durationHours=duration,
        label=LABELS[action],
        explanation=EXPLANATIONS[action],
    )
