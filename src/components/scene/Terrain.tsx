import { useEffect, useMemo } from 'react';
import { GROUND_RADIUS, GROUND_Y, ISLAND_BOTTOM } from '../../experience/config';
import { useExperience } from '../../experience/useExperience';
import { createGroundGeometry } from './landscapeGeometry';
import { surfaceTexture } from './surfaces';
import { addRojiGround } from './rojiGround';

export function Terrain() {
  const { night } = useExperience();
  const ground = useMemo(() => createGroundGeometry(), []);
  useEffect(() => () => ground.dispose(), [ground]);
  return (
    <group>
      <mesh geometry={ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} receiveShadow>
        <meshStandardMaterial map={surfaceTexture('ground')} roughness={1} onBeforeCompile={addRojiGround} />
      </mesh>
      <mesh position={[0, (GROUND_Y + ISLAND_BOTTOM) / 2, 0]} receiveShadow>
        {/* Open-ended: a hidden cylinder cap must not fill the pond opening. */}
        <cylinderGeometry args={[GROUND_RADIUS, GROUND_RADIUS - 0.8, GROUND_Y - ISLAND_BOTTOM, 96, 1, true]} />
        <meshStandardMaterial color="#526145" roughness={1} />
      </mesh>
      {!night && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ISLAND_BOTTOM - 0.02, 0]} receiveShadow>
        <planeGeometry args={[800, 800]} />
        <meshStandardMaterial color="#aebcaf" roughness={0.98} />
      </mesh>}
    </group>
  );
}
