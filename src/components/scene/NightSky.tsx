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
  uniform vec3 rim;
  uniform vec3 floorColor;
  uniform vec3 moonDirection;
  uniform vec3 sunDirection;
  uniform float isNight;
  varying vec3 vDirection;

  // Periodic profiles keep a continuous skyline when orbiting through north.
  float ridge(float a, float f, float shift) {
    return 0.032 + 0.012 * sin(a * 5.0 + shift)
      + 0.016 * sin(a * 9.0 + shift * 1.6)
      + 0.007 * sin(a * 17.0 + shift) + f * (1.0 - abs(sin(a * 3.0 + shift)));
  }
  void main() {
    vec3 d = normalize(vDirection);
    float a = atan(d.z, d.x);
    float h = smoothstep(-0.025, 0.64, d.y);
    vec3 color = mix(horizon, zenith, h);
    float warm = pow(max(dot(d, sunDirection), 0.0), 5.0);
    float low = exp(-max(d.y + 0.025, 0.0) * 7.0);
    color = mix(color, rim, warm * low * (0.45 - isNight * 0.19));
    float wisps = sin(d.y * 65.0 + sin(a * 9.0) * 2.0 + cos(a * 4.0) * 4.0)
      + sin(d.y * 107.0 + a * 11.0) * 0.28;
    float cloud = smoothstep(0.62, 1.21, wisps)
      * smoothstep(0.04, 0.16, d.y) * (1.0 - smoothstep(0.18, 0.42, d.y));
    color = mix(color, rim, cloud * (0.19 - isNight * 0.14));
    float glow = pow(max(dot(d, moonDirection), 0.0), 55.0);
    color += vec3(0.008, 0.012, 0.021) * glow * isNight;

    float farRidge = 1.0 - smoothstep(0.0, 0.006, d.y - ridge(a, 0.073, 0.5));
    float midRidge = 1.0 - smoothstep(0.0, 0.005, d.y - ridge(a, 0.049, 2.7) + 0.018);
    float nearRidge = 1.0 - smoothstep(0.0, 0.004, d.y - ridge(a, 0.034, 4.1) + 0.033);
    float haze = smoothstep(0.0, 0.13, d.y + 0.045);
    vec3 ridgeTone = mix(vec3(0.22, 0.32, 0.36), vec3(0.006, 0.011, 0.019), isNight);
    color = mix(color, mix(horizon, ridgeTone, 0.41 + 0.34 * haze), farRidge);
    color = mix(color, mix(horizon, ridgeTone * 0.73, 0.57 + 0.26 * haze), midRidge);
    color = mix(color, mix(horizon, ridgeTone * 0.52, 0.61 + 0.24 * haze), nearRidge);
    color = mix(floorColor, color, smoothstep(-0.008, 0.057, d.y));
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
    horizon: { value: new Color(night ? '#13213a' : '#bec9b7') },
    zenith: { value: new Color(night ? '#081122' : '#6d92ae') },
    rim: { value: new Color(night ? '#25304a' : '#f3d3ad') },
    floorColor: { value: new Color(night ? '#0d1522' : '#bec9b7') },
    moonDirection: { value: new Vector3(...moonPosition).normalize() },
    sunDirection: { value: new Vector3(-0.85, 0.1, 0.51).normalize() },
    isNight: { value: Number(night) },
  }), [night]);
  useFrame(({ camera }) => {
    // The distant sky follows the camera, without affecting the garden's lighting or fog.
    sky.current?.position.copy(camera.position);
  });
  return (
    <group ref={sky}>
      <mesh renderOrder={-20} frustumCulled={false}>
        <sphereGeometry args={[240, 32, 16]} />
        <shaderMaterial
          key={night ? 'blue-hour' : 'daylight'}
          uniforms={uniforms}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          side={BackSide}
          depthWrite={false}
          depthTest={false}
          fog={false}
        />
      </mesh>
      <group visible={night}>
        <Stars
          radius={160}
          depth={45}
          count={quality === 'high' ? 1850 : 960}
          factor={3.15}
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
    </group>
  );
}
