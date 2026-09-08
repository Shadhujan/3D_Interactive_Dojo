import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MathUtils } from 'three';
import { floorHeight } from '../experience/config';
import { useExperience } from '../experience/useExperience';

function Limb({ name, length, color }: { name?: string; length: number; color: string }) {
  return <mesh name={name} position={[0, -length / 2, 0]} castShadow>
    <capsuleGeometry args={[0.085, length - 0.17, 4, 8]} />
    <meshStandardMaterial color={color} roughness={0.95} />
  </mesh>;
}
export function VisitorAvatar() {
  const { mode, perspective, playerPosition, seat, meditating, reducedMotion, blockedUI } = useExperience();
  const root = useRef<Group>(null), hips = useRef<Group>(null);
  const blend = useRef(0), gait = useRef(0);
  useFrame((_, delta) => {
    if (!root.current || !hips.current) return;
    const player = playerPosition.current;
    root.current.visible = meditating || (mode === 'walk' && perspective === 'third');
    if (!root.current.visible) return;
    blend.current = reducedMotion ? Number(meditating) : MathUtils.damp(blend.current, Number(meditating), 5, delta);
    const sit = blend.current;
    const speed = blockedUI ? 0 : player.speed;
    if (!reducedMotion) gait.current += delta * speed * 3;
    const stride = reducedMotion ? 0 : Math.sin(gait.current) * Math.min(0.65, speed * 0.18) * (1 - sit);
    root.current.position.set(seat?.x ?? player.x, seat ? floorHeight(seat.x, seat.z) : player.y, seat?.z ?? player.z);
    const yaw = seat?.yaw ?? player.yaw;
    root.current.rotation.y += Math.atan2(Math.sin(yaw - root.current.rotation.y), Math.cos(yaw - root.current.rotation.y)) * (reducedMotion ? 1 : 1 - Math.exp(-delta * 12));
    hips.current.position.y = MathUtils.lerp(0.94, seat?.kind === 'cushion' ? 0.43 : 0.65, sit);
    hips.current.rotation.x = 0.08 * sit;
    for (const side of [-1, 1]) {
      const thigh = hips.current.getObjectByName(`thigh${side}`);
      const shin = hips.current.getObjectByName(`shin${side}`);
      const arm = hips.current.getObjectByName(`arm${side}`);
      const forearm = hips.current.getObjectByName(`forearm${side}`);
      if (thigh) {
        thigh.rotation.x = -Math.PI / 2 * sit + side * stride;
        thigh.rotation.z = seat?.kind === 'cushion' ? -side * 0.6 * sit : 0;
      }
      if (shin) {
        shin.rotation.x = (seat?.kind === 'cushion' ? 2.25 : Math.PI / 2) * sit + Math.max(0, -side * stride) * 0.4;
        shin.scale.y = seat?.kind === 'bench' ? 1 + sit * 0.35 : 1;
      }
      if (arm) arm.rotation.x = -0.5 * sit - side * stride * 0.65;
      if (forearm) forearm.rotation.x = -0.8 * sit;
    }
  });
  return <group ref={root} visible={false} userData={{ avatar: true }}>
    <group ref={hips} position={[0, 0.94, 0]}>
      <mesh position={[0, 0.22, 0]} castShadow><cylinderGeometry args={[0.22, 0.25, 0.5, 8]} /><meshStandardMaterial color="#3d565e" roughness={1} /></mesh>
      <mesh position={[0, 0.02, 0]} castShadow><cylinderGeometry args={[0.257, 0.26, 0.1, 8]} /><meshStandardMaterial color="#b3b098" /></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.065, 0.29, 0.203]} rotation={[0, 0, side * 0.4]}>
        <boxGeometry args={[0.045, 0.3, 0.022]} /><meshStandardMaterial color="#ded7bd" />
      </mesh>)}
      <mesh position={[0, 0.62, 0]} castShadow><sphereGeometry args={[0.165, 16, 12]} /><meshStandardMaterial color="#c6a485" /></mesh>
      <mesh position={[0, 0.675, -0.025]} scale={[1, 0.72, 1]} castShadow><sphereGeometry args={[0.172, 16, 10]} /><meshStandardMaterial color="#333a36" /></mesh>
      <mesh position={[0, 0.74, -0.14]} castShadow><sphereGeometry args={[0.075, 10, 8]} /><meshStandardMaterial color="#333a36" /></mesh>
      {[-1, 1].map(side => <group key={side}>
        <mesh position={[side * 0.055, 0.622, 0.15]}><sphereGeometry args={[0.013, 6, 4]} /><meshStandardMaterial color="#36352d" /></mesh>
        <group name={`arm${side}`} position={[side * 0.27, 0.39, 0]} rotation={[0, 0, side * 0.12]}>
          <Limb length={0.29} color="#3d565e" />
          <group name={`forearm${side}`} position={[0, -0.29, 0]}>
            <Limb length={0.26} color="#607778" />
            <mesh position={[0, -0.28, 0]} castShadow><sphereGeometry args={[0.068, 8, 6]} /><meshStandardMaterial color="#c6a485" /></mesh>
          </group>
        </group>
        <group name={`thigh${side}`} position={[side * 0.13, -0.03, 0]}>
          <Limb length={0.43} color="#77877a" />
          <group name={`shin${side}`} position={[0, -0.43, 0]}>
            <Limb length={0.39} color="#77877a" />
            <mesh position={[0, -0.4, 0.065]} castShadow><boxGeometry args={[0.17, 0.1, 0.3]} /><meshStandardMaterial color="#353f36" /></mesh>
          </group>
        </group>
      </group>)}
    </group>
  </group>;
}
