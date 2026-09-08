import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { updateAmbience } from '../experience/audio';
import { useExperience } from '../experience/useExperience';

export function AmbientSound() {
  const { mode, sound, playerPosition, themeVolume, fluteVolume, seat } = useExperience();
  const nextUpdate = useRef(0);
  useFrame(({ camera, controls, clock }) => {
    if (!sound || clock.elapsedTime < nextUpdate.current) return;
    nextUpdate.current = clock.elapsedTime + 0.05;
    // Listen at the viewed spot in overview mode; at the visitor's feet while walking.
    const orbit = controls as OrbitControlsImpl | null;
    const listener = seat ?? (mode === 'walk' ? playerPosition.current : orbit?.target ?? camera.position);
    updateAmbience(listener.x, listener.z, themeVolume, fluteVolume);
  });
  return null;
}
