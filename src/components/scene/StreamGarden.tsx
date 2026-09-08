import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshStandardMaterial } from 'three';
import { BRIDGE, STREAM, bridgeHeight, streamZ } from '../../experience/config';
import { useExperience } from '../../experience/useExperience';
import { createStreamGeometry } from './landscapeGeometry';
import { Beam, Box } from './Primitives';
import { random } from './surfaces';

export function StreamGarden() {
  const { reducedMotion, night } = useExperience();
  const bank = useMemo(() => createStreamGeometry(), []);
  const water = useMemo(() => createStreamGeometry(true), []);
  const time = useRef({ value: 0 });
  useEffect(() => () => { bank.dispose(); water.dispose(); }, [bank, water]);
  useFrame(({ clock }) => { time.current.value = reducedMotion ? 0 : clock.elapsedTime; });
  const current = useCallback((shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) => {
    shader.uniforms.uStreamTime = time.current;
    shader.vertexShader = 'varying vec2 vStream;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStream = position.xz;');
    shader.fragmentShader = 'varying vec2 vStream;\nuniform float uStreamTime;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float streak = pow(0.5 + 0.5 * sin(vStream.x * 8.0 - uStreamTime * 2.2 + sin(vStream.y * 14.0)), 14.0);
      diffuseColor.rgb += vec3(0.12, 0.15, 0.13) * streak;
    `);
  }, []);
  return <group>
    <mesh geometry={bank} receiveShadow><meshStandardMaterial color="#748575" roughness={1} /></mesh>
    <mesh geometry={water} renderOrder={1}><meshStandardMaterial color={night ? '#3e7773' : '#78ada1'} transparent opacity={0.55} depthWrite={false} roughness={0.28} onBeforeCompile={current} /></mesh>
    {Array.from({ length: 44 }, (_, i) => {
      const x = STREAM.startX + (STREAM.endX - STREAM.startX) * Math.floor(i / 2) / 21;
      const z = streamZ(x) + (i % 2 ? -1 : 1) * (STREAM.halfWidth + 0.06);
      if (Math.abs(x - BRIDGE.x) < BRIDGE.halfWidth + 0.2) return null;
      return <mesh key={i} position={[x, -0.015, z]} scale={[0.26 + random(i) * 0.18, 0.18, 0.23]} rotation={[0.1, i, 0.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={i % 3 ? '#87917c' : '#647860'} roughness={1} />
      </mesh>;
    })}
    <group userData={{ cameraObstacle: true }}>
      {Array.from({ length: 24 }, (_, i) => {
        const z = BRIDGE.z - BRIDGE.halfLength + (i + 0.5) / 24 * BRIDGE.halfLength * 2;
        const slope = -0.5 * Math.PI / (2 * BRIDGE.halfLength) * Math.sin((z - BRIDGE.z) / BRIDGE.halfLength * Math.PI / 2);
        return <Box key={i} position={[BRIDGE.x, bridgeHeight(z) - 0.05, z]} rotation={[-Math.atan(slope), 0, 0]} size={[2.6, 0.1, 0.187]} color={i % 3 ? '#94734c' : '#a48255'} />;
      })}
      {[-1, 1].flatMap(side => Array.from({ length: 7 }, (_, i) => {
        const z = BRIDGE.z - BRIDGE.halfLength + i / 6 * BRIDGE.halfLength * 2;
        const x = BRIDGE.x + side * BRIDGE.halfWidth;
        const nextZ = z + BRIDGE.halfLength / 3;
        return <group key={`${side}:${i}`}>
          <Box position={[x, bridgeHeight(z) + 0.38, z]} size={[0.09, 0.9, 0.09]} color="#594d39" />
          {i < 6 && [0.37, 0.83].map(height => <Beam key={height} from={[x, bridgeHeight(z) + height, z]} to={[x, bridgeHeight(nextZ) + height, nextZ]} radius={0.035} color="#75603e" />)}
        </group>;
      }))}
    </group>
  </group>;
}
