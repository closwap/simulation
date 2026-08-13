/**
 * The stage: camera, lights, floor, avatar.
 *
 * It knows the body state and nothing else — no engine, no API, no history.
 */
import { ContactShadows, Html, OrbitControls, useProgress } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import type { BodyState, ViewLayer } from "@/types/body";
import { useModelAvailability } from "@/hooks/useModelAvailability";
import { HumanModel } from "./HumanModel";
import { ModelBoundary } from "./ModelBoundary";
import { PlaceholderBody } from "./PlaceholderBody";
import { StageLighting } from "./StageLighting";
import { SweatSheen } from "./SweatSheen";

const MODEL_URL = import.meta.env.VITE_MODEL_URL ?? "/models/human.glb";

function LoadingLabel() {
  const { progress } = useProgress();
  return (
    <Html center pointerEvents="none">
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="h-px w-28 overflow-hidden bg-line">
          <div
            className="h-px bg-vital transition-[width] duration-300"
            style={{ width: `${Math.max(6, progress)}%` }}
          />
        </div>
        <p className="font-cond text-[10px] uppercase tracking-[0.24em] text-muted">
          Loading human model…
        </p>
      </div>
    </Html>
  );
}

/** Recentres the camera when the toolbar increments the token. */
function CameraReset({ token }: { token: number }) {
  const controls = useThree((three) => three.controls) as { reset?: () => void } | null;
  useEffect(() => {
    if (token > 0) controls?.reset?.();
  }, [token, controls]);
  return null;
}

interface Props {
  state: BodyState;
  layer: ViewLayer;
  autoRotate: boolean;
  recenterToken: number;
}

export function BodyStage({ state, layer, autoRotate, recenterToken }: Props) {
  const modelStatus = useModelAvailability(MODEL_URL);
  const [failed, setFailed] = useState(false);
  const useRealModel = modelStatus === "available" && !failed;

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 1.15, 3.4], fov: 34, near: 0.1, far: 50 }}
    >
      <StageLighting state={state} />

      <Suspense fallback={<LoadingLabel />}>
        {useRealModel ? (
          <ModelBoundary
            fallback={<PlaceholderBody state={state} />}
            onError={() => setFailed(true)}
          >
            <HumanModel url={MODEL_URL} state={state} />
          </ModelBoundary>
        ) : (
          <PlaceholderBody state={state} showLabel={modelStatus !== "checking"} />
        )}
      </Suspense>

      <SweatSheen level={state.sweating} />

      {/* examination platform */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[0.62, 0.66, 96]} />
        <meshBasicMaterial color="#1B2733" transparent opacity={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.94, 0.95, 96]} />
        <meshBasicMaterial color="#132030" transparent opacity={0.8} />
      </mesh>
      <ContactShadows position={[0, 0, 0]} opacity={0.5} scale={5} blur={2.6} far={2.4} color="#000000" />

      <OrbitControls
        makeDefault
        target={[0, 0.95, 0]}
        enablePan
        enableZoom
        minDistance={1.2}
        maxDistance={7}
        maxPolarAngle={Math.PI / 1.75}
        autoRotate={autoRotate}
        autoRotateSpeed={0.35}
        enableDamping
        dampingFactor={0.06}
      />
      <CameraReset token={recenterToken} />

      {layer !== "EXTERIOR" && (
        <Html center position={[0, 1.9, 0]} pointerEvents="none">
          <div className="whitespace-nowrap rounded-full border border-line bg-panel/90 px-3 py-1 font-cond text-[10px] uppercase tracking-[0.22em] text-muted">
            Couche « {layer} » à venir
          </div>
        </Html>
      )}
    </Canvas>
  );
}
