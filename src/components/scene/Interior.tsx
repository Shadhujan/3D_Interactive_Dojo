import { Box, Beam, Interactive, PaperLantern } from './Primitives';
import { palette, surfaceTexture } from './surfaces';
import { TatamiFloor } from './interior/TatamiFloor';

export function Interior() {
  return (
    <group>
      <TatamiFloor position={[0, 0.54, -0.25]} />
      {/* Shallow finish carpentry, placed against the existing structure. */}
      <Box position={[0, 0.63, -4.86]} size={[11.92, 0.18, 0.12]} color={palette.trim} castShadow={false} />
      <Box position={[0, 1.12, -4.88]} size={[11.9, 0.09, 0.11]} color={palette.cedar} castShadow={false} />
      {[-5.92, -4.2, -2.1, 2.1, 4.2, 5.92].map(x => (
        <Box key={x} position={[x, 2.2, -4.89]} size={[0.12, 3.13, 0.1]} color={palette.cedar} castShadow={false} />
      ))}
      {[-4.1, -2.05, 0, 2.05, 4.1].map(z => (
        <Box key={z} position={[0, 3.84, z]} size={[12.05, 0.17, 0.22]} color={palette.wood} castShadow={false} />
      ))}
      <Interactive id="scroll" position={[0, 2.35, -4.84]}>
        <Box size={[1.75, 2.65, 0.04]} color="#4d645b" />
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.4, 2.3]} />
          <meshStandardMaterial map={surfaceTexture('scroll')} roughness={1} />
        </mesh>
        {[-1.34, 1.34].map((y) => (
          <Beam key={y} from={[-0.95, y, 0]} to={[0.95, y, 0]} radius={0.045} />
        ))}
      </Interactive>
      <Box position={[0, 0.83, -4.1]} size={[3.5, 0.2, 0.85]} color={palette.cedar} />
      {[-1.4, 1.4].map((x) => (
        <Box key={x} position={[x, 0.65, -4.1]} size={[0.15, 0.4, 0.6]} />
      ))}
      {[-0.9, 0.9].map((x) => (
        <group key={x} position={[x, 0.97, -4.1]}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.09, 0.12, 16]} />
            <meshStandardMaterial color="#a99b64" metalness={0.65} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.04, 0.045, 0.25, 12]} />
            <meshStandardMaterial color="#eee0bf" />
          </mesh>
          <mesh position={[0, 0.32, 0]} scale={[0.65, 1.4, 0.65]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshBasicMaterial color="#ffc46b" />
          </mesh>
        </group>
      ))}
      <Interactive id="swords" position={[4.6, 1.4, -2]}>
        {[-0.9, 0.9].map((x) => (
          <Box key={x} position={[x, 0, 0]} size={[0.12, 1.6, 0.2]} />
        ))}
        {[-0.35, 0.35].map((y) => (
          <group key={y} position={[0, y, 0.24]}>
            <Box size={[2.3, 0.09, 0.1]} color="#ba8951" rotation={[0, 0, 0.04]} />
            <Box position={[-0.9, 0, 0]} size={[0.45, 0.12, 0.13]} color="#302f2a" />
            <mesh position={[-0.65, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.13, 0.13, 0.04, 12]} />
              <meshStandardMaterial color="#a28a52" metalness={0.4} />
            </mesh>
          </group>
        ))}
      </Interactive>
      {[-2.3, 2.3].flatMap((x) =>
        [-1.8, 1.2].map((z) => (
          <Interactive key={x + ':' + z} id="cushion" position={[x, 0.67, z]}>
            <mesh castShadow scale={[1, 0.16, 1]}>
              <sphereGeometry args={[0.72, 16, 8]} />
              <meshStandardMaterial color="#4b6068" map={surfaceTexture('paper')} bumpMap={surfaceTexture('paper')} bumpScale={0.011} roughness={1} />
            </mesh>
            <mesh position={[0, 0.14, 0]} scale={[1, 0.28, 1]} castShadow>
              <sphereGeometry args={[0.43, 16, 8]} />
              <meshStandardMaterial color="#3c515a" map={surfaceTexture('paper')} bumpMap={surfaceTexture('paper')} bumpScale={0.011} roughness={1} />
            </mesh>
          </Interactive>
        ))
      )}
      {[-3.5, 3.5].flatMap((x) =>
        [-2.4, 2.4].map((z) => <PaperLantern key={x + ':' + z} position={[x, 3.12, z]} />)
      )}
    </group>
  );
}
