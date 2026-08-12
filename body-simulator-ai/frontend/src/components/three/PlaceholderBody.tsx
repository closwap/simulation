/**
 * Stand-in avatar, used until a .glb is dropped into public/models.
 *
 * It is not a decoration: it reacts to the same state as the real model, so
 * the entire pipeline can be demonstrated and tested before any asset exists.
 */
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { BodyState } from "@/types/body";
import { strain } from "@/simulation/vitalMeta";

interface Props {
  state: BodyState;
  showLabel?: boolean;
}

export function PlaceholderBody({ state, showLabel = true }: Props) {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#8FA6BC"),
        roughness: 0.45,
        metalness: 0.15,
        transparent: true,
        opacity: 0.92,
      }),
    [],
  );

  const fever = strain("temperature", state.temperature);
  const dryness = strain("hydration", state.hydration);

  useFrame((_, delta) => {
    const target = new THREE.Color("#8FA6BC")
      .lerp(new THREE.Color("#FF6B5A"), fever * 0.75)
      .lerp(new THREE.Color("#6E7482"), dryness * 0.35);
    material.color.lerp(target, Math.min(1, delta * 3));

    if (group.current) {
      // one breath cycle per respiratory beat
      const t = performance.now() / 1000;
      const breath = Math.sin(t * (state.respiratoryRate / 60) * Math.PI * 2);
      group.current.scale.set(1 + breath * 0.012, 1 + breath * 0.006, 1 + breath * 0.012);
    }
  });

  return (
    <group ref={group} position={[0, 0, 0]}>
      {/* head */}
      <mesh position={[0, 1.62, 0]} material={material}>
        <sphereGeometry args={[0.12, 32, 32]} />
      </mesh>
      {/* neck + torso */}
      <mesh position={[0, 1.46, 0]} material={material}>
        <cylinderGeometry args={[0.05, 0.07, 0.1, 20]} />
      </mesh>
      <mesh position={[0, 1.12, 0]} material={material}>
        <capsuleGeometry args={[0.17, 0.42, 8, 24]} />
      </mesh>
      {/* arms */}
      {[-1, 1].map((side) => (
        <mesh
          key={`arm-${side}`}
          position={[side * 0.26, 1.12, 0]}
          rotation={[0, 0, side * 0.14]}
          material={material}
        >
          <capsuleGeometry args={[0.055, 0.52, 6, 16]} />
        </mesh>
      ))}
      {/* legs */}
      {[-1, 1].map((side) => (
        <mesh key={`leg-${side}`} position={[side * 0.1, 0.44, 0]} material={material}>
          <capsuleGeometry args={[0.075, 0.62, 6, 16]} />
        </mesh>
      ))}

      {showLabel && (
        <Html center position={[0, 0.05, 0]} distanceFactor={4} pointerEvents="none">
          <div className="whitespace-nowrap rounded-full border border-line bg-panel/90 px-3 py-1 font-cond text-[10px] uppercase tracking-[0.22em] text-muted backdrop-blur">
            Human 3D model
          </div>
        </Html>
      )}
    </group>
  );
}
