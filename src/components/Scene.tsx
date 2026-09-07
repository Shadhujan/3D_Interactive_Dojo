import { Sparkles } from '@react-three/drei';
import { Exterior } from './scene/Exterior';
import { Interior } from './scene/Interior';
import { NightSky } from './scene/NightSky';
import { useExperience } from '../experience/useExperience';
export function Scene() {
  const { night, reducedMotion } = useExperience();
  return (
    <group>
      <NightSky />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[24.8, 96]} />
        <meshStandardMaterial color="#6d7959" roughness={1} />
      </mesh>
      <mesh position={[0, -0.6, 0]} receiveShadow>
        <cylinderGeometry args={[24.8, 24.1, 1.05, 96]} />
        <meshStandardMaterial color="#536049" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.14, 0]} receiveShadow>
        <planeGeometry args={[800, 800]} />
        <meshStandardMaterial color={night ? '#142927' : '#a7b09a'} roughness={1} />
      </mesh>
      <Exterior />
      <Interior />
      {night && (
        <Sparkles
          count={45}
          scale={[35, 5, 30]}
          position={[0, 2, 2]}
          color="#eff8af"
          size={3}
          speed={reducedMotion ? 0 : 0.25}
          opacity={0.7}
        />
      )}
    </group>
  );
}
