/**
 * Checks whether the .glb is actually there before mounting the loader.
 *
 * Asking first is what lets the app ship with an empty models folder: no
 * thrown loader, no console noise, just the placeholder.
 */
import { useEffect, useState } from "react";

export type ModelStatus = "checking" | "available" | "missing";

export function useModelAvailability(url: string): ModelStatus {
  const [status, setStatus] = useState<ModelStatus>("checking");

  useEffect(() => {
    let cancelled = false;
    setStatus("checking");

    fetch(url, { method: "HEAD" })
      .then((response) => {
        if (cancelled) return;
        const type = response.headers.get("content-type") ?? "";
        // A dev server that answers with HTML is answering "not found".
        setStatus(response.ok && !type.includes("text/html") ? "available" : "missing");
      })
      .catch(() => {
        if (!cancelled) setStatus("missing");
      });

    return () => {
      cancelled = true;
    };
  }, [url]);

  return status;
}
