import { useMemo, useRef } from 'react';
import { Billboard, Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, Group, Vector3 } from 'three';
import { useExperience } from '../../experience/useExperience';

const moonPosition: [number, number, number] = [-100, 26, -130];
const skyVertex = `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const skyFragment = `
  uniform vec3 horizon;
  uniform vec3 zenith;
  uniform vec3 moonDirection;
  varying vec3 vDirection;
  void main() {
    vec3 direction = normalize(vDirection);
    float height = smoothstep(-0.08, 0.8, direction.y);
    vec3 color = mix(horizon, zenith, height);
    float glow = pow(max(dot(direction, moonDirection), 0.0), 80.0);
    color += vec3(0.045, 0.058, 0.075) * glow;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const moonVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const moonFragment = `
  varying vec2 vUv;
  float crater(vec2 p, vec2 center, float radius) {
    return 1.0 - smoothstep(radius * 0.65, radius, distance(p, center));
  }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float disc = 1.0 - smoothstep(0.54, 0.555, r);
    float halo = pow(max(0.0, 1.0 - r), 3.0) * 0.18;
    float shade = crater(p, vec2(-0.18, 0.12), 0.13)
      + crater(p, vec2(0.16, -0.17), 0.18)
      + crater(p, vec2(0.20, 0.25), 0.09)
      + crater(p, vec2(-0.28, -0.22), 0.065)
      + crater(p, vec2(0.02, 0.37), 0.07);
    vec3 surface = vec3(0.88, 0.9, 0.79) * (0.92 + p.y * 0.13 - shade * 0.12);
    gl_FragColor = vec4(mix(vec3(0.56, 0.7, 0.85), surface, disc), disc + halo * (1.0 - disc));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function NightSky() {
  const { night, quality, reducedMotion } = useExperience();
  const sky = useRef<Group>(null);
  const uniforms = useMemo(() => ({
    horizon: { value: new Color('#192f35') },
    zenith: { value: new Color('#060b20') },
    moonDirection: { value: new Vector3(...moonPosition).normalize() },
  }), []);
  useFrame(({ camera }) => {
    // The distant sky follows the camera, without affecting the garden's lighting or fog.
    sky.current?.position.copy(camera.position);
  });
  return (
    <group ref={sky} visible={night}>
      <mesh renderOrder={-20} frustumCulled={false}>
        <sphereGeometry args={[240, 32, 16]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          side={BackSide}
          depthWrite={false}
          depthTest={false}
          fog={false}
        />
      </mesh>
      <Stars
        radius={160}
        depth={45}
        count={quality === 'high' ? 2600 : 1300}
        factor={4.2}
        saturation={0.12}
        fade
        speed={reducedMotion ? 0 : 0.12}
      />
      <Billboard position={moonPosition}>
        <mesh renderOrder={2}>
          <planeGeometry args={[20, 20]} />
          <shaderMaterial
            vertexShader={moonVertex}
            fragmentShader={moonFragment}
            transparent
            depthWrite={false}
            fog={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
