"""LLM provider layer.

One interface, several implementations, chosen at startup by LLM_PROVIDER.
Adding a vendor means writing one class and one line in build_provider() —
nothing else in the codebase knows which model is running.

The model never returns code or state: it returns one action name plus numbers,
which the validation layer then clamps.
"""
from __future__ import annotations

import json
from abc import ABC, abstractmethod

import httpx

from app.config import settings
from app.models.schemas import ActionType, SimulationAction
from app.services.command_parser import EXPLANATIONS, LABELS, parse_instruction

SYSTEM_PROMPT = """You are the command parser of an educational body-simulation toy.
You translate a natural-language instruction into ONE structured action.

Reply with raw JSON only. No prose, no markdown, no code fences.

Schema:
{"action": ACTION, "parameters": {...}, "durationHours": number, "explanation": string}

ACTION is exactly one of:
FEVER, EXERCISE, DEHYDRATION, HYDRATION, SUGAR_INTAKE, REST, SLEEP, FATIGUE,
COLD_EXPOSURE, RESET, UNKNOWN

Allowed parameters per action:
FEVER            temperature (37.5-42 °C)
EXERCISE         intensity (0.1-1), durationMinutes (1-480), repetitions (0-1000)
DEHYDRATION      hoursWithoutWater (1-72)
HYDRATION        volumeMl (50-5000)
SUGAR_INTAKE     grams (5-300)
FATIGUE          level (0-100)
COLD_EXPOSURE    ambientTemperature (-20-15 °C)
REST, SLEEP, RESET, UNKNOWN  no parameters

durationHours is how long the action lasts (0.05-72).
explanation: one or two sentences, in the user's language, describing which
simulated variables move and why. Describe the simulation, never a diagnosis,
never advice, never a real-world prediction.
Use UNKNOWN when the instruction does not map to any action."""


class LLMProvider(ABC):
    """Implement this to plug in a different model."""

    name: str = "base"

    @abstractmethod
    async def interpret(self, instruction: str, state: dict, locale: str) -> SimulationAction:
        ...


class DemoProvider(LLMProvider):
    """No network, no key: deterministic keyword parsing."""

    name = "demo-parser"

    async def interpret(self, instruction: str, state: dict, locale: str) -> SimulationAction:
        return parse_instruction(instruction)


class _RemoteProvider(LLMProvider):
    """Shared JSON handling for hosted chat APIs."""

    def _user_message(self, instruction: str, state: dict, locale: str) -> str:
        return (
            f"Instruction ({locale}): {instruction}\n"
            f"Current simulated state: {json.dumps(state, ensure_ascii=False)}"
        )

    def _to_action(self, raw_text: str, instruction: str) -> SimulationAction:
        payload = _extract_json(raw_text)
        if payload is None:
            return parse_instruction(instruction)

        try:
            action = ActionType(str(payload.get("action", "UNKNOWN")).upper())
        except ValueError:
            action = ActionType.UNKNOWN

        parameters = payload.get("parameters") or {}
        if not isinstance(parameters, dict):
            parameters = {}

        try:
            duration = float(payload.get("durationHours", 1.0))
        except (TypeError, ValueError):
            duration = 1.0

        return SimulationAction(
            action=action,
            parameters={k: v for k, v in parameters.items() if isinstance(v, (int, float))},
            durationHours=duration,
            label=LABELS.get(action, ""),
            explanation=str(payload.get("explanation") or EXPLANATIONS.get(action, ""))[:600],
        )


class AnthropicProvider(_RemoteProvider):
    name = "anthropic"

    async def interpret(self, instruction: str, state: dict, locale: str) -> SimulationAction:
        async with httpx.AsyncClient(timeout=settings.request_timeout_s) as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.anthropic_api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": settings.anthropic_model,
                    "max_tokens": 500,
                    "system": SYSTEM_PROMPT,
                    "messages": [
                        {"role": "user", "content": self._user_message(instruction, state, locale)}
                    ],
                },
            )
            response.raise_for_status()
            blocks = response.json().get("content", [])
            text = "".join(block.get("text", "") for block in blocks if block.get("type") == "text")
        return self._to_action(text, instruction)


class OpenAIProvider(_RemoteProvider):
    name = "openai"

    async def interpret(self, instruction: str, state: dict, locale: str) -> SimulationAction:
        async with httpx.AsyncClient(timeout=settings.request_timeout_s) as client:
            response = await client.post(
                f"{settings.openai_base_url.rstrip('/')}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.openai_model,
                    "temperature": 0,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": SYSTEM_PROMPT},
                        {"role": "user", "content": self._user_message(instruction, state, locale)},
                    ],
                },
            )
            response.raise_for_status()
            text = response.json()["choices"][0]["message"]["content"]
        return self._to_action(text, instruction)


def _extract_json(text: str) -> dict | None:
    """Tolerate fences and stray prose around the JSON object."""
    if not text:
        return None
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end <= start:
        return None
    try:
        parsed = json.loads(text[start : end + 1])
    except json.JSONDecodeError:
        return None
    return parsed if isinstance(parsed, dict) else None


def build_provider() -> LLMProvider:
    choice = settings.llm_provider
    if choice == "anthropic" and settings.anthropic_api_key:
        return AnthropicProvider()
    if choice == "openai" and settings.openai_api_key:
        return OpenAIProvider()
    return DemoProvider()


provider: LLMProvider = build_provider()
