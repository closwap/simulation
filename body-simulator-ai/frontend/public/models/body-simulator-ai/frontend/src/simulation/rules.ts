/**
 * Simplified physiological rules — teaching heuristics, not physiology.
 *
 * Every vital chases a target; an action moves the targets and adds per-hour
 * drains or gains. Tune these numbers freely: the engine, the API and the UI
 * all read them from here and none of them hard-codes a value.
 */
import type { ActionType, BodyState } from "@/types/body";

export const BASELINE: BodyState = {
  temperature: 37,
  heartRate: 72,
  respiratoryRate: 16,
  // A rested adult, not a perfect score: leaving headroom above hydration and
  // energy is what makes "drink 2 L" and "sleep 8 h" visible on the gauges.
  hydration: 88,
  fatigue: 0,
  sweating: 0,
  bloodGlucose: 90,
  oxygenSaturation: 98,
  energy: 95,
};

/** Keys that relax toward a target, with their time constant in hours. */
export const TAU = {
  temperature: 0.8,
  heartRate: 0.12,
  respiratoryRate: 0.12,
  sweating: 0.35,
  bloodGlucose: 1.4,
  oxygenSaturation: 0.4,
} as const;

export type TargetKey = keyof typeof TAU;
export type RateKey = "hydration" | "fatigue" | "energy" | "bloodGlucose";

export interface Effects {
  targets: Partial<Record<TargetKey, number>>;
  rates: Partial<Record<RateKey, number>>;
}

/** Baseline drift with no action running: slow water loss, slow recovery. */
export const IDLE_RATES: Record<RateKey, number> = {
  hydration: -0.6,
  fatigue: -1.5,
  energy: 2,
  bloodGlucose: 0,
};

export function actionEffects(type: ActionType, p: Record<string, number>): Effects {
  switch (type) {
    case "FEVER":
      return {
        targets: { temperature: p.temperature ?? 39 },
        rates: { hydration: -1.4, energy: -6, fatigue: 7 },
      };

    case "EXERCISE": {
      const intensity = clamp01(p.intensity ?? 0.6);
      return {
        targets: {
          temperature: 37 + 1.3 * intensity,
          heartRate: 72 + 115 * intensity,
          respiratoryRate: 16 + 26 * intensity,
          sweating: 25 + 70 * intensity,
          oxygenSaturation: 98 - 1.5 * intensity,
        },
        rates: {
          hydration: -(2 + 5 * intensity),
          bloodGlucose: -(10 + 20 * intensity),
          energy: -(12 + 30 * intensity),
          fatigue: 10 + 28 * intensity,
        },
      };
    }

    case "DEHYDRATION":
      return { targets: {}, rates: { hydration: -1.6, fatigue: 1.5, energy: -1.5 } };

    case "HYDRATION":
      return {
        targets: {},
        rates: { hydration: (p.volumeMl ?? 500) * 0.05, fatigue: -3 },
      };

    case "SUGAR_INTAKE":
      return {
        targets: { bloodGlucose: 90 + (p.grams ?? 60) * 1.6 },
        rates: { energy: 6 },
      };

    case "REST":
      return {
        targets: { heartRate: 62, respiratoryRate: 13 },
        rates: { fatigue: -9, energy: 7 },
      };

    case "SLEEP":
      return {
        targets: { heartRate: 54, respiratoryRate: 11, temperature: 36.6 },
        rates: { fatigue: -16, energy: 13, hydration: -0.4 },
      };

    case "FATIGUE": {
      const level = p.level ?? 70;
      return { targets: {}, rates: { fatigue: level * 0.6, energy: -level * 0.5 } };
    }

    case "COLD_EXPOSURE": {
      const ambient = p.ambientTemperature ?? 5;
      return {
        targets: { temperature: 37 - Math.max(0, 15 - ambient) * 0.05, heartRate: 84 },
        rates: { energy: -5 },
      };
    }

    default:
      return { targets: {}, rates: {} };
  }
}

/** Cross-effects between systems, applied to the targets. */
export function applyCoupling(
  targets: Record<TargetKey, number>,
  state: BodyState,
): Record<TargetKey, number> {
  const fever = targets.temperature - BASELINE.temperature;
  const thirst = Math.max(0, 85 - state.hydration);

  return {
    ...targets,
    heartRate: targets.heartRate + 11 * fever + 0.22 * state.fatigue + 0.55 * thirst,
    respiratoryRate: targets.respiratoryRate + 2.2 * fever + 0.04 * state.fatigue,
    sweating: targets.sweating + Math.max(0, fever * 32),
    oxygenSaturation: targets.oxygenSaturation - 0.015 * state.fatigue - 0.02 * thirst,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
