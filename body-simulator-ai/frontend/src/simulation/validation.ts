/**
 * Client-side mirror of the server guard rails.
 *
 * The backend is authoritative — but DEMO mode never calls it, so the same
 * limits live here and are applied to every action and every frame.
 */
import type { ActionType, BodyState, ParsedCommand, VitalKey } from "@/types/body";

export interface Limit {
  min: number;
  max: number;
  /** Where the healthy resting value sits, used by the gauges. */
  baseline: number;
}

export const STATE_LIMITS: Record<VitalKey, Limit> = {
  temperature: { min: 30, max: 45, baseline: 37 },
  heartRate: { min: 20, max: 250, baseline: 72 },
  respiratoryRate: { min: 4, max: 80, baseline: 16 },
  hydration: { min: 0, max: 100, baseline: 88 },
  fatigue: { min: 0, max: 100, baseline: 0 },
  sweating: { min: 0, max: 100, baseline: 0 },
  bloodGlucose: { min: 30, max: 450, baseline: 90 },
  oxygenSaturation: { min: 60, max: 100, baseline: 98 },
  energy: { min: 0, max: 100, baseline: 95 },
};

type ParamRule = { min: number; max: number; fallback: number };

export const ACTION_PARAMS: Record<ActionType, Record<string, ParamRule>> = {
  FEVER: { temperature: { min: 37.5, max: 42, fallback: 39 } },
  EXERCISE: {
    intensity: { min: 0.1, max: 1, fallback: 0.6 },
    durationMinutes: { min: 1, max: 480, fallback: 30 },
    repetitions: { min: 0, max: 1000, fallback: 0 },
  },
  DEHYDRATION: { hoursWithoutWater: { min: 1, max: 72, fallback: 12 } },
  HYDRATION: { volumeMl: { min: 50, max: 5000, fallback: 500 } },
  SUGAR_INTAKE: { grams: { min: 5, max: 300, fallback: 60 } },
  REST: {},
  SLEEP: {},
  FATIGUE: { level: { min: 0, max: 100, fallback: 70 } },
  COLD_EXPOSURE: { ambientTemperature: { min: -20, max: 15, fallback: 5 } },
  RESET: {},
  UNKNOWN: {},
};

export const DURATION_LIMIT = { min: 0.05, max: 72 };

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampState(state: BodyState): BodyState {
  const out = { ...state };
  (Object.keys(STATE_LIMITS) as VitalKey[]).forEach((key) => {
    const limit = STATE_LIMITS[key];
    out[key] = clamp(Number.isFinite(out[key]) ? out[key] : limit.baseline, limit.min, limit.max);
  });
  return out;
}

/** Drop unknown parameters, clamp known ones, fill in the missing ones. */
export function sanitizeCommand(command: ParsedCommand): ParsedCommand {
  const rules = ACTION_PARAMS[command.type] ?? {};
  const parameters: Record<string, number> = {};

  Object.entries(rules).forEach(([name, rule]) => {
    const raw = command.parameters?.[name];
    parameters[name] =
      typeof raw === "number" && Number.isFinite(raw)
        ? clamp(raw, rule.min, rule.max)
        : rule.fallback;
  });

  return {
    ...command,
    parameters,
    durationHours: clamp(
      Number.isFinite(command.durationHours) ? command.durationHours : 1,
      DURATION_LIMIT.min,
      DURATION_LIMIT.max,
    ),
  };
}
