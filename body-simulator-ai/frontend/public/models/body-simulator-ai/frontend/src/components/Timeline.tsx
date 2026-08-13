import { Pause, Play, RotateCcw } from "lucide-react";
import type { SimulationAction } from "@/types/body";
import { formatDuration } from "@/hooks/useSimulation";

const SPEEDS = [1, 2, 4] as const;

interface Props {
  totalHours: number;
  cursorHours: number;
  playing: boolean;
  speed: number;
  actions: SimulationAction[];
  onSeek: (hours: number) => void;
  onTogglePlay: () => void;
  onSpeed: (speed: number) => void;
  onRewind: () => void;
}

export function Timeline({
  totalHours,
  cursorHours,
  playing,
  speed,
  actions,
  onSeek,
  onTogglePlay,
  onSpeed,
  onRewind,
}: Props) {
  const ticks = buildTicks(totalHours);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={playing ? "Mettre en pause" : "Lancer la lecture"}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-raised/70 text-chalk transition-colors hover:border-vital/50 hover:text-vital"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[1px]" />}
        </button>
        <button
          type="button"
          onClick={onRewind}
          aria-label="Revenir au début"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-raised/70 text-muted transition-colors hover:border-vital/50 hover:text-vital"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <div className="flex-1">
          <div className="relative">
            {/* action bands: where each instruction acts on the timeline */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[10px] -translate-y-1/2">
              {actions.map((action) => (
                <span
                  key={action.id}
                  className="absolute inset-y-0 rounded-sm bg-vital/20"
                  style={{
                    left: `${(action.startHours / totalHours) * 100}%`,
                    width: `${Math.max(0.8, (action.durationHours / totalHours) * 100)}%`,
                  }}
                  title={`${action.label} — ${formatDuration(action.durationHours)}`}
                />
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={totalHours}
              step={totalHours / 600}
              value={cursorHours}
              onChange={(event) => onSeek(Number(event.target.value))}
              aria-label="Position dans la simulation"
              className="timeline-range relative w-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-1">
          {SPEEDS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onSpeed(option)}
              className={`h-7 rounded px-2 font-mono text-[10px] transition-colors ${
                speed === option ? "bg-vital/15 text-vital" : "text-dim hover:text-muted"
              }`}
            >
              {option}×
            </button>
          ))}
        </div>

        <span className="w-16 shrink-0 text-right font-mono text-xs tabular-nums text-chalk">
          {formatClock(cursorHours)}
        </span>
      </div>

      <div className="flex justify-between px-9 font-mono text-[10px] text-dim">
        {ticks.map((tick) => (
          <span key={tick}>{tick === 0 ? "0h" : `${tick}h`}</span>
        ))}
      </div>
    </div>
  );
}

function buildTicks(totalHours: number): number[] {
  const count = 6;
  const step = totalHours / count;
  return Array.from({ length: count + 1 }, (_, index) =>
    Number((index * step).toFixed(totalHours <= 2 ? 1 : 0)),
  );
}

function formatClock(hours: number): string {
  const whole = Math.floor(hours);
  const minutes = Math.floor((hours - whole) * 60);
  return `${String(whole).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
