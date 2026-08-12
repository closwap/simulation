/**
 * Lighting rig. The key light carries the thermal reading: it warms as the
 * simulated temperature rises and cools when it falls, and a small chest light
 * pulses at the current heart rate.
 */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { BodyState } from "@/types/body";
import { strain } from "@/simulation/vitalMeta";

const NEUTRAL = new THREE.Color("#C9DCEF");
const HOT = new THREE.Color("#FF8A63");
const COLD = new THREE.Color("#7FB2FF");

export function StageLighting({ state }: { state: BodyState }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const pulse = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const hot = state.temperature > 37.5 ? strain("temperature", state.temperature) : 0;
    const cold = state.temperature < 36.4 ? strain("temperature", state.temperature) : 0;

    if (key.current) {
      target.copy(NEUTRAL).lerp(HOT, hot * 0.8).lerp(COLD, cold * 0.8);
      key.current.color.lerp(target, Math.min(1, delta * 4));
    }

    if (pulse.current) {
      const beatsPerSecond = state.heartRate / 60;
      const phase = (performance.now() / 1000) * beatsPerSecond;
      const beat = Math.pow(Math.max(0, Math.sin(phase * Math.PI * 2)), 12);
      pulse.current.intensity = 0.25 + beat * 2.6;
    }
  });

  return (
    <>
      <ambientLight intensity={0.35} color="#5C7F9E" />
      <directionalLight ref={key} position={[2.6, 4.2, 3]} intensity={2.1} color="#C9DCEF" />
      {/* cold rim light, keeps the silhouette readable against the dark stage */}
      <directionalLight position={[-3.4, 2.2, -2.6]} intensity={1.5} color="#3E6FB5" />
      <pointLight ref={pulse} position={[0, 1.2, 0.45]} distance={2.2} color="#FF5A5F" intensity={0.3} />
    </>
  );
}
