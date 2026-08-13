"""Wire format shared with the frontend.

Everything the LLM produces enters the system through these models, so an
invalid or hostile payload is rejected before it ever reaches the engine.
"""
from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ActionType(str, Enum):
    FEVER = "FEVER"
    EXERCISE = "EXERCISE"
    DEHYDRATION = "DEHYDRATION"
    HYDRATION = "HYDRATION"
    SUGAR_INTAKE = "SUGAR_INTAKE"
    REST = "REST"
    SLEEP = "SLEEP"
    FATIGUE = "FATIGUE"
    COLD_EXPOSURE = "COLD_EXPOSURE"
    RESET = "RESET"
    UNKNOWN = "UNKNOWN"


class BodyState(BaseModel):
    """A snapshot of the simulated body. Every field is optional so the client
    can send a partial state; missing values fall back to the baseline."""

    model_config = ConfigDict(extra="ignore")

    temperature: float | None = None
    heartRate: float | None = None
    respiratoryRate: float | None = None
    hydration: float | None = None
    fatigue: float | None = None
    sweating: float | None = None
    bloodGlucose: float | None = None
    oxygenSaturation: float | None = None
    energy: float | None = None


class SimulateRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    instruction: str = Field(min_length=1, max_length=600)
    currentState: BodyState = Field(default_factory=BodyState)
    locale: str = Field(default="fr", max_length=8)
    preview: bool = Field(default=False, description="Also return a projected curve")


class SimulationAction(BaseModel):
    """The only thing an LLM is allowed to produce: a bounded, typed action."""

    action: ActionType
    parameters: dict[str, float] = Field(default_factory=dict)
    durationHours: float = 1.0
    label: str = ""
    explanation: str = ""


class Warning(BaseModel):
    field: str
    message: str


class SimulateResponse(BaseModel):
    action: SimulationAction
    source: str = Field(description="Which interpreter produced this action")
    warnings: list[Warning] = Field(default_factory=list)
    projection: list[dict[str, Any]] | None = None
    disclaimer: str = (
        "Simulation pédagogique simplifiée. Ce résultat n'est pas une prédiction "
        "médicale et ne doit pas servir à évaluer une situation réelle."
    )
