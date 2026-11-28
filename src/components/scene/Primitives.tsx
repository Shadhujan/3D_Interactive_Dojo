import { useMemo, type ReactNode } from 'react';
import { AdditiveBlending, Vector3, Quaternion } from 'three';
import type { ThreeElements } from '@react-three/fiber';
import { useExperience } from '../../experience/useExperience';
import type { ObjectId, Vec3 } from '../../experience/config';
import { lanternHalo, palette, surfaceTexture } from './surfaces';
export function Box({
  size,
  color = palette.wood,
  finish,
  ...props
}: ThreeElements['mesh'] & { size: Vec3; color?: string; finish?: 'cedar' | 'stone' | 'paper' | 'tile' }) {
  const material = finish ?? (color === palette.wood || color === palette.cedar ? 'cedar' : color === palette.paper ? 'paper' : color === palette.roof ? 'tile' : null);
  const map = material ? surfaceTexture(material) : null;
  return (
    <mesh castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} map={map} bumpMap={map} bumpScale={material === 'stone' ? 0.022 : 0.008} roughness={0.93} />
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
export function PaperLantern({ position, scale = 1, hanger = 0.9 }: { position: Vec3; scale?: number; hanger?: number }) {
  const { night } = useExperience();
  return (
    <group position={position} scale={scale}>
      <Beam from={[0, 0.3, 0]} to={[0, hanger, 0]} radius={0.013} />
      <mesh>
        <sphereGeometry args={[0.29, 24, 16]} />
        <meshStandardMaterial
          color="#f1c28a"
          map={surfaceTexture('paper')}
          emissive="#fa923c"
          emissiveIntensity={night ? 1.35 : 0.18}
          roughness={0.9}
        />
      </mesh>
      {[-0.2, -0.1, 0, 0.1, 0.2].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.sqrt(0.29 ** 2 - y ** 2), 0.007, 4, 20]} />
          <meshStandardMaterial color="#b38758" roughness={1} />
        </mesh>
      ))}
      {night && <sprite scale={[1.34, 1.34, 1]} renderOrder={3}>
        <spriteMaterial map={lanternHalo()} color="#ffc790" transparent depthWrite={false} blending={AdditiveBlending} opacity={0.42} />
      </sprite>}
      <Box position={[0, -0.3, 0]} size={[0.12, 0.05, 0.12]} color={palette.trim} />
    </group>
  );
}
