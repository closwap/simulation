import { Activity, Cpu, WifiOff } from "lucide-react";
import type { BackendMode } from "@/hooks/useBackendStatus";

const MODES: Record<BackendMode, { text: string; dot: string; hint: string }> = {
  checking: { text: "Connexion…", dot: "bg-muted", hint: "Vérification du backend" },
  ai: { text: "Online — IA", dot: "bg-vital", hint: "Instructions interprétées par le modèle distant" },
  "backend-demo": { text: "Online — Démo", dot: "bg-warn", hint: "Backend connecté, sans clé API : parseur intégré" },
  offline: { text: "Local — Démo", dot: "bg-cold", hint: "Tout tourne dans le navigateur, sans réseau" },
};

interface Props {
  mode: BackendMode;
  interpreter: string;
  strain: number;
}

export function Header({ mode, interpreter, strain }: Props) {
  const status = MODES[mode];

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 sm:px-6">
      <div className="flex items-baseline gap-3">
        <Activity className="h-4 w-4 shrink-0 self-center text-vital" aria-hidden />
        <h1 className="font-cond text-sm uppercase tracking-[0.3em] text-chalk">
          Body Simulator <span className="text-vital">AI</span>
        </h1>
        <span className="hidden font-mono text-[10px] text-dim sm:inline">v1.0</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 font-mono text-[11px] text-muted md:flex">
          <span className="text-dim">écart global</span>
          <span className="tabular-nums text-chalk">{String(strain).padStart(2, "0")}%</span>
        </div>
        <div className="flex items-center gap-2" title={`${status.hint} (${interpreter})`}>
          {mode === "offline" ? (
            <WifiOff className="h-3.5 w-3.5 text-cold" aria-hidden />
          ) : (
            <Cpu className="h-3.5 w-3.5 text-muted" aria-hidden />
          )}
          <span className={`h-1.5 w-1.5 rounded-full ${status.dot} ${mode === "checking" ? "animate-pulse" : ""}`} />
          <span className="font-cond text-[11px] uppercase tracking-[0.18em] text-muted">
            {status.text}
          </span>
        </div>
      </div>
    </header>
  );
}
