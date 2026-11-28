import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MathUtils, Shape } from 'three';
import { useExperience } from '../../../experience/useExperience';
import { Box, Interactive, PaperLantern } from '../Primitives';
import { palette, surfaceTexture } from '../surfaces';
import { addRojiWallDapple } from '../rojiGround';
import type { Vec3 } from '../../../experience/config';

function Shoji({ roji = false }: { roji?: boolean }) {
  const { night } = useExperience();
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.94, 3.05, 0.085]} />
        <meshStandardMaterial color={palette.paper} map={surfaceTexture('paper')} roughness={1}
          key={roji && !night ? 'roji-day' : 'paper'} onBeforeCompile={roji && !night ? addRojiWallDapple : undefined}
          emissive="#e7a565" emissiveIntensity={night ? 0.26 : 0.035} />
      </mesh>
      {[-0.97, 0.97].map((x) => (
        <Box key={x} position={[x, 0, 0.055]} size={[0.07, 3.12, 0.09]} />
      ))}
      {[-1.52, -0.8, 0, 0.8, 1.52].map((y) => (
        <Box key={y} position={[0, y, 0.055]} size={[1.94, 0.045, 0.1]} />
      ))}
      {[-0.5, 0, 0.5].map((x) => (
        <Box key={x} position={[x, 0, 0.055]} size={[0.03, 3.05, 0.055]} color={palette.cedar} />
      ))}
    </group>
  );
}
function Gable({ z }: { z: number }) {
  const shape = useMemo(
    () => new Shape().moveTo(-6.25, 3.8).lineTo(0, 6.25).lineTo(6.25, 3.8).closePath(),
    []
  );
  return (
    <group>
      <mesh position={[0, 0, z]} castShadow receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color="#b4a88b" roughness={1} side={2} />
      </mesh>
      <Box position={[0, 4.98, z + Math.sign(z) * 0.02]} size={[0.15, 2.4, 0.17]} />
      <Box position={[0, 4.3, z + Math.sign(z) * 0.02]} size={[9.5, 0.14, 0.17]} />
    </group>
  );
}
export function DojoBuilding({ position = [0, 0, 0] }: { position?: Vec3 }) {
  const { doorsOpen, reducedMotion } = useExperience();
  const left = useRef<Group>(null),
    right = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!left.current || !right.current) return;
    const target = doorsOpen ? 2.92 : 0.99;
    left.current.position.x = reducedMotion
      ? -target
      : MathUtils.damp(left.current.position.x, -target, 7, delta);
    right.current.position.x = -left.current.position.x;
  });
  return (
    <group position={position} userData={{ cameraObstacle: true }}>
      <Box position={[0, 0.12, 0]} size={[13.4, 0.24, 11.3]} color="#6b7168" />
      <Box position={[0, 0.36, 0]} size={[13.1, 0.27, 11.1]} color={palette.trim} />
      {Array.from({ length: 32 }, (_, i) => (
        <mesh key={i} position={[-6.33 + i * 0.41, 0.49, 0]} receiveShadow>
          <boxGeometry args={[0.39, 0.055, 11]} />
          <meshStandardMaterial map={surfaceTexture('wood')} color="#926c47" roughness={0.9} />
        </mesh>
      ))}
      <Box position={[0, 0.15, 6.85]} size={[4.6, 0.28, 1.3]} color="#919487" finish="stone" />
      <Box position={[0, 0.35, 6.12]} size={[4.6, 0.26, 0.65]} color="#acaa99" finish="stone" />
      {/* Separate walls leave a real entrance and a hollow room. */}
      <Box position={[0, 2.08, -5]} size={[12, 3.14, 0.18]} color="#b4a88b" />
      {[-6, 6].map((x) => (
        <group key={x} position={[x, 2.07, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Box size={[10, 3.1, 0.14]} color="#c7b997" />
          {[-3.95, -1.98, 0, 1.98, 3.95].map((n) => (
            <group key={n} position={[n, 0, x < 0 ? -0.1 : 0.1]}>
              <Shoji roji={x < 0} />
            </group>
          ))}
        </group>
      ))}
      {[-5.94, -4, -2, 2, 4, 5.94].map((x) => (
        <Box key={x} position={[x, 2.15, 5.02]} size={[0.17, 3.35, 0.2]} />
      ))}
      {[-5, -3, 3, 5].map((x) => (
        <group key={x} position={[x, 2.06, 5]}>
          <Shoji />
        </group>
      ))}
      <Interactive id="doors">
        <group ref={left} position={[-2.92, 2.06, 5.17]}>
          <Shoji />
          <Box position={[0.72, -0.1, 0.13]} size={[0.055, 0.3, 0.06]} color={palette.trim} />
        </group>
        <group ref={right} position={[2.92, 2.06, 5.17]}>
          <Shoji />
          <Box position={[-0.72, -0.1, 0.13]} size={[0.055, 0.3, 0.06]} color={palette.trim} />
        </group>
      </Interactive>
      {[-6, 6].flatMap((x) =>
        [-5, 0, 5].map((z) => (
          <Box key={x + ':' + z} position={[x, 2.14, z]} size={[0.24, 3.35, 0.24]} />
        ))
      )}
      {[-5.12, 5.12].map((z) => (
        <Box key={z} position={[0, 3.7, z]} size={[13, 0.32, 0.35]} />
      ))}
      {[-6.15, 6.15].map((x) => (
        <Box key={x} position={[x, 3.7, 0]} size={[0.35, 0.32, 11]} />
      ))}
      <Gable z={5} />
      <Gable z={-5} />
      {/* Gabled roof: raised eaves, ridge caps and narrow standing seams. */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box
            position={[side * 3.32, 5.18, 0]}
            rotation={[0, 0, -side * 0.32]}
            size={[7.1, 0.23, 12.5]}
            color={palette.roof}
          />
          <Box
            position={[side * 6.9, 4.23, 0]}
            rotation={[0, 0, side * 0.12]}
            size={[1, 0.22, 12.7]}
            color="#405251"
          />
          {Array.from({ length: 33 }, (_, i) => (
            <Box
              key={i}
              position={[side * 3.32, 5.31, -6.15 + i * 0.385]}
              rotation={[0, 0, -side * 0.32]}
              size={[7.12, 0.045, 0.045]}
              color="#60706a"
            />
          ))}
          {[-6.32, 6.32].map((z) => (
            <Box
              key={z}
              position={[side * 3.3, 5.1, z]}
              rotation={[0, 0, -side * 0.32]}
              size={[7.1, 0.22, 0.16]}
              color={palette.trim}
            />
          ))}
        </group>
      ))}
      <Box position={[0, 6.38, 0]} size={[0.28, 0.3, 12.9]} color="#53645e" />
      {[-6.5, 6.5].map((z) => (
        <Box
          key={z}
          position={[0, 6.55, z]}
          rotation={[0.35, 0, 0]}
          size={[0.33, 0.55, 0.3]}
          color={palette.trim}
        />
      ))}
      {[-4.8, 4.8].map((x) => (
        <PaperLantern key={x} position={[x, 3.1, 5.65]} scale={1.2} />
      ))}
    </group>
  );
}
