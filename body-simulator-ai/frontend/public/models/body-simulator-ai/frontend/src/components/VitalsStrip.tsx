import type { BodyState } from "@/types/body";
import { VITALS } from "@/simulation/vitalMeta";
import { VitalCard } from "./VitalCard";

export function VitalsStrip({ state }: { state: BodyState }) {
  return (
    <div className="grid grid-cols-2 border-t border-line bg-panel/40 sm:grid-cols-4 xl:grid-cols-8">
      {VITALS.map((meta) => (
        <VitalCard key={meta.key} meta={meta} value={state[meta.key]} />
      ))}
    </div>
  );
}
