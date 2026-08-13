import { PRESETS } from "@/simulation/presets";

interface Props {
  onRun: (instruction: string) => void;
  onFill: (instruction: string) => void;
  disabled?: boolean;
}

/** Click runs the scenario; the arrow only drops the sentence in the field. */
export function QuickCommands({ onRun, onFill, disabled }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {PRESETS.map((preset) => (
        <div
          key={preset.id}
          className="group flex items-stretch overflow-hidden rounded-full border border-line bg-raised/60 transition-colors duration-200 hover:border-vital/40 focus-within:border-vital/60"
        >
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRun(preset.instruction)}
            className="flex items-center gap-1.5 py-1.5 pl-3 pr-2 font-cond text-[11px] uppercase tracking-[0.14em] text-muted transition-colors group-hover:text-chalk disabled:opacity-40"
            title={preset.instruction}
          >
            <span aria-hidden>{preset.emoji}</span>
            {preset.label}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onFill(preset.instruction)}
            aria-label={`Écrire « ${preset.instruction} » dans le champ`}
            className="border-l border-line px-2 font-mono text-[11px] text-dim transition-colors hover:text-vital disabled:opacity-40"
          >
            ↖
          </button>
        </div>
      ))}
    </div>
  );
}
