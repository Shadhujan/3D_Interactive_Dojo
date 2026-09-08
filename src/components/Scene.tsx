import { Sparkles } from '@react-three/drei';
import { Exterior } from './scene/Exterior';
import { Interior } from './scene/Interior';
import { NightSky } from './scene/NightSky';
import { Terrain } from './scene/Terrain';
import { useExperience } from '../experience/useExperience';
export function Scene() {
  const { night, reducedMotion } = useExperience();
  return (
    <group>
      <NightSky />
      <Terrain />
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
