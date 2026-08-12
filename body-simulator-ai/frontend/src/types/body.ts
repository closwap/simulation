/** Shared vocabulary of the simulation. Nothing here imports React. */

export interface BodyState {
  temperature: number;
  heartRate: number;
  respiratoryRate: number;
  hydration: number;
  fatigue: number;
  sweating: number;
  bloodGlucose: number;
  oxygenSaturation: number;
  energy: number;
}

export type VitalKey = keyof BodyState;

export const ACTION_TYPES = [
  "FEVER",
  "EXERCISE",
  "DEHYDRATION",
  "HYDRATION",
  "SUGAR_INTAKE",
  "REST",
  "SLEEP",
  "FATIGUE",
  "COLD_EXPOSURE",
  "RESET",
  "UNKNOWN",
] as const;

export type ActionType = (typeof ACTION_TYPES)[number];

/** One bounded instruction, ready for the engine. */
export interface SimulationAction {
  id: string;
  type: ActionType;
  parameters: Record<string, number>;
  durationHours: number;
  label: string;
  explanation: string;
  /** Where the action starts on the simulation timeline, in hours. */
  startHours: number;
  /** Wall-clock time it was issued, for the history panel. */
  issuedAt: number;
  /** Which interpreter produced it: "demo", "anthropic", … */
  source: string;
  instruction: string;
}

export interface Frame extends BodyState {
  timeHours: number;
}

export interface ParsedCommand {
  type: ActionType;
  parameters: Record<string, number>;
  durationHours: number;
  label: string;
  explanation: string;
}

export type ViewLayer = "EXTERIOR" | "MUSCLES" | "ORGANS" | "SYSTEMS";
