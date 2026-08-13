import type { ViewLayer } from "@/types/body";

const LAYERS: { id: ViewLayer; label: string; ready: boolean }[] = [
  { id: "EXTERIOR", label: "Extérieur", ready: true },
  { id: "MUSCLES", label: "Muscles", ready: false },
  { id: "ORGANS", label: "Organes", ready: false },
  { id: "SYSTEMS", label: "Systèmes", ready: false },
];

interface Props {
  layer: ViewLayer;
  onChange: (layer: ViewLayer) => void;
}

/** Only the exterior layer is implemented; the rest are wired and waiting. */
export function LayerSwitch({ layer, onChange }: Props) {
  return (
    <div className="flex gap-1 rounded-full border border-line bg-panel/80 p-1 backdrop-blur">
      {LAYERS.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={!item.ready}
          onClick={() => onChange(item.id)}
          title={item.ready ? undefined : "Couche prévue dans l'architecture, pas encore modélisée"}
          className={`rounded-full px-2.5 py-1 font-cond text-[10px] uppercase tracking-[0.16em] transition-colors ${
            layer === item.id ? "bg-vital/15 text-vital" : "text-dim"
          } ${item.ready ? "hover:text-chalk" : "cursor-not-allowed opacity-45"}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
