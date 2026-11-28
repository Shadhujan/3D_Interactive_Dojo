import { useExperience } from '../experience/useExperience';
import { WORLD_RADIUS } from '../experience/config';
export function Lighting() {
  const { night, quality } = useExperience();
  return (
    <>
      <hemisphereLight args={[night ? '#a6badd' : '#deebef', night ? '#625368' : '#6e654c', night ? 1.22 : 1.53]} />
      <directionalLight
        key={quality}
        position={night ? [-45, 55, -50] : [-37.5, 55, 30]}
        color={night ? '#abc7ff' : '#ffe4c4'}
        intensity={night ? 0.72 : 2.32}
        castShadow
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
        shadow-camera-left={-WORLD_RADIUS - 4}
        shadow-camera-right={WORLD_RADIUS + 4}
        shadow-camera-top={WORLD_RADIUS + 4}
        shadow-camera-bottom={-WORLD_RADIUS - 4}
        shadow-camera-far={170}
        shadow-radius={3.1}
        shadow-intensity={0.84}
        shadow-normalBias={0.028}
        shadow-bias={-0.00015}
      />
      <pointLight
        position={[0, 3.25, 1]}
        intensity={night ? 22 : 12}
        color="#ffd6a1"
        distance={13}
        decay={2}
      />
      <pointLight
        position={[0, 2.4, -3.5]}
        intensity={night ? 14 : 8}
        color="#ffc27c"
        distance={8}
        decay={2}
      />
      <pointLight
        position={[0, 3.2, 16]}
        intensity={night ? 14 : 0}
        color="#ffc683"
        distance={8}
        decay={2}
      />
    </>
  );
}
