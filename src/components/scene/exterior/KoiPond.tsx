import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { useExperience } from '../../../experience/useExperience';
import { Interactive } from '../Primitives';
import { random, surfaceTexture } from '../surfaces';
import { koiTarget } from '../../../experience/rituals';
import { POND } from '../../../experience/config';
import { createPondBasinGeometry } from '../landscapeGeometry';

function Fish({ index }: { index: number }) {
  const ref = useRef<Group>(null),
    tail = useRef<Group>(null);
  const { feed, reducedMotion } = useExperience();
  const phase = useRef(index * 1.23);
  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    const time = clock.elapsedTime;
    if (!reducedMotion) phase.current += Math.min(delta, 0.05);
    const now = performance.now() / 1000;
    const activeFeed = feed && now - feed.at < 5.5 ? feed : null;
    const { x, z } = koiTarget(index, activeFeed ? (reducedMotion ? activeFeed.at : now) : phase.current, activeFeed);
    const dx = x - ref.current.position.x,
      dz = z - ref.current.position.z;
    if (dx * dx + dz * dz > 0.00001) {
      const yaw = Math.atan2(dx, dz);
      ref.current.rotation.y += Math.atan2(Math.sin(yaw - ref.current.rotation.y), Math.cos(yaw - ref.current.rotation.y)) * (reducedMotion ? 1 : 1 - Math.exp(-delta * 5));
    }
    ref.current.position.x = MathUtils.damp(ref.current.position.x, x, 2, delta);
    ref.current.position.z = MathUtils.damp(ref.current.position.z, z, 2, delta);
    ref.current.position.y = POND.fishY + (reducedMotion ? 0 : Math.sin(time * 0.6 + index) * 0.035);
    if (tail.current && !reducedMotion) tail.current.rotation.y = Math.sin(time * 8 + index) * 0.38;
  });
  return (
    <group
      ref={ref}
      position={[Math.sin(index) * 2, POND.fishY, Math.cos(index)]}
      scale={0.8 + index * 0.045}
    >
      <mesh scale={[0.14, 0.09, 0.42]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={index % 2 ? '#eee4cd' : '#d67845'} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.072, 0.12]} scale={[0.1, 0.025, 0.15]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color={index % 2 ? '#ba5533' : '#f6dfb6'} />
      </mesh>
      <group ref={tail} position={[0, 0, -0.36]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.18, 0.28, 0.025]}>
          <coneGeometry args={[1, 1, 3]} />
          <meshStandardMaterial color="#ce8b62" />
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.13, 0, 0.06]}
          rotation={[0, 0, side * 0.25]}
          scale={[0.14, 0.015, 0.15]}
        >
          <sphereGeometry args={[1, 6, 4]} />
          <meshStandardMaterial color="#d2ac78" />
        </mesh>
      ))}
    </group>
  );
}
function Ripple({ index }: { index: number }) {
  const ref = useRef<Mesh>(null);
  const { reducedMotion } = useExperience();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = reducedMotion ? 0.5 : (clock.elapsedTime * 0.18 + index / 5) % 1;
    const radius = 0.3 + t * 2.3;
    ref.current.scale.set(radius, radius * 0.74, 1);
    (ref.current.material as MeshBasicMaterial).opacity = (1 - t) * 0.12;
  });
  return (
    <mesh ref={ref} position={[0.5, POND.waterY + 0.015 + index * 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <ringGeometry args={[0.97, 1, 48]} />
      <meshBasicMaterial color="#c7e3ce" transparent opacity={0.12} depthWrite={false} />
    </mesh>
  );
}
function WaterSurface() {
  const { reducedMotion, night } = useExperience();
  const time = useRef({ value: 0 });
  const tint = useRef({ value: 0 });
  const addWaves = useCallback((shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) => {
    shader.uniforms.uPondTime = time.current;
    shader.uniforms.uPondNight = tint.current;
    shader.vertexShader = 'varying vec2 vPondCoord;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vPondCoord = position.xy * 4.0;
    `);
    shader.fragmentShader = 'uniform float uPondTime;\nuniform float uPondNight;\nvarying vec2 vPondCoord;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      float wx = cos(vPondCoord.x * 2.0 + uPondTime * 0.8) * 0.05;
      float wz = cos(vPondCoord.y * 2.7 - uPondTime * 0.55) * 0.04;
      normal = normalize(mat3(viewMatrix) * vec3(wx, 1.0, wz));
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grazing = pow(1.0 - max(dot(normal, normalize(vViewPosition)), 0.0), 3.2);
      vec3 skyTint = mix(vec3(0.43, 0.56, 0.57), vec3(0.085, 0.15, 0.25), uPondNight);
      outgoingLight = mix(outgoingLight, skyTint, grazing * 0.66);
      diffuseColor.a = mix(0.23, 0.61, grazing);
      #include <opaque_fragment>
    `);
  }, []);
  useFrame(({ clock }) => {
    time.current.value = reducedMotion ? 0 : clock.elapsedTime;
    tint.current.value = Number(night);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, POND.waterY, 0]} scale={[POND.rx * 0.975, POND.rz * 0.975, 1]} renderOrder={1}>
      <circleGeometry args={[1, 96]} />
      <meshPhysicalMaterial
        color={night ? '#4c7e87' : '#72a8a1'}
        transparent
        opacity={0.3}
        roughness={0.19}
        metalness={0}
        clearcoat={0.65}
        clearcoatRoughness={0.22}
        depthWrite={false}
        onBeforeCompile={addWaves}
      />
    </mesh>
  );
}

export function KoiPond() {
  const basin = useMemo(() => createPondBasinGeometry(), []);
  useEffect(() => () => basin.dispose(), [basin]);
  return (
    <Interactive id="koi" position={[POND.x, 0, POND.z]}>
      <mesh geometry={basin} receiveShadow>
        <meshStandardMaterial color="#6a8376" roughness={1} />
      </mesh>
      {Array.from({ length: 28 }, (_, i) => {
        const angle = random(i + 40) * Math.PI * 2, radius = Math.sqrt(random(i + 22)) * 0.61;
        return (
          <mesh key={i} position={[Math.cos(angle) * POND.rx * radius, POND.bedY + 0.035, Math.sin(angle) * POND.rz * radius]} scale={[0.09 + random(i) * 0.1, 0.05, 0.1]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={i % 2 ? '#8c947d' : '#596e64'} roughness={1} />
          </mesh>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => (
        <Fish key={i} index={i} />
      ))}
      <WaterSurface />
      <FishFood />
      {Array.from({ length: 5 }, (_, i) => (
        <Ripple key={i} index={i} />
      ))}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2,
          s = 0.35 + random(i) * 0.24;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 4.12, 0.13, Math.sin(a) * 3.24]}
            scale={[s * 1.4, s * 0.7, s]}
            rotation={[random(i), i, 0]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 3 ? '#858b7c' : '#616d59'} map={surfaceTexture('stone')} bumpMap={surfaceTexture('stone')} bumpScale={0.012} roughness={1} />
          </mesh>
        );
      })}
      {[-1, 1].map((side, i) => (
        <group key={side} position={[-1.6, POND.waterY + 0.028, side * 1.5]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.35 + i * 0.12, 16, 0.2, Math.PI * 1.85]} />
            <meshStandardMaterial color="#658950" side={2} />
          </mesh>
          {i === 0 && (
            <mesh position={[0, 0.08, 0]} scale={[1, 0.6, 1]}>
              <icosahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color="#efb5bb" />
            </mesh>
          )}
        </group>
      ))}
    </Interactive>
  );
}

function FishFood() {
  const { feed, reducedMotion } = useExperience();
  const root = useRef<Group>(null);
  useFrame(() => {
    if (!root.current) return;
    const age = feed ? performance.now() / 1000 - feed.at : Infinity;
    root.current.visible = age < 5.5;
    if (!feed || age >= 5.5) return;
    root.current.position.set(feed.x, POND.waterY + 0.04, feed.z);
    root.current.children.forEach((child, i) => {
      const spread = reducedMotion ? 1 : Math.min(1, age * 2.2);
      child.position.set(Math.sin(i * 2.4) * (0.2 + i * 0.025) * spread, reducedMotion ? 0 : Math.max(0, 1 - age * 3) * (0.5 + i * 0.01), Math.cos(i * 2.4) * (0.2 + i * 0.025) * spread);
      child.scale.setScalar(Math.max(0.001, Math.min(1, (5.5 - age) * 0.8)));
    });
  });
  return <group ref={root} visible={false}>
    {Array.from({ length: 18 }, (_, i) => <mesh key={i} renderOrder={3}>
      <sphereGeometry args={[0.035, 6, 4]} />
      <meshBasicMaterial color="#ecc482" />
    </mesh>)}
  </group>;
}
