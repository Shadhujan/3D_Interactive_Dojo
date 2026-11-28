import { useLayoutEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Color, Group, InstancedMesh, MathUtils, Object3D } from 'three';
import { Box, Beam, Interactive, PaperLantern } from './Primitives';
import { palette, random, surfaceTexture } from './surfaces';
import { useExperience } from '../../experience/useExperience';
import { isGrassArea, RETREAT, SAKURA, WORLD_RADIUS, type Vec3 } from '../../experience/config';
import { Grass } from './Grass';

type Instance = { position: Vec3; scale: Vec3; rotation?: Vec3; color: string };
export function Foliage({ data, leaf = false, shadows = true }: { data: Instance[]; leaf?: boolean; shadows?: boolean }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const dummy = new Object3D();
    data.forEach((item, i) => {
      dummy.position.set(...item.position);
      dummy.scale.set(...item.scale);
      dummy.rotation.set(...(item.rotation ?? [0, 0, 0]));
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
      mesh.current!.setColorAt(i, new Color(item.color));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [data]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, data.length]} castShadow={shadows} receiveShadow>
      {leaf ? <octahedronGeometry args={[1, 0]} /> : <icosahedronGeometry args={[1, 1]} />}
      <meshStandardMaterial roughness={1} flatShading={leaf} emissive="#3f5445" emissiveIntensity={0.13} />
    </instancedMesh>
  );
}
const trees: { x: number; z: number; h: number; pink: boolean; outer?: boolean }[] = [
  { ...SAKURA, pink: true },
  { x: -8, z: -9, h: 6.2, pink: false },
  { x: -17, z: -4, h: 5.7, pink: false },
  { x: -18, z: 13.5, h: 4.5, pink: false },
  { x: 7, z: -13, h: 6.8, pink: false },
  { x: 17, z: 7, h: 5.8, pink: false },
  { x: -2, z: -17, h: 7.5, pink: false },
  { x: 15, z: -13, h: 7, pink: false },
  ...Array.from({ length: 20 }, (_, i) => {
    const angle = i / 20 * Math.PI * 2;
    const radius = WORLD_RADIUS - 2.8 + random(i + 51) * 1.2;
    return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, h: 4.8 + random(i + 63) * 2.4, pink: i % 7 === 2, outer: true };
  }).filter(tree => Math.hypot(tree.x - RETREAT.x, tree.z - RETREAT.z) > 6),
];
export function GardenTrees() {
  const crowns = useMemo<Instance[]>(
    () =>
      trees.flatMap((tree, t) =>
        Array.from({ length: tree.outer ? 23 : 42 }, (_, i) => {
          const a = random(i + t * 22) * Math.PI * 2,
            r = Math.sqrt(random(i + 120 + t * 21)) * (tree.outer ? 2.6 : 3.1);
          return {
            position: [
              tree.x + Math.cos(a) * r,
              tree.h + random(i + t * 49 + 60) * 1.05 - r * 0.34,
              tree.z + Math.sin(a) * r,
            ],
            rotation: [random(i) * 0.4, i * 2.4, random(i + 5) * 0.3],
            scale: [0.46 + random(i + t * 7) * 0.85, 0.28 + random(i + t * 13 + 30) * 0.69, 0.50 + random(i + t * 11 + 5) * 0.70],
            color: tree.pink
              ? ['#e9b9b5', '#c68391', '#efd0c6', '#b36e84'][i % 4]
              : ['#405d4b', '#53735b', '#728666', '#36594f'][i % 4],
          };
        })
      ),
    []
  );
  return (
    <group>
      {trees.map((tree, i) => (
        <group key={i} position={[tree.x, 0, tree.z]}>
          <Beam from={[0, 0, 0]} to={[0.23, tree.h * 0.52, -0.18]} radius={0.29} color="#514638" />
          <Beam from={[0.23, tree.h * 0.52, -0.18]} to={[0.52, tree.h, 0.26]} radius={0.19} color="#655440" />
          {(tree.outer ? [0, 2] : [0, 1, 2, 3]).map((j) => (
            <Beam
              key={j}
              from={[0.1, tree.h * 0.62, 0]}
              to={[Math.sin(j * 1.57) * 1.8, tree.h - 0.2, Math.cos(j * 1.57) * 1.8]}
              radius={0.14}
              color="#514638"
            />
          ))}
        </group>
      ))}
      <Foliage data={crowns} />
    </group>
  );
}
export function Petals() {
  const mesh = useRef<InstancedMesh>(null),
    dummy = useMemo(() => new Object3D(), []);
  const { reducedMotion } = useExperience();
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = reducedMotion ? 0 : clock.elapsedTime;
    for (let i = 0; i < 55; i++) {
      const phase = t * (0.16 + random(i) * 0.13) + random(i + 3) * 7;
      dummy.position.set(
        SAKURA.x - 1 + random(i + 1) * 6 + Math.sin(phase) * 0.5,
        0.08 + (7 - (phase % 7)),
        SAKURA.z - 2 + random(i + 2) * 6 + Math.cos(phase) * 0.8
      );
      dummy.rotation.set(phase, i, phase * 0.7);
      dummy.scale.set(0.07, 0.014, 0.035);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 55]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#efb7bd" side={2} />
    </instancedMesh>
  );
}
export function StoneLantern({ position }: { position: Vec3 }) {
  const { night } = useExperience();
  return (
    <group position={position}>
      <Box size={[0.72, 0.16, 0.72]} position={[0, 0.08, 0]} color="#747d6b" finish="stone" />
      <Box size={[0.2, 0.8, 0.2]} position={[0, 0.5, 0]} color="#a4a794" finish="stone" />
      <Box size={[0.58, 0.1, 0.58]} position={[0, 0.94, 0]} color="#939a86" />
      <mesh position={[0, 1.16, 0]}>
        <boxGeometry args={[0.32, 0.35, 0.32]} />
        <meshStandardMaterial
          color="#ead298"
          emissive="#ffc05d"
          emissiveIntensity={night ? 1.6 : 0.2}
        />
      </mesh>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <Box
            key={x + ':' + z}
            position={[x * 0.24, 1.17, z * 0.24]}
            size={[0.07, 0.42, 0.07]}
            color="#929982"
          />
        ))
      )}
      <mesh position={[0, 1.49, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.6, 0.35, 4]} />
        <meshStandardMaterial color="#697860" />
      </mesh>
      <mesh position={[0, 1.73, 0]}>
        <sphereGeometry args={[0.1, 8, 6]} />
        <meshStandardMaterial color="#949c83" />
      </mesh>
    </group>
  );
}
export function ArrivalBell() {
  const bell = useRef<Group>(null),
    amplitude = useRef(0),
    lastRing = useRef(0),
    phase = useRef(0);
  const { bellCount, reducedMotion } = useExperience();
  useFrame((_, delta) => {
    if (bellCount !== lastRing.current) {
      amplitude.current = 0.28;
      phase.current = 0;
      lastRing.current = bellCount;
    }
    amplitude.current = MathUtils.damp(amplitude.current, 0, 1.4, delta);
    phase.current += delta * 10;
    if (bell.current)
      bell.current.rotation.z = reducedMotion ? 0 : Math.sin(phase.current) * amplitude.current;
  });
  return (
    <Interactive id="bell" position={[3.5, 0, 7.65]}>
      <Box size={[1.6, 0.13, 1.3]} position={[0, 0.06, 0]} color="#888c7d" />
      {[-0.58, 0.58].map((x) => (
        <Box key={x} position={[x, 1.35, 0]} size={[0.15, 2.6, 0.18]} />
      ))}
      <Box size={[1.6, 0.18, 0.28]} position={[0, 2.6, 0]} color={palette.cedar} />
      <group ref={bell} position={[0, 2.5, 0]}>
        <Beam from={[0, 0, 0]} to={[0, -0.36, 0]} radius={0.017} />
        <mesh position={[0, -0.72, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.42, 0.62, 24, 1, true]} />
          <meshStandardMaterial color="#9c8950" metalness={0.75} roughness={0.38} side={2} />
        </mesh>
        <mesh position={[0, -0.42, 0]} scale={[1, 0.4, 1]}>
          <sphereGeometry args={[0.22, 16, 8]} />
          <meshStandardMaterial color="#9c8950" metalness={0.75} roughness={0.38} />
        </mesh>
        <mesh position={[0, -1.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.41, 0.035, 6, 24]} />
          <meshStandardMaterial color="#75663c" metalness={0.6} />
        </mesh>
        <Beam from={[0, -0.65, 0]} to={[0, -1.55, 0]} radius={0.028} color="#d9c79a" />
        <mesh position={[0, -1.6, 0]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshStandardMaterial color="#573f2d" />
        </mesh>
      </group>
    </Interactive>
  );
}
export function ToriiGate() {
  return (
    <group position={[0, 0, 16]}>
      {[-2.15, 2.15].map((x) => (
        <group key={x}>
          <mesh position={[x, 2.1, 0]} rotation={[0, 0, x * 0.014]} castShadow>
            <cylinderGeometry args={[0.16, 0.23, 4.2, 12]} />
            <meshStandardMaterial color="#a34f36" />
          </mesh>
          <Box size={[0.54, 0.35, 0.54]} position={[x, 0.18, 0]} color="#444b43" />
        </group>
      ))}
      <Box position={[0, 3.42, 0]} size={[5.25, 0.24, 0.25]} color="#b76141" />
      <Box position={[0, 4.2, 0]} size={[5.95, 0.28, 0.48]} color="#ab5437" />
      <Box position={[0, 4.39, 0]} size={[6.2, 0.14, 0.58]} color="#373c35" />
      {[-1, 1].map((s) => (
        <Box
          key={s}
          position={[s * 3.22, 4.5, 0]}
          rotation={[0, 0, s * 0.25]}
          size={[0.6, 0.14, 0.58]}
          color="#373c35"
        />
      ))}
      <Box position={[0, 3.83, 0.02]} size={[0.55, 0.85, 0.22]} color="#58462e" />
      <PaperLantern position={[-1.4, 2.6, 0]} scale={0.8} />
      <PaperLantern position={[1.4, 2.6, 0]} scale={0.8} />
    </group>
  );
}
function MeadowEdges() {
  const shrubs = useMemo<Instance[]>(() => {
    const hues = ['#526c56', '#496b60', '#64785b', '#596649', '#3e665d'];
    const groups: Instance[] = [];
    for (let i = 0; i < 67; i++) {
      const a = random(i + 5190) * Math.PI * 2;
      const reach = 7 + Math.sqrt(random(i + 711)) * 27;
      const x = Math.cos(a) * reach, z = Math.sin(a) * reach;
      for (let j = 0; j < 5; j++) {
        const x1 = x + Math.cos(j * 2.4) * (0.16 + random(i+77*j) * 0.55);
        const z1 = z + Math.sin(j * 2.4) * (0.16 + random(i+93*j) * 0.55);
        if (!isGrassArea(x1, z1)) continue;
        const r = 0.17 + random(i + 321*j) * 0.35;
        groups.push({ position: [x1, r * 0.32, z1], scale: [r, r*0.66, r*0.83],
          rotation: [0.08, i + j * 2.4, 0.13], color: hues[(i+j)%hues.length] });
      }
    }
    return groups;
  }, []);
  return <Foliage data={shrubs} leaf shadows={false} />;
}
export function GroundDetails() {
  return (
    <group>
      <Grass />
      <MeadowEdges />
      {Array.from({ length: 13 }, (_, i) => (
        <RoundedBox args={[2.35 + random(i) * 0.25, 0.1, 0.83]} radius={0.04} smoothness={1}
          key={i}
          position={[Math.sin(i * 0.72) * 0.15, 0.065, 7.8 + i * 1.02]}
          rotation={[0, Math.sin(i) * 0.06, 0]}
          receiveShadow
        >
          <meshStandardMaterial color={i % 3 ? '#b5b298' : '#959f94'} map={surfaceTexture('stone')} bumpMap={surfaceTexture('stone')} bumpScale={0.026} roughness={1} />
        </RoundedBox>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Box
          key={i}
          position={[-2.7 - i * 0.85, 0.055, 8.8 - Math.sin(i * 0.25) * 1.3]}
          rotation={[0, -i * 0.1, 0]}
          size={[0.65, 0.09, 0.82]}
          finish="stone"
          color="#b0b09a"
        />
      ))}
      {[-1, 1].flatMap((s) =>
        [9.2, 13.6, 19].map((z) => <StoneLantern key={s + ':' + z} position={[s * 3.1, 0, z]} />)
      )}
      {Array.from({ length: 15 }, (_, i) => (
        <mesh
          key={i}
          position={[-20 + random(i) * 40, 0.2, -10 - random(i + 22) * 7]}
          scale={[0.7 + random(i) * 0.8, 0.5, 0.8]}
          castShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#808872" map={surfaceTexture('stone')} bumpMap={surfaceTexture('stone')} bumpScale={0.018} roughness={1} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 14.5, 0, -15]}>
          <Box position={[0, 0.68, 0]} size={[7, 0.09, 0.12]} color="#8e8058" />
          <Box position={[0, 1.25, 0]} size={[7, 0.09, 0.12]} color="#8e8058" />
          {[-3, -1.5, 0, 1.5, 3].map((x) => (
            <Box key={x} position={[x, 0.8, 0]} size={[0.12, 1.6, 0.12]} color="#80764e" />
          ))}
        </group>
      ))}
    </group>
  );
}
