/** Pings the API once so the header can show which brain is running. */
import { useEffect, useState } from "react";
import { HAS_BACKEND } from "@/api/client";
import { checkHealth } from "@/api/simulateApi";

export type BackendMode = "checking" | "ai" | "backend-demo" | "offline";

export function useBackendStatus(): { mode: BackendMode; interpreter: string } {
  const [mode, setMode] = useState<BackendMode>(HAS_BACKEND ? "checking" : "offline");
  const [interpreter, setInterpreter] = useState("demo-parser");

  useEffect(() => {
    if (!HAS_BACKEND) return;
    let cancelled = false;
    checkHealth()
      .then((health) => {
        if (cancelled) return;
        setInterpreter(health.interpreter);
        setMode(health.aiEnabled ? "ai" : "backend-demo");
      })
      .catch(() => {
        if (!cancelled) setMode("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { mode, interpreter };
}
