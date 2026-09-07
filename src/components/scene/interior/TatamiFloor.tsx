import { Box } from '../Primitives';
import { surfaceTexture } from '../surfaces';
import type { Vec3 } from '../../../experience/config';
export function TatamiFloor({ position = [0, 0, 0] }: { position?: Vec3 }) {
  return (
    <group position={position}>
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 5 }, (_, col) => (
          <group key={row + ':' + col} position={[-4 + col * 2, 0, -3.6 + row * 1.8]}>
            <mesh receiveShadow>
              <boxGeometry args={[1.96, 0.045, 1.76]} />
              <meshStandardMaterial
                map={surfaceTexture('tatami')}
                color={(row + col) % 2 ? '#b1b289' : '#c4bc94'}
                roughness={1}
              />
            </mesh>
            {[-0.86, 0.86].map((z) => (
              <Box
                key={z}
                position={[0, 0.026, z]}
                size={[1.96, 0.013, 0.045]}
                color="#49594a"
                castShadow={false}
              />
            ))}
          </group>
        ))
      )}
    </group>
  );
}
