import { Trash2 } from "lucide-react";
import type { HistoryEntry } from "@/hooks/useSimulation";

interface Props {
  entries: HistoryEntry[];
  onReset: () => void;
  onSeek: (hours: number) => void;
}

export function HistoryPanel({ entries, onReset, onSeek }: Props) {
  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="font-cond text-[10px] uppercase tracking-[0.24em] text-muted">Journal</h2>
        <span className="font-mono text-[10px] text-dim">{entries.length}</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {entries.length === 0 ? (
          <p className="px-2 py-6 text-xs leading-relaxed text-dim">
            Aucune action pour l'instant. La première instruction ouvrira la chronologie.
          </p>
        ) : (
          <ol className="space-y-1">
            {entries.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onSeek(entry.startHours)}
                  className="w-full rounded-md px-2 py-2 text-left transition-colors hover:bg-raised/70"
                  title={entry.instruction}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13px] text-chalk">{entry.label}</span>
                    <span className="shrink-0 font-mono text-[10px] text-dim">
                      {new Date(entry.at).toLocaleTimeString("fr-FR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-[11px] text-muted">{entry.detail}</span>
                    <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider text-dim">
                      {entry.source}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={onReset}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 font-cond text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:border-alert/50 hover:text-alert"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Reset body
        </button>
      </div>
    </section>
  );
}
