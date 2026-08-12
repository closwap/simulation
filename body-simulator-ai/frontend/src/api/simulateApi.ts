/**
 * Calls to the simulation API.
 *
 * The backend returns a validated action; it never returns code, markup or a
 * new UI state. Whatever comes back is sanitised again on this side before it
 * reaches the engine.
 */
import type { ActionType, BodyState, ParsedCommand } from "@/types/body";
import { ACTION_EXPLANATIONS, ACTION_LABELS } from "@/simulation/localParser";
import { ACTION_PARAMS, sanitizeCommand } from "@/simulation/validation";
import { apiFetch } from "./client";

export interface HealthResponse {
  status: string;
  interpreter: string;
  aiEnabled: boolean;
}

interface SimulateResponse {
  action: {
    action: string;
    parameters: Record<string, number>;
    durationHours: number;
    label?: string;
    explanation?: string;
  };
  source: string;
  warnings: { field: string; message: string }[];
}

export interface InterpretedCommand extends ParsedCommand {
  source: string;
  warnings: string[];
}

export function checkHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/api/health", { method: "GET" }, 6000);
}

export async function interpretInstruction(
  instruction: string,
  currentState: BodyState,
): Promise<InterpretedCommand> {
  const payload = await apiFetch<SimulateResponse>("/api/simulate", {
    method: "POST",
    body: JSON.stringify({ instruction, currentState, locale: "fr" }),
  });

  const type = (
    payload.action.action in ACTION_PARAMS ? payload.action.action : "UNKNOWN"
  ) as ActionType;

  const command = sanitizeCommand({
    type,
    parameters: payload.action.parameters ?? {},
    durationHours: payload.action.durationHours,
    label: payload.action.label || ACTION_LABELS[type],
    explanation: payload.action.explanation || ACTION_EXPLANATIONS[type],
  });

  return {
    ...command,
    source: payload.source,
    warnings: (payload.warnings ?? []).map((w) => `${w.field} : ${w.message}`),
  };
}
