/**
 * Sweat readout: droplets whose count and speed follow the sweating value.
 *
 * A visual echo of a simulated number — never a claim about a real body.
 */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const MAX_DROPS = 90;
const dummy = new THREE.Object3D();

export function SweatSheen({ level }: { level: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: MAX_DROPS }, () => ({
        angle: Math.random() * Math.PI * 2,
        radius: 0.16 + Math.random() * 0.12,
        offset: Math.random(),
        top: 0.6 + Math.random() * 1.05,
        speed: 0.18 + Math.random() * 0.22,
      })),
    [],
  );

  useFrame(() => {
    if (!mesh.current) return;
    const intensity = Math.min(1, Math.max(0, level / 100));
    const visible = Math.round(intensity * MAX_DROPS);
    const t = performance.now() / 1000;

    seeds.forEach((seed, index) => {
      if (index >= visible) {
        dummy.scale.setScalar(0);
      } else {
        const progress = (seed.offset + t * seed.speed) % 1;
        dummy.position.set(
          Math.cos(seed.angle) * seed.radius,
          seed.top - progress * 0.75,
          Math.sin(seed.angle) * seed.radius,
        );
        dummy.scale.setScalar(0.008 + 0.006 * (1 - progress));
      }
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.visible = visible > 0;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_DROPS]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial
        color="#9FD8FF"
        emissive="#2C6C9E"
        emissiveIntensity={0.6}
        transparent
        opacity={0.7}
        roughness={0.1}
      />
    </instancedMesh>
  );
}
