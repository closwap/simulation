/**
 * Loads whatever .glb sits at VITE_MODEL_URL and drives it from the body state.
 *
 * The model is normalised on load (recentred, scaled to 1.75 m) so swapping
 * human.glb for human_anatomy.glb — or any other rig — needs no code change.
 */
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BodyState } from "@/types/body";
import { strain } from "@/simulation/vitalMeta";

interface Props {
  url: string;
  state: BodyState;
  /** Target height in scene units (metres). */
  height?: number;
}

const FEVER_TINT = new THREE.Color("#FF6B5A");
const DRY_TINT = new THREE.Color("#6E7482");

export function HumanModel({ url, state, height = 1.75 }: Props) {
  const { scene } = useGLTF(url);
  const group = useRef<THREE.Group>(null);

  // Clone once: the cached GLTF scene is shared, and tinting must not leak.
  const { model, skins } = useMemo(() => {
    const clone = scene.clone(true);
    const tinted: { material: THREE.MeshStandardMaterial; base: THREE.Color }[] = [];

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = materials.map((source) => {
        const copy = (source as THREE.MeshStandardMaterial).clone();
        if (copy.color) tinted.push({ material: copy, base: copy.color.clone() });
        return copy;
      });
      if (!Array.isArray(mesh.material)) return;
      if (mesh.material.length === 1) mesh.material = mesh.material[0];
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const scale = size.y > 0 ? height / size.y : 1;
    clone.scale.setScalar(scale);
    clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    return { model: clone, skins: tinted };
  }, [scene, height]);

  useEffect(
    () => () => {
      skins.forEach(({ material }) => material.dispose());
    },
    [skins],
  );

  const fever = strain("temperature", state.temperature);
  const dryness = strain("hydration", state.hydration);
  const target = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const blend = Math.min(1, delta * 3);
    skins.forEach(({ material, base }) => {
      target.copy(base).lerp(FEVER_TINT, fever * 0.6).lerp(DRY_TINT, dryness * 0.3);
      material.color.lerp(target, blend);
      if (material.emissive) {
        material.emissive.lerp(new THREE.Color("#3A0D08").multiplyScalar(fever), blend);
      }
    });

    if (group.current) {
      const t = performance.now() / 1000;
      const breath = Math.sin(t * (state.respiratoryRate / 60) * Math.PI * 2);
      group.current.scale.set(1 + breath * 0.01, 1 + breath * 0.005, 1 + breath * 0.01);
    }
  });

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}
