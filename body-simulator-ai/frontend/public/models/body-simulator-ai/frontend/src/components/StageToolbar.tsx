import { Orbit, Crosshair } from "lucide-react";

interface Props {
  autoRotate: boolean;
  onToggleRotate: () => void;
  onRecenter: () => void;
}

export function StageToolbar({ autoRotate, onToggleRotate, onRecenter }: Props) {
  return (
    <div className="flex gap-1 rounded-full border border-line bg-panel/80 p-1 backdrop-blur">
      <button
        type="button"
        onClick={onToggleRotate}
        aria-pressed={autoRotate}
        title="Rotation automatique"
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          autoRotate ? "bg-vital/15 text-vital" : "text-dim hover:text-chalk"
        }`}
      >
        <Orbit className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onRecenter}
        title="Recentrer la caméra"
        className="flex h-7 w-7 items-center justify-center rounded-full text-dim transition-colors hover:text-chalk"
      >
        <Crosshair className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
