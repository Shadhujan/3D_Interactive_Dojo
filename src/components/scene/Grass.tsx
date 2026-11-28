import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { GROUND_RADIUS, GROUND_Y, isGrassArea } from '../../experience/config';
import { useExperience } from '../../experience/useExperience';
import { createGrassTuftGeometry } from './landscapeGeometry';
import { random } from './surfaces';
import { isRojiAccentArea } from './rojiLayout';

export function Grass() {
  const { quality, reducedMotion } = useExperience();
  const mesh = useRef<InstancedMesh>(null);
  const windTime = useRef({ value: 0 });
  const geometry = useMemo(() => createGrassTuftGeometry(), []);
  const locations = useMemo(() => {
    const points: [number, number][] = [];
    const count = quality === 'high' ? 4600 : 2400;
    for (let i = 0; i < count * 6 && points.length < count; i++) {
      const angle = random(i + 213) * Math.PI * 2;
      const radius = Math.sqrt(random(i + 817)) * (GROUND_RADIUS - 1.2);
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      // Keep clear routes, and break the turf into soft, irregular meadow patches.
      if (!isGrassArea(x, z) || isRojiAccentArea(x, z) || Math.sin(x * 0.43) + Math.cos(z * 0.37) < -1.25) continue;
      points.push([x, z]);
    }
    return points;
  }, [quality]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const dummy = new Object3D(), color = new Color();
    locations.forEach(([x, z], i) => {
      dummy.position.set(x, GROUND_Y + 0.006, z);
      dummy.rotation.set(0, random(i + 87) * Math.PI * 2, 0);
      const width = 0.66 + random(i + 18) * 0.72;
      dummy.scale.set(width, 0.12 + Math.pow(random(i + 36), 1.65) * 0.43, width);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.14 + random(i + 71) * 0.11, 0.19 + random(i + 25) * 0.14, 0.61 + random(i + 91) * 0.22);
      mesh.current!.setColorAt(i, color);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [locations]);
  const addWind = useCallback((shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) => {
    shader.uniforms.uGrassTime = windTime.current;
    shader.vertexShader = 'uniform float uGrassTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float phase = uGrassTime * 1.5 + instanceMatrix[3].x * 0.38 + instanceMatrix[3].z * 0.24;
      float tip = position.y * position.y;
      transformed.x += sin(phase) * 0.085 * tip;
      transformed.z += cos(phase * 0.8) * 0.055 * tip;
    `);
  }, []);
  useFrame(({ clock }) => { windTime.current.value = reducedMotion ? 0 : clock.elapsedTime; });
  return (
    <instancedMesh key={quality} ref={mesh} args={[geometry, undefined, locations.length]} receiveShadow frustumCulled={false}>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.95} onBeforeCompile={addWind} />
    </instancedMesh>
  );
}
