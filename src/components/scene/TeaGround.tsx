import { useCallback, useLayoutEffect, useRef } from 'react';
import { Color, InstancedMesh, type MeshStandardMaterial, Object3D } from 'three';
import { RETREAT } from '../../experience/config';
import { random, surfaceTexture } from './surfaces';

const count = 650;
const gravelPalette = ['#877b67', '#7a7467', '#a18e70', '#6b6555', '#766e5e'];

function TerraceGravel() {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const item = new Object3D();
    const color = new Color();
    for (let i = 0; i < count; i++) {
      const radius = 0.84 + Math.sqrt(random(i + 72)) * 2.63;
      const angle = random(i + 439) * Math.PI * 2;
      const scale = 0.0085 + random(i + 257) ** 2 * 0.027;
      item.position.set(radius * Math.cos(angle), 0.022, radius * Math.sin(angle));
      item.rotation.set(random(i + 87) * 0.45, i * 2.7, 0.08);
      item.scale.set(scale * 1.35, scale * 0.22, scale);
      item.updateMatrix();
      mesh.current.setMatrixAt(i, item.matrix);
      mesh.current.setColorAt(i, color.set(gravelPalette[i % gravelPalette.length]));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, []);
  return <instancedMesh ref={mesh} args={[undefined, undefined, count]} receiveShadow raycast={() => null}>
    <icosahedronGeometry args={[1, 0]} />
    <meshStandardMaterial roughness={1} />
  </instancedMesh>;
}

/** World-position grain stays the same size across the whole terrace, with no UV seam at its edge. */
export function TeaGround() {
  const finish = useCallback((shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) => {
    shader.uniforms.uTeaGravel = { value: surfaceTexture('gravel') };
    shader.vertexShader = 'varying vec2 vTeaGround;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vTeaGround = position.xy;
    `);
    shader.fragmentShader = `
      uniform sampler2D uTeaGravel;
      varying vec2 vTeaGround;
      float mottling(vec2 p) {
        return sin(dot(p,vec2(2.51,1.13))) * sin(dot(p,vec2(-1.43,2.81)))
          + 0.38 * sin(dot(p,vec2(7.41,-4.63)));
      }
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 p = vTeaGround;
      float mottle = mottling(p);
      vec2 u = p * 0.43 + vec2(0.065 * sin(p.y * 2.6), 0.073 * sin(p.x * 3.17));
      vec2 v = mat2(0.61, 0.79, -0.79, 0.61) * p * 0.59 + vec2(0.42, 0.61);
      vec3 gravel = mix(texture2D(uTeaGravel,u).rgb, texture2D(uTeaGravel,v).rgb, smoothstep(-0.74,0.74,mottle));
      diffuseColor.rgb *= gravel * (0.98 + mottle * 0.085);
      diffuseColor.a *= 1.0 - smoothstep(3.47, 4.27, length(p) + mottle * 0.14);
    `);
  }, []);
  return <>
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]} receiveShadow>
    <circleGeometry args={[RETREAT.radius + 0.1, 72]} />
    <meshStandardMaterial color="#908980" roughness={1} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1}
      onBeforeCompile={finish} />
  </mesh>
  <TerraceGravel />
  </>;
}
