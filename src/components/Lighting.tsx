import { useExperience } from '../experience/useExperience';
export function Lighting() {
  const { night, quality } = useExperience();
  return (
    <>
      <hemisphereLight args={[night ? '#8aaab5' : '#dae4d8', '#4a4831', night ? 0.85 : 1.8]} />
      <directionalLight
        key={quality}
        position={night ? [-18, 22, -20] : [-15, 22, 12]}
        color={night ? '#a7c1ee' : '#ffe0ab'}
        intensity={night ? 0.8 : 3.2}
        castShadow
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-camera-far={90}
        shadow-normalBias={0.045}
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
