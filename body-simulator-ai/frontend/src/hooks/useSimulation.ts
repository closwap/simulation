/**
 * The only bridge between the engine and React.
 *
 * Components read `state`, `frames` and `history` from here and call the
 * returned commands. They never import the engine, and the engine never
 * imports React — swapping either side leaves the other untouched.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { interpretInstruction } from "@/api/simulateApi";
import { HAS_BACKEND } from "@/api/client";
import { parseInstruction } from "@/simulation/localParser";
import { baselineState, runSimulation, stateAt } from "@/simulation/simulationEngine";
import type { ParsedCommand, SimulationAction } from "@/types/body";

export interface HistoryEntry {
  id: string;
  at: number;
  label: string;
  detail: string;
  instruction: string;
  source: string;
  startHours: number;
}

export type CommandStatus = "idle" | "interpreting" | "error";

/** Simulated hours per real second at 1×. */
const BASE_TEMPO = 0.5;
const TICK_MS = 50;

const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

/** Human-readable summary of an action, used in the history panel. */
export function describeCommand(command: ParsedCommand): string {
  const p = command.parameters;
  switch (command.type) {
    case "FEVER":
      return `${p.temperature?.toFixed(1)} °C — ${formatDuration(command.durationHours)}`;
    case "EXERCISE":
      return p.repetitions
        ? `${p.repetitions} répétitions — intensité ${Math.round((p.intensity ?? 0) * 100)} %`
        : `${formatDuration(command.durationHours)} — intensité ${Math.round((p.intensity ?? 0) * 100)} %`;
    case "DEHYDRATION":
      return `${formatDuration(p.hoursWithoutWater ?? command.durationHours)} sans boire`;
    case "HYDRATION":
      return `${Math.round(p.volumeMl ?? 0)} ml`;
    case "SUGAR_INTAKE":
      return `${Math.round(p.grams ?? 0)} g de sucre`;
    case "FATIGUE":
      return `niveau ${Math.round(p.level ?? 0)} / 100`;
    case "COLD_EXPOSURE":
      return `${Math.round(p.ambientTemperature ?? 0)} °C ambiants — ${formatDuration(command.durationHours)}`;
    default:
      return formatDuration(command.durationHours);
  }
}

export function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  const whole = Math.floor(hours);
  const minutes = Math.round((hours - whole) * 60);
  return minutes ? `${whole} h ${String(minutes).padStart(2, "0")}` : `${whole} h`;
}

export function useSimulation() {
  const [actions, setActions] = useState<SimulationAction[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [cursorHours, setCursorHours] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [status, setStatus] = useState<CommandStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [lastCommand, setLastCommand] = useState<(ParsedCommand & { source: string }) | null>(null);

  const { frames, totalHours } = useMemo(
    () => runSimulation(baselineState(), actions),
    [actions],
  );

  const state = useMemo(() => stateAt(frames, cursorHours), [frames, cursorHours]);

  // Playback clock. A 50 ms tick keeps React work bounded while the curve
  // itself stays continuous, since every frame is precomputed.
  const totalRef = useRef(totalHours);
  totalRef.current = totalHours;
  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setCursorHours((current) => {
        const next = current + (TICK_MS / 1000) * BASE_TEMPO * speed;
        if (next >= totalRef.current) {
          setPlaying(false);
          return totalRef.current;
        }
        return next;
      });
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [playing, speed]);

  const reset = useCallback(() => {
    setActions([]);
    setHistory([]);
    setCursorHours(0);
    setPlaying(false);
    setStatus("idle");
    setMessage(null);
    setLastCommand(null);
  }, []);

  const applyCommand = useCallback(
    (command: ParsedCommand, instruction: string, source: string) => {
      if (command.type === "RESET") {
        reset();
        setMessage("Corps réinitialisé.");
        return;
      }
      if (command.type === "UNKNOWN") {
        setStatus("error");
        setMessage(command.explanation);
        return;
      }

      const action: SimulationAction = {
        id: newId(),
        type: command.type,
        parameters: command.parameters,
        durationHours: command.durationHours,
        label: command.label,
        explanation: command.explanation,
        // A new action starts where the playhead sits, so instructions can be
        // stacked to build a scenario instead of replacing each other.
        startHours: cursorHours,
        issuedAt: Date.now(),
        source,
        instruction,
      };

      setActions((current) => [...current, action]);
      setHistory((current) => [
        {
          id: action.id,
          at: action.issuedAt,
          label: command.label,
          detail: describeCommand(command),
          instruction,
          source,
          startHours: action.startHours,
        },
        ...current,
      ]);
      setLastCommand({ ...command, source });
      setStatus("idle");
      setMessage(null);
      setPlaying(true);
    },
    [cursorHours, reset],
  );

  /** Backend first, local parser as the fallback — the app always answers. */
  const submitInstruction = useCallback(
    async (instruction: string) => {
      const trimmed = instruction.trim();
      if (!trimmed) return;

      if (!HAS_BACKEND) {
        applyCommand(parseInstruction(trimmed), trimmed, "demo");
        return;
      }

      setStatus("interpreting");
      setMessage(null);
      try {
        const command = await interpretInstruction(trimmed, state);
        applyCommand(command, trimmed, command.source);
      } catch {
        applyCommand(parseInstruction(trimmed), trimmed, "demo (hors ligne)");
        setMessage("Backend injoignable — interprétation locale utilisée.");
      }
    },
    [applyCommand, state],
  );

  const seek = useCallback((hours: number) => {
    setPlaying(false);
    setCursorHours(Math.max(0, hours));
  }, []);

  return {
    state,
    frames,
    actions,
    history,
    totalHours,
    cursorHours,
    playing,
    speed,
    status,
    message,
    lastCommand,
    submitInstruction,
    applyCommand,
    seek,
    setPlaying,
    setSpeed,
    reset,
  };
}
