import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { GROUND_Y } from '../../experience/config';
import { useExperience } from '../../experience/useExperience';
import { random, surfaceTexture } from './surfaces';
import { Beam } from './Primitives';
import { canopy, fernCenters, rojiStonePositions, shrubCenters } from './rojiLayout';

const stoneURL = import.meta.env.BASE_URL + 'models/roji-stepping-stone.glb';
const stoneColors = ['#bbbdb9', '#d7d0c1', '#aeb5b6', '#cbd0c5'];

export function RojiSteps() {
  const { scene } = useGLTF(stoneURL);
  const mesh = useRef<InstancedMesh>(null);
  const stone = scene.getObjectByName('Roji_Stone_Runtime') as Mesh<BufferGeometry, MeshStandardMaterial>;
  const material = useMemo(() => {
    const slate = stone.material.clone();
    slate.map = surfaceTexture('stone');
    slate.color.set('#8e9694');
    slate.normalScale.setScalar(0.72);
    return slate;
  }, [stone]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const batch = mesh.current;
    if (!batch) return;
    const transform = new Object3D();
    rojiStonePositions.forEach(({ x, z }, i) => {
      // Retain the path from the dojo to the pond/bridge, including its clear approaches.
      transform.position.set(x, GROUND_Y + 0.026, z);
      transform.rotation.set(0, 0.25 + (random(i + 714) - 0.5) * 1.75, 0);
      transform.scale.set(0.63 + random(i + 417) * 0.20, 0.58, 0.93 + random(i + 756) * 0.38);
      transform.updateMatrix();
      batch.setMatrixAt(i, transform.matrix);
      batch.setColorAt(i, new Color(stoneColors[i % stoneColors.length]));
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [stone]);
  return <instancedMesh ref={mesh} name="Roji stepping stones" args={[stone.geometry, material, rojiStonePositions.length]} castShadow receiveShadow />;
}

function leafGeometry(detailed: boolean) {
  const pos: number[] = [], colors: number[] = [], ids: number[] = [];
  const rows = detailed ? 6 : 3;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, width = Math.max(0.005, Math.sin(Math.PI * t) ** 0.7 * 0.27);
    for (const side of [-1, 0, 1]) {
      pos.push(side * width, t * 0.42 + Math.sin(t * Math.PI) * (side ? 0.025 : 0.103), t);
      const light = 0.64 + t * 0.31 + (side === 0 ? 0.075 : 0);
      colors.push(light, light, light * 0.88);
    }
    if (i) {
      const j = (i - 1) * 3;
      ids.push(j, j + 3, j + 1, j + 1, j + 3, j + 4, j + 1, j + 4, j + 2, j + 2, j + 4, j + 5);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.setIndex(ids);
  geo.computeVertexNormals();
  return geo;
}

const shrubColors = ['#364923', '#42602b', '#4d682e', '#577334', '#626f34'];
const fernColors = ['#547136', '#607e40', '#719147', '#436231'];

export function RojiPlanting() {
  const { quality, night } = useExperience();
  const high = quality === 'high';
  const geometry = useMemo(() => leafGeometry(high), [high]);
  const shrubs = shrubCenters.length * (high ? 84 : 56);
  const ferns = fernCenters.length * (high ? 7 : 5) * (high ? 14 : 10);
  const overstory = canopy.length * (high ? 84 : 44);
  const ref = useRef<InstancedMesh>(null);
  const canopyRef = useRef<InstancedMesh>(null);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const batch = ref.current, upper = canopyRef.current;
    if (!batch || !upper) return;
    const o = new Object3D(), color = new Color();
    const put = (target: InstancedMesh, i: number, x: number, y: number, z: number, size: number, yaw: number, tilt: number, stretch: number, tint: string) => {
      o.position.set(x, y, z);
      o.rotation.set(tilt, yaw, 0, 'YXZ');
      o.scale.set(size * stretch, size, size);
      o.updateMatrix();
      target.setMatrixAt(i, o.matrix);
      target.setColorAt(i, color.set(tint));
    };
    let k = 0;
    shrubCenters.forEach(([x, z, r], c) => {
      for (let j = 0; j < (high ? 84 : 56); j++) {
        const seed = c * 239 + j, yaw = j * 2.39996, spread = Math.sqrt(random(seed + 194)) * r;
        const px = x + Math.cos(yaw) * spread, pz = z + Math.sin(yaw) * spread;
        const dy = GROUND_Y + 0.12 + (0.62 + random(seed + 22) * 0.44) * Math.sqrt(Math.max(0, 1 - (spread / r) ** 2)) * r;
        const size = (0.23 + random(seed + 317) * 0.38) * r;
        // Bias the leaves toward the crown edge rather than a spherical mass of random leaves.
        put(batch, k++, px, dy, pz, size, Math.PI * 0.5 - yaw + (random(seed + 78) - 0.5) * 2.05,
          (random(seed + 89) - 0.52) * 0.94, 0.91 + random(seed + 14) * 0.4, shrubColors[Math.floor(random(seed + 19) * shrubColors.length)]);
      }
    });
    fernCenters.forEach(([x, z, size], c) => {
      const fronds = high ? 7 : 5, pairs = high ? 7 : 5;
      for (let j = 0; j < fronds; j++) {
        const yaw = (j / fronds) * Math.PI * 2 + c;
        const length = size * (0.82 + random(c * 33 + j) * 0.43);
        for (let p = 0; p < pairs; p++) {
          const t = (p + 1) / (pairs + 1), distance = length * t ** 1.35;
          const y = GROUND_Y + 0.04 + Math.sin(Math.PI * t * 0.83) * length * 0.54;
          for (const side of [-1, 1]) {
            put(batch, k++, x + Math.sin(yaw) * distance, y, z + Math.cos(yaw) * distance,
              length * (0.5 - t * 0.32), yaw + side * 1.04, t * 0.46, 0.54, fernColors[(j + p + c) % fernColors.length]);
          }
        }
      }
    });
    k = 0;
    canopy.forEach(([x, z, y], c) => {
      for (let j = 0; j < (high ? 84 : 44); j++) {
        const seed = c * 277 + j, a = j * 2.39996, r = Math.sqrt(random(seed + 772)) * 0.82;
        put(upper, k++, x + Math.cos(a) * r, y + (random(seed + 48) - 0.5) * 0.58, z + Math.sin(a) * r,
          0.34 + random(seed + 247) * 0.39, a + random(seed + 138), (random(seed + 751) - 0.58) * 0.94, 1.22, shrubColors[j % shrubColors.length]);
      }
    });
    for (const m of [batch, upper]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [high, geometry]);
  return (
    <group name="Roji foliage">
      <instancedMesh ref={ref} name="Roji understory" args={[geometry, undefined, shrubs + ferns]} castShadow={high} receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.88} />
      </instancedMesh>
      <Beam from={[-14.82, GROUND_Y, -2.54]} to={[-14.63, 1.96, -1.83]} radius={0.10} color="#4a4131" />
      {canopy.map(([x, z, y], i) => (
        <Beam key={i} from={[-14.63, 1.96, -1.83]} to={[x, y - 0.035, z]} radius={0.065 - i * 0.009} color="#4a4131" />
      ))}
      <instancedMesh ref={canopyRef} name="Roji canopy" args={[geometry, undefined, overstory]} castShadow={!night} receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.89} />
      </instancedMesh>
    </group>
  );
}
