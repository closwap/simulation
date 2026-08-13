/**
 * How each vital is named, formatted and judged.
 *
 * "Judged" here means: how far the reading has drifted from a resting body —
 * the colour scale of the whole interface is derived from this and nothing
 * else, so a number, a gauge and a light all agree without being told twice.
 */
import type { BodyState, VitalKey } from "@/types/body";
import { STATE_LIMITS } from "./validation";

export type Severity = "nominal" | "lowWarn" | "lowAlert" | "highWarn" | "highAlert";

export const SEVERITY_COLOR: Record<Severity, string> = {
  nominal: "#57C9C0",
  lowWarn: "#5B8DEF",
  lowAlert: "#5B8DEF",
  highWarn: "#F0A13C",
  highAlert: "#FF5A5F",
};

export interface VitalMeta {
  key: VitalKey;
  label: string;
  glyph: string;
  unit: string;
  decimals: number;
  /** [low, high] band of a body at rest. */
  nominal: [number, number];
  /** Outside this band the reading is flagged as extreme. */
  alert: [number, number];
  /** Scale shown by the gauge, narrower than the hard clamp limits. */
  display: [number, number];
}

export const VITALS: VitalMeta[] = [
  { key: "temperature", label: "Température", glyph: "🌡", unit: "°C", decimals: 1, nominal: [36.4, 37.5], alert: [35, 39.5], display: [34, 42] },
  { key: "heartRate", label: "Fréq. cardiaque", glyph: "❤️", unit: "bpm", decimals: 0, nominal: [55, 100], alert: [45, 140], display: [40, 200] },
  { key: "respiratoryRate", label: "Respiration", glyph: "🫁", unit: "/min", decimals: 0, nominal: [12, 20], alert: [8, 30], display: [6, 45] },
  { key: "hydration", label: "Hydratation", glyph: "💧", unit: "%", decimals: 0, nominal: [85, 100], alert: [65, 100], display: [0, 100] },
  { key: "energy", label: "Énergie", glyph: "⚡", unit: "%", decimals: 0, nominal: [60, 100], alert: [30, 100], display: [0, 100] },
  { key: "fatigue", label: "Fatigue", glyph: "😴", unit: "%", decimals: 0, nominal: [0, 25], alert: [0, 60], display: [0, 100] },
  { key: "bloodGlucose", label: "Glycémie", glyph: "🩸", unit: "mg/dL", decimals: 0, nominal: [70, 120], alert: [55, 180], display: [40, 260] },
  { key: "oxygenSaturation", label: "Saturation O₂", glyph: "🫧", unit: "%", decimals: 0, nominal: [95, 100], alert: [90, 100], display: [80, 100] },
];

export const VITAL_BY_KEY: Record<VitalKey, VitalMeta> = VITALS.reduce(
  (acc, meta) => ({ ...acc, [meta.key]: meta }),
  {} as Record<VitalKey, VitalMeta>,
);

export function severityOf(key: VitalKey, value: number): Severity {
  const meta = VITAL_BY_KEY[key];
  if (!meta) return "nominal";
  if (value < meta.alert[0]) return "lowAlert";
  if (value > meta.alert[1]) return "highAlert";
  if (value < meta.nominal[0]) return "lowWarn";
  if (value > meta.nominal[1]) return "highWarn";
  return "nominal";
}

export function colorOf(key: VitalKey, value: number): string {
  return SEVERITY_COLOR[severityOf(key, value)];
}

export function formatVital(key: VitalKey, value: number): string {
  const meta = VITAL_BY_KEY[key];
  return value.toFixed(meta ? meta.decimals : 0);
}

/** 0 → resting, 1 → at the edge of the clamp. Drives the visual effects. */
export function strain(key: VitalKey, value: number): number {
  const meta = VITAL_BY_KEY[key];
  const limits = STATE_LIMITS[key];
  if (!meta) return 0;
  if (value >= meta.nominal[0] && value <= meta.nominal[1]) return 0;
  const [distance, span] =
    value > meta.nominal[1]
      ? [value - meta.nominal[1], limits.max - meta.nominal[1]]
      : [meta.nominal[0] - value, meta.nominal[0] - limits.min];
  return span <= 0 ? 0 : Math.min(1, distance / span);
}

/** Single 0–100 readout of how far the whole body has drifted. */
export function overallStrain(state: BodyState): number {
  const keys: VitalKey[] = ["temperature", "heartRate", "hydration", "oxygenSaturation", "energy"];
  const worst = keys.reduce((max, key) => Math.max(max, strain(key, state[key])), 0);
  return Math.round(worst * 100);
}
