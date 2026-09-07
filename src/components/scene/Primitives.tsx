import { useMemo, type ReactNode } from 'react';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector3, Quaternion } from 'three';
import type { ThreeElements } from '@react-three/fiber';
import { useExperience } from '../../experience/ExperienceContext';
import type { ObjectId, Vec3 } from '../../experience/config';
export const palette = {
  wood: '#513225',
  trim: '#302a25',
  cedar: '#99704a',
  paper: '#eee0b9',
  roof: '#344747',
  moss: '#53674c',
  stone: '#8c9288',
};
export const random = (seed: number) => {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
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
        if (mode === 'orbit' && e.delta < 5) interact(id);
      }}
    >
      {children}
    </group>
  );
}
const textureCache = new Map<string, CanvasTexture>();
export function surfaceTexture(kind: 'wood' | 'tatami' | 'scroll'): CanvasTexture {
  const cached = textureCache.get(kind);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = kind === 'scroll' ? 512 : 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = kind === 'wood' ? '#bc946d' : kind === 'tatami' ? '#b7b181' : '#e8dbbb';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (kind === 'scroll') {
    ctx.fillStyle = '#333a32';
    ctx.textAlign = 'center';
    ctx.font = '64px serif';
    ['初', '心'].forEach((character, i) => ctx.fillText(character, 128, 205 + i * 100));
    ctx.fillStyle = '#aa4b39';
    ctx.fillRect(176, 352, 24, 24);
    ctx.fillStyle = '#f0dbbe';
    ctx.font = '16px serif';
    ctx.fillText('道', 188, 370);
  } else {
    for (let i = 0; i < 180; i++) {
      ctx.strokeStyle = `rgba(42,39,22,${0.03 + random(i) * 0.13})`;
      ctx.lineWidth = kind === 'wood' ? 0.7 : 1;
      const y = i * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y + random(i + 2) * 5, 170, y - random(i + 3) * 5, 256, y);
      ctx.stroke();
    }
    if (kind === 'tatami')
      for (let x = 0; x < 256; x += 4) {
        ctx.fillStyle = 'rgba(236,226,159,.15)';
        ctx.fillRect(x, 0, 1, 256);
      }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  textureCache.set(kind, texture);
  return texture;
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
