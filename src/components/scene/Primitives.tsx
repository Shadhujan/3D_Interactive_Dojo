import { useMemo, type ReactNode } from 'react';
import { Vector3, Quaternion } from 'three';
import type { ThreeElements } from '@react-three/fiber';
import { useExperience } from '../../experience/useExperience';
import type { ObjectId, Vec3 } from '../../experience/config';
import { palette } from './surfaces';
export function Box({
  size,
  color = palette.wood,
  ...props
}: ThreeElements['mesh'] & { size: Vec3; color?: string }) {
  return (
    <mesh castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.86} />
    </mesh>
  );
}
export function Beam({
  from,
  to,
  radius = 0.07,
  color = palette.wood,
}: {
  from: Vec3;
  to: Vec3;
  radius?: number;
  color?: string;
}) {
  const { midpoint, quaternion, length } = useMemo(() => {
    const a = new Vector3(...from),
      b = new Vector3(...to),
      d = b.clone().sub(a);
    return {
      midpoint: a.add(b).multiplyScalar(0.5),
      length: d.length(),
      quaternion: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()),
    };
  }, [from, to]);
  return (
    <mesh position={midpoint} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius * 0.82, radius, length, 7]} />
      <meshStandardMaterial color={color} roughness={0.92} />
    </mesh>
  );
}
export function Interactive({
  id,
  children,
  ...props
}: Omit<ThreeElements['group'], 'id'> & { id: ObjectId; children: ReactNode }) {
  const { interact, setHovered, mode } = useExperience();
  return (
    <group
      {...props}
      userData={{ interactiveId: id }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (mode === 'orbit') setHovered(id);
      }}
      onPointerOut={() => {
        if (mode === 'orbit') setHovered(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (mode === 'orbit' && e.delta < 5) interact(id, e.point);
      }}
    >
      {children}
    </group>
  );
}
export function PaperLantern({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  const { night } = useExperience();
  return (
    <group position={position} scale={scale}>
      <Beam from={[0, 0.3, 0]} to={[0, 0.9, 0]} radius={0.013} />
      <mesh>
        <sphereGeometry args={[0.29, 16, 12]} />
        <meshStandardMaterial
          color="#f9d09c"
          emissive="#fa923c"
          emissiveIntensity={night ? 1.1 : 0.3}
          roughness={0.9}
        />
      </mesh>
      {[-0.2, -0.1, 0, 0.1, 0.2].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.sqrt(0.29 ** 2 - y ** 2), 0.007, 4, 20]} />
          <meshStandardMaterial color="#9f6840" />
        </mesh>
      ))}
      <Box position={[0, -0.3, 0]} size={[0.12, 0.05, 0.12]} color={palette.trim} />
    </group>
  );
}
