import { Suspense, useMemo, useRef } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import { RoundedBox, useGLTF } from '@react-three/drei';
import { BufferAttribute, type BufferGeometry, Color, CubicBezierCurve3, DynamicDrawUsage, Group, Mesh, MeshBasicMaterial, Quaternion, type ShaderMaterial, Vector2, Vector3, type Object3D } from 'three';
import { teaPose, teaSurfaceEffects, TEA_DURATION } from '../../experience/rituals';
import { RETREAT, TRAIL, BRIDGE } from '../../experience/config';
import { Box, Interactive, PaperLantern } from './Primitives';
import { StoneLantern } from './Garden';
import { palette, random, shadowFalloff, surfaceTexture } from './surfaces';
import { useExperience } from '../../experience/useExperience';
import { TeaGround } from './TeaGround';

const trailStones = TRAIL.slice(1).flatMap(([bx, bz], i) => {
  const [ax, az] = TRAIL[i];
  const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
  return Array.from({ length: steps }, (_, j) => ({
    x: ax + (bx - ax) * j / steps,
    z: az + (bz - az) * j / steps,
    angle: Math.atan2(bx - ax, bz - az),
  }));
});

// Keep the tea service and its markers on the same plane as the rounded lip.
const tableProfile = [[0, -0.045], [0.581, -0.045], [0.610, -0.040], [0.630, -0.025], [0.632, 0.018], [0.621, 0.037], [0.603, 0.045], [0, 0.045]]
  .map(([radius, y]) => new Vector2(radius, y * 0.72));
const tableTop = 0.5254;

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

const legCorners = [-1, 1].flatMap(x => [-1, 1].map(z => [x, z] as const));

function Grounding({ x, y, z, width, depth, opacity }: {
  x: number; y: number; z: number; width: number; depth: number; opacity: number;
}) {
  return <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} raycast={() => null}>
    <planeGeometry args={[width, depth]} />
    <meshBasicMaterial color="#170e09" map={shadowFalloff()} transparent opacity={opacity} depthWrite={false} />
  </mesh>;
}

function TableFrame() {
  const legs = useMemo(() => legCorners.map(([x,z]) => {
    const foot = new Vector3(x * 0.422, 0.014, z * 0.422);
    const shoulder = new Vector3(x * 0.329, tableTop - 0.066, z * 0.329);
    const axis = shoulder.clone().sub(foot);
    const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.clone().normalize());
    return { x, z, foot, middle: foot.clone().lerp(shoulder, 0.5), height: axis.length(), quaternion };
  }), []);
  return <>
    <Grounding x={0.015} y={0.021} z={-0.045} width={1.57} depth={1.27} opacity={0.69} />
    {legs.map(({x,z,foot,middle,height,quaternion}) => (
      <group key={x + ':' + z}>
        <Grounding x={foot.x} y={0.023} z={foot.z} width={0.29} depth={0.25} opacity={0.82} />
        <group position={middle} quaternion={quaternion}>
          <RoundedBox args={[0.11, height, 0.115]} radius={0.011} smoothness={1} castShadow receiveShadow>
            <meshStandardMaterial color="#785037" map={surfaceTexture('upright-cedar')} roughness={0.93} />
          </RoundedBox>
        </group>
        <Box position={[x*0.33,tableTop - 0.084,z*0.33]} size={[0.17,0.09,0.16]} color={palette.wood} />
        <mesh position={[x * 0.33, tableTop - 0.084, z * 0.411]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.012, 8]} />
          <meshStandardMaterial color="#986641" roughness={0.92} />
        </mesh>
      </group>
    ))}
  </>;
}

export function TeaGarden() {
  const { night } = useExperience();
  return (
    <group>
      {trailStones.filter(stone => !(Math.abs(stone.x - BRIDGE.x) < BRIDGE.halfWidth && Math.abs(stone.z - BRIDGE.z) < BRIDGE.halfLength + 0.1)).map((stone, i) => (
        <RoundedBox key={i} args={[0.84 + random(i + 10) * 0.15, 0.07, 0.62]} radius={0.032} smoothness={1}
          position={[stone.x, 0.035, stone.z]} rotation={[0, stone.angle + (random(i) - 0.5) * 0.12, 0]} receiveShadow>
          <meshStandardMaterial color={i % 3 ? '#aeb29c' : '#909b85'} map={surfaceTexture('stone')} bumpMap={surfaceTexture('stone')} bumpScale={0.023} roughness={1} />
        </RoundedBox>
      ))}
      <StoneLantern position={[-12.4, 0, 8.2]} />
      <StoneLantern position={[-17.3, 0, 13.4]} />
      <StoneLantern position={[-20.5, 0, 20.8]} />
      <group position={[RETREAT.x, 0, RETREAT.z]}>
        <TeaGround />
        {[-3.2,3.2].map(x => <Grounding key={x} x={x} y={0.024} z={-2.8} width={0.53} depth={0.49} opacity={0.62} />)}
        {[-1.45,1.45].flatMap(x => [-0.2,0.2].map(z => (
          <group key={x+':'+z}>
            <Grounding x={x} y={0.024} z={2.8+z} width={0.43} depth={0.35} opacity={0.55} />
            <Grounding x={-2.8-z} y={0.024} z={x} width={0.35} depth={0.43} opacity={0.55} />
          </group>
        )))}
        <Interactive id="bench">
          <group position={[0, 0, 2.8]}><Bench /></group>
          <group position={[-2.8, 0, 0]} rotation={[0, -Math.PI / 2, 0]}><Bench /></group>
        </Interactive>
        <Interactive id="tea">
          <TableFrame />
          <mesh position={[0, tableTop - 0.0324, 0]} castShadow receiveShadow>
            <latheGeometry args={[tableProfile, 56]} />
            <meshStandardMaterial color={palette.wood} roughness={0.91} />
          </mesh>
          <mesh position={[0, tableTop + 0.0002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[0.603, 56]} />
            <meshStandardMaterial color={palette.cedar} map={surfaceTexture('cedar')} bumpMap={surfaceTexture('cedar')} bumpScale={0.009} roughness={0.94} />
          </mesh>
          <Suspense fallback={null}><TeaService /></Suspense>
        </Interactive>
        {[-3.2, 3.2].map(x => (
          <Box key={x} position={[x, 1.25, -2.8]} size={[0.16, 2.5, 0.16]} />
        ))}
        <Box position={[0, 2.5, -2.8]} size={[7, 0.2, 0.26]} color={palette.cedar} />
        <PaperLantern position={[-2.01, 1.27, -2.8]} hanger={1.21} />
        <PaperLantern position={[3.08, 1.43, -2.8]} hanger={1.05} />
        <pointLight position={[0, 2.1, -1.5]} intensity={night ? 6.2 : 0} distance={9} color="#ffc78c" />
        {night && <>
          <pointLight position={[-0.72, 1.16, 0.57]} intensity={3.2} distance={2.7} color="#ffae72" />
          <pointLight position={[0.36, 1.26, -0.53]} intensity={0.88} distance={1.8} color="#a2c4ee" />
        </>}
      </group>
    </group>
  );
}

const serviceUrl = `${import.meta.env.BASE_URL}models/ember-slip.glb`;

const fillRise = 0.046;

const streamSteps = 16;
const streamSides = 8;
const streamAxis = new Vector3(0, 0, 1);

function prepareStream(geometry: BufferGeometry) {
  const positions = new BufferAttribute(new Float32Array((streamSteps + 1) * streamSides * 3), 3);
  positions.setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  const indices = [];
  for (let i = 0; i < streamSteps; i++) {
    for (let j = 0; j < streamSides; j++) {
      const a = i * streamSides + j;
      const b = i * streamSides + (j + 1) % streamSides;
      indices.push(a, a + streamSides, b, b, a + streamSides, b + streamSides);
    }
  }
  geometry.setIndex(indices);
}

function shapeStream(
  geometry: BufferGeometry, curve: CubicBezierCurve3, age: number,
  center: Vector3, tangent: Vector3, normal: Vector3, binormal: Vector3,
) {
  const position = geometry.getAttribute('position');
  for (let i = 0; i <= streamSteps; i++) {
    const t = i / streamSteps;
    curve.getPoint(t, center);
    curve.getTangent(t, tangent);
    normal.crossVectors(tangent, streamAxis).normalize();
    binormal.crossVectors(normal, tangent);
    const radius = (0.0044 - t * 0.0013) * (1 + Math.sin(t * 24 - age * 15) * 0.12);
    for (let j = 0; j < streamSides; j++) {
      const a = j * Math.PI * 2 / streamSides;
      const u = Math.cos(a) * radius;
      const v = Math.sin(a) * radius;
      position.setXYZ(i * streamSides + j,
        center.x + normal.x * u + binormal.x * v,
        center.y + normal.y * u + binormal.y * v,
        center.z + normal.z * u + binormal.z * v,
      );
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

function anchor(service: Object3D, name: string) {
  const node = service.getObjectByName(name);
  if (!node) throw new Error(`Tea service is missing ${name}`);
  return node;
}

// Two softly feathered ribbons, not particles: anchored at the liquid surface,
// depth tested against the ceramic, and turned only horizontally toward the viewer.
const steamVertex = `
  varying vec2 sampleUv;
  void main() {
    sampleUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const steamFragment = `
  uniform vec3 tint;
  uniform float strength;
  uniform float time;
  uniform float mirror;
  varying vec2 sampleUv;
  void main() {
    float h = sampleUv.y;
    float sway = mix(0.0, 1.0, smoothstep(0.0, 0.30, h));
    float bend = sin(h * 6.6 - 0.46 + 0.36 * sin(time * 1.22 + mirror));
    float center = 0.5 + mirror * sway * (0.15 * bend + 0.10 * h);
    float width = mix(0.026, 0.102, h) * (0.88 + 0.12 * sin(h * 9.0 - time * 2.2));
    float edge = (sampleUv.x - center) / width;
    float ribbon = exp(-edge * edge * 1.8);
    float ends = smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.65, 1.0, h));
    float translucent = 0.82 + 0.18 * sin(h * 19.0 - time * 3.7 + mirror);
    gl_FragColor = vec4(tint, strength * ends * ribbon * translucent);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function TeaService() {
  const { teaCount, reducedMotion } = useExperience();
  const { scene } = useGLTF(serviceUrl);
  const model = useMemo(() => {
    const service = scene.clone(true);
    service.traverse(node => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
    const pivot = anchor(service, 'PourPivot');
    const fillTarget = anchor(service, 'CupFillTarget');
    return {
      service, pivot, rest: pivot.position.clone(),
      tip: anchor(service, 'SpoutTip'), fillTarget,
      companion: anchor(service, 'CompanionCup'),
    };
  }, [scene]);

  const root = useRef<Group>(null);
  const stream = useRef<Mesh>(null);
  const potShadow = useRef<Mesh>(null);
  const tea = useRef<Mesh>(null);
  const steam = useRef<Group>(null);
  const wispOne = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null);
  const wispTwo = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null);
  const ripple = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const event = useRef({ count: 0, at: -100 });
  const points = useMemo(() => ({
    curve: new CubicBezierCurve3(), view: new Vector3(),
    center: new Vector3(), tangent: new Vector3(), normal: new Vector3(), binormal: new Vector3(),
  }), []);

  const steamUniforms = useMemo(() => [1, -1].map(mirror => ({
    tint: { value: new Color('#b6a99b') }, strength: { value: 0 }, time: { value: 0 }, mirror: { value: mirror },
  })), []);

  useFrame(({ clock, camera }) => {
    if (!root.current || !stream.current || !tea.current) return;
    if (event.current.count !== teaCount) event.current = { count: teaCount, at: clock.elapsedTime };
    const age = clock.elapsedTime - event.current.at;
    const pose = teaPose(reducedMotion ? TEA_DURATION : age);
    model.pivot.position.set(
      model.rest.x - 0.03 * pose.lift,
      model.rest.y + 0.38 * pose.lift,
      model.rest.z + 0.2 * pose.lift,
    );
    model.pivot.rotation.set(0, 0, -0.75 * pose.tilt);
    if (potShadow.current) {
      potShadow.current.scale.set(1 + 0.22 * pose.lift, 1 + 0.12 * pose.lift, 1);
      potShadow.current.position.x = 0.014 + 0.09 * pose.lift;
      potShadow.current.position.z = 0.014 + 0.10 * pose.lift;
      (potShadow.current.material as MeshBasicMaterial).opacity = 0.89 - 0.63 * pose.lift;
    }
    const fill = teaCount > 0 ? pose.fill : 0;
    tea.current.position.y = (fill - 1) * fillRise;
    tea.current.scale.setScalar(0.0432 + fill * 0.0106);

    stream.current.visible = pose.pouring && teaCount > 0 && !reducedMotion;
    if (stream.current.visible) {
      const geometry = stream.current.geometry;
      if (!geometry.index) prepareStream(geometry);
      const { curve, center, tangent, normal, binormal } = points;
      root.current.worldToLocal(model.tip.getWorldPosition(curve.v0));
      root.current.worldToLocal(tea.current.getWorldPosition(curve.v3));
      const fall = curve.v0.y - curve.v3.y;
      curve.v1.set(curve.v0.x + 0.034, curve.v0.y - fall * 0.21, curve.v0.z);
      curve.v2.set(curve.v3.x - 0.004, curve.v3.y + fall * 0.39, curve.v3.z);
      shapeStream(geometry, curve, clock.elapsedTime, center, tangent, normal, binormal);
    }

    const effects = teaSurfaceEffects(age, reducedMotion || teaCount === 0);
    if (steam.current && wispOne.current && wispTwo.current) {
      steam.current.visible = effects.steam > 0;
      wispTwo.current.visible = effects.secondWisp > 0;
      if (steam.current.visible) {
        steam.current.position.y = tea.current.position.y;
        tea.current.getWorldPosition(points.view);
        points.view.subVectors(camera.position, points.view);
        steam.current.rotation.y = Math.atan2(points.view.x, points.view.z);
        wispOne.current.material.uniforms.strength.value = effects.steam;
        wispOne.current.material.uniforms.time.value = age;
        wispTwo.current.material.uniforms.strength.value = effects.secondWisp;
        wispTwo.current.material.uniforms.time.value = age + 0.7;
      }
    }
    if (ripple.current) {
      ripple.current.visible = effects.ripple > 0;
      if (ripple.current.visible) {
        ripple.current.position.y = tea.current.position.y + 0.0007;
        ripple.current.scale.setScalar(effects.rippleRadius);
        ripple.current.material.opacity = effects.ripple;
      }
    }
  });

  return <group ref={root} position={[0, tableTop, 0]}>
    <primitive object={model.service} dispose={null} />
    <mesh ref={potShadow} position={[0.014, 0.0018, 0.014]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} raycast={() => null}>
      <planeGeometry args={[0.49, 0.36]} />
      <meshBasicMaterial color="#170e09" map={shadowFalloff()} transparent opacity={0.89} depthWrite={false} />
    </mesh>
    <Grounding x={-0.283} y={0.0018} z={0.206} width={0.174} depth={0.144} opacity={0.86} />
    <Grounding x={0.318} y={0.0018} z={0.206} width={0.179} depth={0.146} opacity={0.86} />
    <mesh name="TeaStream" ref={stream} visible={false} frustumCulled={false}>
      <meshStandardMaterial color="#cf8c46" roughness={0.24} metalness={0} emissive="#a65118" emissiveIntensity={0.22} transparent opacity={0.84} depthWrite={false} />
    </mesh>
    {createPortal(<>
      <mesh name="TeaSurface" ref={tea} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 48]} />
        <meshStandardMaterial color="#645238" roughness={0.2} />
      </mesh>
      <mesh name="TeaRipple" ref={ripple} visible={false} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[0.89, 1, 48]} />
        <meshBasicMaterial color="#e0a665" transparent opacity={0} depthWrite={false} />
      </mesh>
      <group name="TeaSteam" ref={steam} visible={false}>
        <mesh name="TeaSteamMain" ref={wispOne} position={[0.004, 0.116, 0]} raycast={() => null}>
          <planeGeometry args={[0.188, 0.232]} />
          <shaderMaterial vertexShader={steamVertex} fragmentShader={steamFragment} uniforms={steamUniforms[0]} transparent depthWrite={false} />
        </mesh>
        <mesh name="TeaSteamSecond" ref={wispTwo} position={[-0.010, 0.094, 0.001]} raycast={() => null}>
          <planeGeometry args={[0.168, 0.188]} />
          <shaderMaterial vertexShader={steamVertex} fragmentShader={steamFragment} uniforms={steamUniforms[1]} transparent depthWrite={false} />
        </mesh>
      </group>
    </>, model.fillTarget)}
    {createPortal(<mesh position={[0, model.fillTarget.position.y - fillRise, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.0432, 48]} />
      <meshStandardMaterial color="#645238" roughness={0.2} />
    </mesh>, model.companion)}
  </group>;
}
