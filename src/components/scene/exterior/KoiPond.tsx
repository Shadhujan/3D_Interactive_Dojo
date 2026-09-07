import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MathUtils, Mesh, MeshStandardMaterial } from 'three';
import { useExperience } from '../../../experience/useExperience';
import { Interactive } from '../Primitives';
import { random } from '../surfaces';
import { POND } from '../../../experience/config';
import type { Vec3 } from '../../../experience/config';

function Fish({ index }: { index: number }) {
  const ref = useRef<Group>(null),
    tail = useRef<Group>(null);
  const { feedCount, reducedMotion } = useExperience();
  const feedingUntil = useRef(0),
    lastFeed = useRef(0),
    phase = useRef(index * 1.23);
  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    const time = clock.elapsedTime;
    if (lastFeed.current !== feedCount) {
      lastFeed.current = feedCount;
      feedingUntil.current = time + 7;
    }
    if (!reducedMotion) phase.current += delta * (0.35 + index * 0.025);
    const feeding = time < feedingUntil.current;
    const radius = feeding ? 0.4 + index * 0.13 : 1.6 + index * 0.21;
    const x = Math.sin(phase.current) * radius + (feeding ? 1.5 : 0);
    const z = Math.cos(phase.current) * radius * 0.68;
    const dx = x - ref.current.position.x,
      dz = z - ref.current.position.z;
    if (dx * dx + dz * dz > 0.00001) ref.current.rotation.y = Math.atan2(dx, dz);
    ref.current.position.x = MathUtils.damp(ref.current.position.x, x, 2, delta);
    ref.current.position.z = MathUtils.damp(ref.current.position.z, z, 2, delta);
    if (tail.current && !reducedMotion) tail.current.rotation.y = Math.sin(time * 8 + index) * 0.38;
  });
  return (
    <group
      ref={ref}
      position={[Math.sin(index) * 2, 0.095, Math.cos(index)]}
      scale={0.8 + index * 0.045}
    >
      <mesh scale={[0.14, 0.09, 0.42]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={index % 2 ? '#eee4cd' : '#d67845'} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.072, 0.12]} scale={[0.1, 0.025, 0.15]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color={index % 2 ? '#ba5533' : '#f6dfb6'} />
      </mesh>
      <group ref={tail} position={[0, 0, -0.36]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.18, 0.28, 0.025]}>
          <coneGeometry args={[1, 1, 3]} />
          <meshStandardMaterial color="#ce8b62" />
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.13, 0, 0.06]}
          rotation={[0, 0, side * 0.25]}
          scale={[0.14, 0.015, 0.15]}
        >
          <sphereGeometry args={[1, 6, 4]} />
          <meshStandardMaterial color="#d2ac78" />
        </mesh>
      ))}
    </group>
  );
}
function Ripple({ index }: { index: number }) {
  const ref = useRef<Mesh>(null);
  const { reducedMotion } = useExperience();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = reducedMotion ? 0.5 : (clock.elapsedTime * 0.18 + index / 5) % 1;
    ref.current.scale.setScalar(0.3 + t * 2.8);
    (ref.current.material as MeshStandardMaterial).opacity = (1 - t) * 0.2;
  });
  return (
    <mesh ref={ref} position={[0.5, 0.17 + index * 0.0002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.97, 1, 48]} />
      <meshStandardMaterial color="#c7e3ce" transparent opacity={0.2} depthWrite={false} />
    </mesh>
  );
}
export function KoiPond({ position = [POND.x, 0, POND.z] }: { position?: Vec3 }) {
  return (
    <Interactive id="koi" position={position}>
      <mesh position={[0, -0.07, 0]} scale={[1.28, 1, 1]} receiveShadow>
        <cylinderGeometry args={[3.25, 3.5, 0.2, 48]} />
        <meshStandardMaterial color="#313f38" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} scale={[1.28, 1, 1]}>
        <circleGeometry args={[3.18, 48]} />
        <meshStandardMaterial color="#407f78" roughness={0.3} metalness={0.2} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <Fish key={i} index={i} />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.16, 0]} scale={[1.28, 1, 1]}>
        <circleGeometry args={[3.18, 48]} />
        <meshStandardMaterial
          color="#74b3a4"
          transparent
          opacity={0.18}
          roughness={0.15}
          metalness={0.35}
          depthWrite={false}
        />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <Ripple key={i} index={i} />
      ))}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2,
          s = 0.35 + random(i) * 0.24;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 4.12, 0.13, Math.sin(a) * 3.24]}
            scale={[s * 1.4, s * 0.7, s]}
            rotation={[random(i), i, 0]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 3 ? '#858b7c' : '#616d59'} flatShading roughness={1} />
          </mesh>
        );
      })}
      {[-1, 1].map((side, i) => (
        <group key={side} position={[-1.6, 0.19, side * 1.5]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.35 + i * 0.12, 16, 0.2, Math.PI * 1.85]} />
            <meshStandardMaterial color="#658950" side={2} />
          </mesh>
          {i === 0 && (
            <mesh position={[0, 0.08, 0]} scale={[1, 0.6, 1]}>
              <icosahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color="#efb5bb" />
            </mesh>
          )}
        </group>
      ))}
    </Interactive>
  );
}
