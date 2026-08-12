import { CornerDownLeft, Loader2 } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { CommandStatus } from "@/hooks/useSimulation";

interface Props {
  status: CommandStatus;
  message: string | null;
  explanation: string | null;
  source: string | null;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (instruction: string) => void;
}

export function CommandBar({
  status,
  message,
  explanation,
  source,
  value,
  onChange,
  onSubmit,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [hint, setHint] = useState(0);
  const busy = status === "interpreting";

  // A rotating placeholder teaches the syntax without a tutorial.
  useEffect(() => {
    const timer = window.setInterval(() => setHint((current) => current + 1), 5200);
    return () => window.clearInterval(timer);
  }, []);

  const placeholders = [
    "Donne-lui 39,5 °C de fièvre pendant 6 heures",
    "Fais-le courir pendant 30 minutes",
    "Il n'a pas bu depuis 12 heures",
    "Fais-lui faire 50 pompes",
    "Fais-le boire 2 litres d'eau",
  ];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy || !value.trim()) return;
    onSubmit(value);
    onChange("");
    input.current?.focus();
  };

  return (
    <div className="space-y-2">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <label htmlFor="instruction" className="sr-only">
            Que voulez-vous faire au corps ?
          </label>
          <span
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-vital/70"
          >
            ›
          </span>
          <input
            id="instruction"
            ref={input}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholders[hint % placeholders.length]}
            autoComplete="off"
            className="h-11 w-full rounded-lg border border-line bg-raised/70 pl-7 pr-3 text-sm text-chalk placeholder:text-dim/80 outline-none transition-colors duration-200 focus:border-vital/60 focus:ring-1 focus:ring-vital/20"
          />
        </div>
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="flex h-11 items-center gap-2 rounded-lg border border-vital/40 bg-vital/10 px-4 font-cond text-[11px] uppercase tracking-[0.2em] text-vital transition-all duration-200 hover:bg-vital/20 disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-dim"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CornerDownLeft className="h-3.5 w-3.5" />}
          {busy ? "Lecture" : "Simuler"}
        </button>
      </form>

      <p
        className={`min-h-[2.25rem] text-xs leading-relaxed ${
          status === "error" ? "text-warn" : "text-muted"
        }`}
        aria-live="polite"
      >
        {message ?? explanation ?? "Écrivez une instruction, ou lancez un scénario ci-dessous."}
        {source && !message && status !== "error" && (
          <span className="ml-2 font-mono text-[10px] text-dim">via {source}</span>
        )}
      </p>
    </div>
  );
}
