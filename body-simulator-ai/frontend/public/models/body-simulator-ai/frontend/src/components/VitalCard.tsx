import { colorOf, formatVital, type VitalMeta } from "@/simulation/vitalMeta";

interface Props {
  meta: VitalMeta;
  value: number;
}

/** One readout: name, number, and where that number sits on its scale. */
export function VitalCard({ meta, value }: Props) {
  const color = colorOf(meta.key, value);
  const [low, high] = meta.display;
  const position = ((value - low) / (high - low)) * 100;
  const nominalStart = ((meta.nominal[0] - low) / (high - low)) * 100;
  const nominalWidth = ((meta.nominal[1] - meta.nominal[0]) / (high - low)) * 100;

  return (
    <div className="group relative min-w-0 border-l border-line px-3 py-2.5 first:border-l-0 sm:px-4">
      <div className="flex items-center gap-1.5">
        <span aria-hidden className="text-[11px] leading-none opacity-70">
          {meta.glyph}
        </span>
        <span className="truncate font-cond text-[10px] uppercase tracking-[0.16em] text-muted">
          {meta.label}
        </span>
      </div>

      <div className="mt-1 flex items-baseline gap-1">
        <span
          className="font-mono text-xl tabular-nums transition-colors duration-500 ease-instrument sm:text-2xl"
          style={{ color }}
        >
          {formatVital(meta.key, value)}
        </span>
        <span className="font-mono text-[10px] text-dim">{meta.unit}</span>
      </div>

      <div className="relative mt-2 h-[3px] w-full rounded-full bg-line/60">
        <span
          className="absolute inset-y-0 rounded-full bg-vital/15"
          style={{ left: `${nominalStart}%`, width: `${nominalWidth}%` }}
        />
        <span
          className="absolute top-1/2 h-[9px] w-[2px] -translate-y-1/2 rounded-full transition-[left] duration-500 ease-instrument"
          style={{
            left: `${Math.min(99.5, Math.max(0.5, position))}%`,
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}`,
          }}
        />
      </div>
    </div>
  );
}
