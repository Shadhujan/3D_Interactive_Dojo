import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh, Vector3 } from 'three';
import { teaPose, TEA_DURATION } from '../../experience/rituals';
import { RETREAT, TRAIL, BRIDGE } from '../../experience/config';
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
      {trailStones.filter(stone => !(Math.abs(stone.x - BRIDGE.x) < BRIDGE.halfWidth && Math.abs(stone.z - BRIDGE.z) < BRIDGE.halfLength + 0.1)).map((stone, i) => (
        <mesh key={i} position={[stone.x, 0.035, stone.z]} rotation={[0, stone.angle + (random(i) - 0.5) * 0.12, 0]} receiveShadow>
          <boxGeometry args={[0.84 + random(i + 10) * 0.15, 0.07, 0.62]} />
          <meshStandardMaterial color={i % 3 ? '#aeb29c' : '#909b85'} roughness={1} />
        </mesh>
      ))}
      <StoneLantern position={[-12.4, 0, 8.2]} />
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
        </Interactive>
        <Interactive id="tea">
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.23, 0.6, 12]} />
            <meshStandardMaterial color={palette.wood} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.63, 0.6, 0.09, 32]} />
            <meshStandardMaterial color={palette.cedar} roughness={0.85} />
          </mesh>
          <TeaService />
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

function TeaService() {
  const { teaCount, reducedMotion } = useExperience();
  const pot = useRef<Group>(null), stream = useRef<Mesh>(null), tea = useRef<Mesh>(null), steam = useRef<Group>(null);
  const event = useRef({ count: 0, at: -100 });
  const tip = useMemo(() => new Vector3(), []), cup = useMemo(() => new Vector3(0.3, 0.7, 0.2), []);
  useFrame(({ clock }) => {
    if (!pot.current || !stream.current || !tea.current) return;
    if (event.current.count !== teaCount) event.current = { count: teaCount, at: clock.elapsedTime };
    const age = reducedMotion ? TEA_DURATION : clock.elapsedTime - event.current.at;
    const pose = teaPose(age);
    pot.current.position.set(-0.03 * pose.lift, 0.76 + 0.38 * pose.lift, 0.2 * pose.lift);
    pot.current.rotation.z = -0.75 * pose.tilt;
    tip.set(0.28, 0.09, 0).applyEuler(pot.current.rotation).add(pot.current.position);
    stream.current.visible = pose.pouring && teaCount > 0 && !reducedMotion;
    stream.current.position.copy(tip).add(cup).multiplyScalar(0.5);
    stream.current.scale.set(1, tip.distanceTo(cup), 1);
    stream.current.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), tip.sub(cup).normalize());
    tea.current.position.y = 0.025 + (teaCount > 0 ? pose.fill : 0) * 0.046;
    if (steam.current) {
      steam.current.visible = teaCount > 0;
      steam.current.children.forEach((child, i) => {
        const t = reducedMotion ? i / 5 : (clock.elapsedTime * 0.23 + i / 5) % 1;
        child.position.set(0.3 + Math.sin(t * 5 + i) * 0.045, 0.75 + t * 0.55, 0.2);
        child.scale.setScalar(0.5 + t);
      });
    }
  });
  return <group>
    <group ref={pot} position={[0, 0.76, 0]}>
      <mesh scale={[1, 0.8, 1]} castShadow><sphereGeometry args={[0.16, 16, 12]} /><meshStandardMaterial color="#4f7167" roughness={0.35} /></mesh>
      <mesh position={[0, 0.13, 0]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color="#476256" /></mesh>
      <Beam from={[0.11, 0.01, 0]} to={[0.28, 0.09, 0]} radius={0.035} color="#4f7167" />
      <mesh position={[-0.15, 0.02, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.115, 0.018, 8, 20]} /><meshStandardMaterial color="#4f7167" /></mesh>
    </group>
    <mesh ref={stream} visible={false}><cylinderGeometry args={[0.009, 0.012, 1, 6]} /><meshBasicMaterial color="#c8ae72" transparent opacity={0.65} depthWrite={false} /></mesh>
    {[-1, 1].map(side => <group key={side} position={[side * 0.3, 0.63, 0.2]}>
      <mesh position={[0, 0.045, 0]}><cylinderGeometry args={[0.065, 0.045, 0.09, 16, 1, true]} /><meshStandardMaterial color="#e5d6b4" roughness={0.5} side={2} /></mesh>
      <mesh ref={side === 1 ? tea : undefined} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.052, 16]} /><meshStandardMaterial color="#645238" roughness={0.2} /></mesh>
    </group>)}
    <group ref={steam} visible={false}>{Array.from({ length: 5 }, (_, i) => <mesh key={i}>
      <sphereGeometry args={[0.03, 8, 6]} /><meshBasicMaterial color="#f5ead7" transparent opacity={0.13} depthWrite={false} />
    </mesh>)}</group>
  </group>;
}
