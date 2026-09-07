import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Group, InstancedMesh, Object3D } from 'three';
import { Foliage } from '../Garden';
import { random } from '../Primitives';
import { useExperience } from '../../../experience/ExperienceContext';
import type { Vec3 } from '../../../experience/config';

// Lightweight instanced bamboo; the original GLB is retained in public/models.
export function BambooGrove() {
  const stems = useRef<InstancedMesh>(null),
    nodes = useRef<InstancedMesh>(null),
    grove = useRef<Group>(null);
  const { reducedMotion } = useExperience();
  const stalks = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        x: 8 + random(i) * 9,
        z: -4 - random(i + 90) * 10,
        h: 4 + random(i + 250) * 4,
      })),
    []
  );
  const leaves = useMemo(
    () =>
      stalks.flatMap((s, i) =>
        Array.from({ length: 7 }, (_, j) => ({
          position: [
            s.x + Math.sin(i + j) * 0.65,
            s.h * 0.65 + j * 0.22,
            s.z + Math.cos(i + j) * 0.65,
          ] as Vec3,
          rotation: [j * 0.2, i + j, 0.4] as Vec3,
          scale: [0.72, 0.065, 0.15] as Vec3,
          color: ['#69905a', '#487447', '#87a36b'][j % 3],
        }))
      ),
    [stalks]
  );
  useLayoutEffect(() => {
    if (!stems.current || !nodes.current) return;
    const d = new Object3D();
    stalks.forEach((s, i) => {
      d.position.set(s.x, s.h / 2, s.z);
      d.scale.set(0.08, s.h, 0.08);
      d.updateMatrix();
      stems.current!.setMatrixAt(i, d.matrix);
      stems.current!.setColorAt(i, new Color(i % 2 ? '#638454' : '#88a166'));
      for (let j = 0; j < 7; j++) {
        d.position.set(s.x, (s.h * (j + 0.5)) / 7, s.z);
        d.scale.set(0.09, 0.027, 0.09);
        d.updateMatrix();
        nodes.current!.setMatrixAt(i * 7 + j, d.matrix);
      }
    });
    for (const mesh of [stems.current, nodes.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    if (stems.current.instanceColor) stems.current.instanceColor.needsUpdate = true;
  }, [stalks]);
  useFrame(({ clock }) => {
    if (grove.current)
      grove.current.rotation.z = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.55) * 0.002;
  });
  return (
    <group ref={grove}>
      <instancedMesh ref={stems} args={[undefined, undefined, stalks.length]} castShadow>
        <cylinderGeometry args={[0.8, 1, 1, 6]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={nodes} args={[undefined, undefined, stalks.length * 7]}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial color="#b2bb85" roughness={1} />
      </instancedMesh>
      <Foliage data={leaves} leaf />
    </group>
  );
}
