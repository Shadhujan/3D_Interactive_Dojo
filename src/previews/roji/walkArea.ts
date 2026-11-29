import { Mesh, Raycaster, Vector3, type Intersection, type Object3D } from 'three';
import type { CharacterWalkArea } from '../../components/Character';

export const referenceEye = [-2.5799999237, 1.6200000048, 5.5500001907] as const;
export const referenceTarget = [-2.2512984872, 1.6452041827, 4.6059026718] as const;
export const referenceFov = 2 * Math.atan(24 / (2 * 28)) * 180 / Math.PI;

export const bendEnd = -5.30;

// Center and usable half-width of the worn path in glTF coordinates.
// The wider first segment connects the reference camera to the first treads.
const stations = [
  { z: 5.86, x: -2.56, half: 0.55 },
  { z: 5.55, x: -2.48, half: 0.70 },
  { z: 4.70, x: -1.90, half: 0.78 },
  { z: 3.81, x: -1.45, half: 0.70 },
  { z: 2.30, x: -1.28, half: 0.67 },
  { z: 1.02, x: -0.91, half: 0.65 },
  { z: -0.24, x: -0.52, half: 0.62 },
  { z: -1.51, x: -0.18, half: 0.64 },
  { z: -2.27, x: 0.13, half: 0.46 },
  { z: -2.78, x: 0.29, half: 0.43 },
  { z: -3.62, x: 0.78, half: 0.62 },
  { z: -4.75, x: 1.35, half: 0.57 },
  { z: bendEnd, x: 1.57, half: 0.45 },
];

function isBlocked(x: number, z: number) {
  const i = stations.findIndex((station) => z >= station.z);
  if (i < 0 || z > stations[0].z) return true;
  const here = stations[i], prev = stations[Math.max(0, i - 1)];
  const t = i === 0 ? 0 : (z - prev.z) / (here.z - prev.z);
  const center = prev.x + (here.x - prev.x) * t;
  const half = prev.half + (here.half - prev.half) * t;
  return Math.abs(x - center) > half;
}

function lowerCell(values: number[], coordinate: number) {
  let lo = 0, hi = values.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (coordinate >= values[mid]) lo = mid;
    else hi = mid;
  }
  return lo;
}

function terrainSampler(mesh: Mesh) {
  const positions = mesh.geometry.getAttribute('position');
  const point = new Vector3();
  const columns = new Set<number>(), rows = new Set<number>();
  const vertices: [number, number, number][] = [];
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
    const x = Math.round(point.x * 1e5), z = Math.round(point.z * 1e5);
    columns.add(x);
    rows.add(z);
    vertices.push([x, z, point.y]);
  }
  const xs = [...columns].sort((a, b) => a - b), zs = [...rows].sort((a, b) => a - b);
  const byX = new Map(xs.map((x, i) => [x, i]));
  const byZ = new Map(zs.map((z, i) => [z, i]));
  const height = new Float32Array(xs.length * zs.length).fill(NaN);
  for (const [x, z, y] of vertices) height[byZ.get(z)! * xs.length + byX.get(x)!] = y;
  if (xs.length < 2 || zs.length < 2 || height.some((y) => !Number.isFinite(y))) {
    throw new Error('The Roji GLB ground must contain a complete height grid.');
  }
  return (x: number, z: number) => {
    const sx = Math.max(xs[0], Math.min(xs[xs.length - 1], x * 1e5));
    const sz = Math.max(zs[0], Math.min(zs[zs.length - 1], z * 1e5));
    const i = lowerCell(xs, sx), j = lowerCell(zs, sz);
    const u = (sx - xs[i]) / (xs[i + 1] - xs[i]);
    const v = (sz - zs[j]) / (zs[j + 1] - zs[j]);
    const row = j * xs.length + i;
    const y0 = height[row] + u * (height[row + 1] - height[row]);
    const y1 = height[row + xs.length] + u * (height[row + xs.length + 1] - height[row + xs.length]);
    return y0 + (y1 - y0) * v;
  };
}

export function makeWalkArea(garden: Object3D): CharacterWalkArea {
  garden.updateMatrixWorld(true);
  const ground = garden.getObjectByName('Roji_Ground');
  const treads = garden.getObjectByName('Stones_Treads');
  if (!(ground instanceof Mesh) || !(treads instanceof Mesh)) {
    throw new Error('The Roji GLB is missing its ground or stepping stones.');
  }
  const soil = terrainSampler(ground);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.22);
  const hits: Intersection[] = [];
  let lastX = NaN, lastZ = NaN, lastY = 0;
  function floorHeight(x: number, z: number) {
    if (x === lastX && z === lastZ) return lastY;
    const base = soil(x, z);
    ray.ray.origin.set(x, base + 0.18, z);
    hits.length = 0;
    ray.intersectObject(treads!, false, hits);
    lastX = x;
    lastZ = z;
    lastY = Math.max(base, hits[0]?.point.y ?? base);
    return lastY;
  }
  const standing = referenceEye[1] - floorHeight(referenceEye[0], referenceEye[2]);
  function smooth(from: number, to: number, value: number) {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
  }
  return {
    spawn: referenceEye,
    target: referenceTarget,
    // The center of the path passes under the pine's low western bough.
    eyeHeight: (_x, z) => standing - 0.49 * smooth(1.70, 2.19, -z) * (1 - smooth(2.94, 3.55, -z)),
    floorHeight,
    isBlocked,
  };
}
