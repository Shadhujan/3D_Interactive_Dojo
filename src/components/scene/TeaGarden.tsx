import { RETREAT, TRAIL } from '../../experience/config';
import { Box, Beam, Interactive, PaperLantern } from './Primitives';
import { StoneLantern } from './Garden';
import { palette, random } from './surfaces';
import { useExperience } from '../../experience/useExperience';

const trailStones = TRAIL.slice(1).flatMap(([bx, bz], i) => {
  const [ax, az] = TRAIL[i];
  const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
  return Array.from({ length: steps }, (_, j) => ({
    x: ax + (bx - ax) * j / steps,
    z: az + (bz - az) * j / steps,
    angle: Math.atan2(bx - ax, bz - az),
  }));
});

function Bench() {
  return (
    <group>
      {[-1.45, 1.45].flatMap(x => [-0.2, 0.2].map(z => (
        <Box key={`${x}:${z}`} position={[x, 0.25, z]} size={[0.1, 0.5, 0.1]} />
      )))}
      {[-0.18, 0, 0.18].map(z => (
        <Box key={z} position={[0, 0.53, z]} size={[3.6, 0.075, 0.16]} color={palette.cedar} />
      ))}
      {[-1.5, 1.5].map(x => <Box key={x} position={[x, 0.72, 0.3]} size={[0.08, 0.65, 0.09]} />)}
      {[0.83, 1].map(y => <Box key={y} position={[0, y, 0.3]} size={[3.6, 0.12, 0.06]} color={palette.cedar} />)}
    </group>
  );
}

export function TeaGarden() {
  const { night } = useExperience();
  return (
    <group>
      {trailStones.map((stone, i) => (
        <mesh key={i} position={[stone.x, 0.035, stone.z]} rotation={[0, stone.angle + (random(i) - 0.5) * 0.12, 0]} receiveShadow>
          <boxGeometry args={[0.84 + random(i + 10) * 0.15, 0.07, 0.62]} />
          <meshStandardMaterial color={i % 3 ? '#aeb29c' : '#909b85'} roughness={1} />
        </mesh>
      ))}
      <StoneLantern position={[-13.8, 0, 9.8]} />
      <StoneLantern position={[-17.3, 0, 13.4]} />
      <StoneLantern position={[-20.5, 0, 20.8]} />
      <group position={[RETREAT.x, 0, RETREAT.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} receiveShadow>
          <ringGeometry args={[3.8, RETREAT.radius, 64]} />
          <meshStandardMaterial color="#8a9483" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]} receiveShadow>
          <circleGeometry args={[3.8, 64]} />
          <meshStandardMaterial color="#b3b49a" roughness={1} />
        </mesh>
        <Interactive id="bench">
          <group position={[0, 0, 2.8]}><Bench /></group>
          <group position={[-2.8, 0, 0]} rotation={[0, -Math.PI / 2, 0]}><Bench /></group>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.23, 0.6, 12]} />
            <meshStandardMaterial color={palette.wood} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.63, 0.6, 0.09, 32]} />
            <meshStandardMaterial color={palette.cedar} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.76, 0]} scale={[1, 0.8, 1]} castShadow>
            <sphereGeometry args={[0.16, 16, 12]} />
            <meshStandardMaterial color="#4f7167" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.895, 0]} castShadow>
            <sphereGeometry args={[0.035, 10, 8]} />
            <meshStandardMaterial color="#476256" roughness={0.4} />
          </mesh>
          <Beam from={[0.11, 0.77, 0]} to={[0.28, 0.85, 0]} radius={0.035} color="#4f7167" />
          <mesh position={[-0.15, 0.78, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.115, 0.018, 8, 20]} />
            <meshStandardMaterial color="#4f7167" roughness={0.4} />
          </mesh>
          {[-1, 1].map(side => (
            <group key={side} position={[side * 0.3, 0.63, 0.2]}>
              <mesh position={[0, 0.045, 0]}>
                <cylinderGeometry args={[0.065, 0.045, 0.09, 16, 1, true]} />
                <meshStandardMaterial color="#e5d6b4" roughness={0.5} side={2} />
              </mesh>
              <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.059, 16]} />
                <meshStandardMaterial color="#645238" roughness={0.2} />
              </mesh>
            </group>
          ))}
        </Interactive>
        {[-3.2, 3.2].map(x => (
          <Box key={x} position={[x, 1.25, -2.8]} size={[0.16, 2.5, 0.16]} />
        ))}
        <Box position={[0, 2.5, -2.8]} size={[7, 0.2, 0.26]} color={palette.cedar} />
        <PaperLantern position={[-2.5, 1.8, -2.8]} />
        <PaperLantern position={[2.5, 1.8, -2.8]} />
        <pointLight position={[0, 2.1, -1.5]} intensity={night ? 12 : 0} distance={9} color="#ffc78c" />
      </group>
    </group>
  );
}
