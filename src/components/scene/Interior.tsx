import { Box, Beam, Interactive, PaperLantern } from './Primitives';
import { palette, surfaceTexture } from './surfaces';
import { TatamiFloor } from './interior/TatamiFloor';

export function Interior() {
  return (
    <group>
      <TatamiFloor position={[0, 0.54, -0.25]} />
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
              <meshStandardMaterial color="#435b61" roughness={1} />
            </mesh>
            <mesh position={[0, 0.14, 0]} scale={[1, 0.28, 1]} castShadow>
              <sphereGeometry args={[0.43, 16, 8]} />
              <meshStandardMaterial color="#35444a" roughness={1} />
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
