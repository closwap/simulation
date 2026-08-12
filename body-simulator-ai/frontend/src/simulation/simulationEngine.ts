/**
 * Simulation engine — pure functions, no React, no DOM.
 *
 * Give it a starting state and a list of actions placed on a timeline; it
 * returns the whole curve. The UI only ever reads frames out of it, which is
 * why scrubbing the timeline is instant and why the engine can be tested,
 * replaced or run on a server without touching a component.
 */
import type { BodyState, Frame, SimulationAction } from "@/types/body";
import {
  BASELINE,
  IDLE_RATES,
  type RateKey,
  type TargetKey,
  TAU,
  actionEffects,
  applyCoupling,
} from "./rules";
import { clampState } from "./validation";

const TARGET_KEYS = Object.keys(TAU) as TargetKey[];
const RATE_KEYS: RateKey[] = ["hydration", "fatigue", "energy", "bloodGlucose"];

/** Frames rendered per simulation, whatever its length. Keeps scrubbing cheap. */
const FRAME_COUNT = 360;
/** Quiet tail after the last action, so recovery is visible on the timeline. */
const RECOVERY_TAIL_HOURS = 1;

export function baselineState(): BodyState {
  return { ...BASELINE };
}

/** Advance the body by `dt` hours under zero or more concurrent actions. */
export function stepState(state: BodyState, active: SimulationAction[], dt: number): BodyState {
  const targets = {} as Record<TargetKey, number>;
  TARGET_KEYS.forEach((key) => {
    targets[key] = BASELINE[key];
  });
  const rates: Record<RateKey, number> = { ...IDLE_RATES };

  active.forEach((action) => {
    const { targets: actionTargets, rates: actionRates } = actionEffects(
      action.type,
      action.parameters,
    );
    // Concurrent actions: the strongest demand on a given system wins.
    (Object.keys(actionTargets) as TargetKey[]).forEach((key) => {
      const candidate = actionTargets[key];
      if (candidate === undefined) return;
      const current = targets[key];
      if (Math.abs(candidate - BASELINE[key]) > Math.abs(current - BASELINE[key])) {
        targets[key] = candidate;
      }
    });
    // Rates are cumulative: drinking while running really does offset the loss.
    (Object.keys(actionRates) as RateKey[]).forEach((key) => {
      rates[key] += actionRates[key] ?? 0;
    });
  });

  const coupled = applyCoupling(targets, state);
  rates.hydration -= coupled.sweating * 0.03; // water lost through sweat

  const next: BodyState = { ...state };

  TARGET_KEYS.forEach((key) => {
    const alpha = 1 - Math.exp(-dt / TAU[key]);
    next[key] = state[key] + (coupled[key] - state[key]) * alpha;
  });

  RATE_KEYS.forEach((key) => {
    next[key] = next[key] + rates[key] * dt;
  });

  return clampState(next);
}

export function totalDuration(actions: SimulationAction[]): number {
  const end = actions.reduce(
    (max, action) => Math.max(max, action.startHours + action.durationHours),
    0,
  );
  return Math.max(1, end + RECOVERY_TAIL_HOURS);
}

export interface SimulationResult {
  frames: Frame[];
  totalHours: number;
}

/** Integrate the full timeline. Deterministic: same input, same curve. */
export function runSimulation(
  initial: BodyState,
  actions: SimulationAction[],
  frameCount = FRAME_COUNT,
): SimulationResult {
  const totalHours = totalDuration(actions);
  const dt = totalHours / frameCount;
  let state = clampState(initial);
  const frames: Frame[] = [{ timeHours: 0, ...state }];

  for (let index = 0; index < frameCount; index += 1) {
    const time = index * dt;
    const active = actions.filter(
      (action) => time >= action.startHours && time < action.startHours + action.durationHours,
    );
    state = stepState(state, active, dt);
    frames.push({ timeHours: time + dt, ...state });
  }

  return { frames, totalHours };
}

/** Read the body at an arbitrary moment, interpolating between frames. */
export function stateAt(frames: Frame[], timeHours: number): BodyState {
  if (frames.length === 0) return baselineState();
  const last = frames[frames.length - 1];
  if (timeHours <= 0) return stripTime(frames[0]);
  if (timeHours >= last.timeHours) return stripTime(last);

  const step = last.timeHours / (frames.length - 1);
  const position = timeHours / step;
  const lower = Math.floor(position);
  const ratio = position - lower;
  const a = frames[lower];
  const b = frames[Math.min(lower + 1, frames.length - 1)];

  const out = {} as BodyState;
  (Object.keys(BASELINE) as (keyof BodyState)[]).forEach((key) => {
    out[key] = a[key] + (b[key] - a[key]) * ratio;
  });
  return out;
}

function stripTime(frame: Frame): BodyState {
  const { timeHours: _timeHours, ...state } = frame;
  return state;
}
