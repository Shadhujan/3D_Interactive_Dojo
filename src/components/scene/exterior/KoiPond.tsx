import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type BufferGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, type ShaderMaterial, Vector4 } from 'three';
import { useExperience } from '../../../experience/useExperience';
import { Interactive } from '../Primitives';
import { random, surfaceTexture } from '../surfaces';
import { koiTarget, koiWakeStrength } from '../../../experience/rituals';
import { POND, POND_SURFACE_SCALE } from '../../../experience/config';
import { createPondBasinGeometry } from '../landscapeGeometry';

const wakeVertex = `
  varying vec2 vWake;
  varying vec2 vPondXZ;
  void main() {
    vWake = uv;
    vPondXZ = (modelMatrix * vec4(position, 1.0)).xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const wakeFragment = `
  uniform vec4 motion;
  varying vec2 vWake;
  varying vec2 vPondXZ;
  void main() {
    vec2 bank = (vPondXZ - vec2(${POND.x.toFixed(2)}, ${POND.z.toFixed(2)})) /
      vec2(${(POND.rx * POND_SURFACE_SCALE).toFixed(5)}, ${(POND.rz * POND_SURFACE_SCALE).toFixed(5)});
    float shore = 1.0 - smoothstep(0.82, 0.98, length(bank));
    float trail = vWake.y;
    float lateral = vWake.x - 0.5 - motion.y * trail * trail * 0.28;
    float shoulder = 0.034 + trail * 0.28;
    float edge = abs(abs(lateral) - shoulder);
    float width = mix(0.027,0.012,trail) + fwidth(edge);
    float line = 1.0 - smoothstep(0.0,width,edge);
    float life = smoothstep(0.05,0.25,trail) * (1.0-smoothstep(0.50,1.0,trail));
    float travel = 0.77 + 0.23 * sin(trail * 9.0 - motion.z * 3.0);
    vec3 tint = mix(vec3(0.42,0.59,0.54),vec3(0.21,0.29,0.28),motion.w);
    gl_FragColor = vec4(tint, line * life * shore * travel * motion.x);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Fish({ index }: { index: number }) {
  const ref = useRef<Group>(null),
    tail = useRef<Group>(null);
  const wake = useRef<Group>(null);
  const wakeLayer = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null);
  const previous = useRef({ x: 0, z: 0, yaw: 0, ready: false, strength: 0 });
  const uniforms = useMemo(() => ({ motion: { value: new Vector4() } }), []);
  const { feed, reducedMotion, night } = useExperience();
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
    if (wake.current && wakeLayer.current) {
      const fish = ref.current;
      const last = previous.current;
      const dt = Math.max(0.0001, Math.min(delta, 0.12));
      const distance = Math.hypot(fish.position.x - last.x, fish.position.z - last.z);
      const angle = Math.atan2(Math.sin(fish.rotation.y-last.yaw), Math.cos(fish.rotation.y-last.yaw));
      const amount = reducedMotion || !last.ready || delta > 0.24 ? 0 : koiWakeStrength(distance / dt, angle / dt);
      last.strength = reducedMotion ? 0 : MathUtils.damp(last.strength, amount, 7, dt);
      wake.current.visible = last.strength > 0.015;
      wake.current.position.set(fish.position.x, POND.waterY + 0.004, fish.position.z);
      wake.current.rotation.y = fish.rotation.y;
      wakeLayer.current.material.uniforms.motion.value.set(last.strength,
        MathUtils.clamp(angle / dt, -1, 1), time, Number(night));
      last.x = fish.position.x;
      last.z = fish.position.z;
      last.yaw = fish.rotation.y;
      last.ready = true;
    }
  });
  return (
    <>
      <group
        ref={ref}
        name={`Koi${index}`}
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
      <group name={`KoiWake${index}`} ref={wake} visible={false}>
        <mesh ref={wakeLayer} position={[0,0,-0.59]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} raycast={() => null}>
          <planeGeometry args={[0.66,0.53]} />
          <shaderMaterial uniforms={uniforms} vertexShader={wakeVertex} fragmentShader={wakeFragment} transparent depthWrite={false} />
        </mesh>
      </group>
    </>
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
      float wx = cos(vPondCoord.x * 2.0 + uPondTime * 0.8) * 0.038;
      float wz = cos(vPondCoord.y * 2.7 - uPondTime * 0.55) * 0.034;
      normal = normalize(mat3(viewMatrix) * vec3(wx, 1.0, wz));
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grazing = pow(1.0 - max(dot(normal, normalize(vViewPosition)), 0.0), 3.2);
      vec2 uvPond = vPondCoord * 0.25;
      float outer = 1.0 - smoothstep(0.76,0.98,length(uvPond));
      // Stylized sheen near the lit shoji side, not a mirrored second render.
      vec2 ledge = (uvPond - vec2(0.58,-0.12)) * vec2(2.5,2.35);
      float region = exp(-dot(ledge,ledge) * 2.0) * outer;
      float rippleTime = uPondTime * 0.70;
      float folds = sin(uvPond.y * 10.0 + uvPond.x * 5.0 + rippleTime) * 1.25
        + sin(uvPond.x * 13.0 - uvPond.y * 3.0) * 0.62;
      float bands = sin(uvPond.x * 43.0 + uvPond.y * 27.0 + folds - rippleTime);
      float breaks = smoothstep(0.16,0.94,0.63 + 0.37 * sin(uvPond.y * 19.0 - uvPond.x * 14.0 + rippleTime));
      float sheen = smoothstep(0.18,0.87,bands) * breaks * region * (0.73 + 0.27 * grazing);
      vec3 skyTint = mix(vec3(0.30, 0.45, 0.49), vec3(0.041, 0.085, 0.13), uPondNight);
      vec3 glint = mix(vec3(0.34,0.52,0.57),vec3(0.63,0.26,0.072),uPondNight);
      vec3 waterBody = mix(vec3(0.059,0.146,0.133),vec3(0.014,0.046,0.053),uPondNight);
      outgoingLight = mix(outgoingLight, waterBody, mix(0.47,0.16,uPondNight));
      outgoingLight = mix(outgoingLight, skyTint, grazing * 0.53);
      outgoingLight += glint * sheen * mix(0.54,0.51,uPondNight);
      diffuseColor.a = mix(0.27, 0.62, grazing) + sheen * 0.06;
      #include <opaque_fragment>
    `);
  }, []);
  useFrame(({ clock }) => {
    time.current.value = reducedMotion ? 0 : clock.elapsedTime;
    tint.current.value = Number(night);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, POND.waterY, 0]} scale={[POND.rx * POND_SURFACE_SCALE, POND.rz * POND_SURFACE_SCALE, 1]} renderOrder={1}>
      <circleGeometry args={[1, 96]} />
      <meshPhysicalMaterial
        color={night ? '#4c7e87' : '#518b81'}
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
  const { night } = useExperience();
  const basin = useMemo(() => createPondBasinGeometry(), []);
  useEffect(() => () => basin.dispose(), [basin]);
  return (
    <Interactive id="koi" position={[POND.x, 0, POND.z]}>
      <mesh geometry={basin} receiveShadow>
        <meshStandardMaterial color={night ? '#6a8376' : '#5a7468'} roughness={1} />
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
