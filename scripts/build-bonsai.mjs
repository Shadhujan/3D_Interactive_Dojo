// Editable, deterministic asset source. Run: npm run asset:bonsai
// No image service, API key, textures, or additional packages are needed.
import { mkdir, writeFile } from 'node:fs/promises';
import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, IcosahedronGeometry,
  LatheGeometry, Mesh, MeshStandardMaterial, TubeGeometry,
  Vector2, Vector3,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// GLTFExporter uses the browser FileReader API for binary buffers.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};

const root = new Group();
root.name = 'Dojo_Bonsai';
root.userData = { source: 'scripts/build-bonsai.mjs', units: 'meters' };
const stand = new Group();
stand.name = 'Display_Stand';
const plant = new Group();
plant.name = 'Bonsai';
root.add(stand, plant);

const materials = {
  cedar: new MeshStandardMaterial({ name: 'Oiled cedar', color: '#493025', roughness: 0.8 }),
  edge: new MeshStandardMaterial({ name: 'Warm timber edges', color: '#74513a', roughness: 0.8 }),
  ceramic: new MeshStandardMaterial({ name: 'Forest ceramic glaze', color: '#344d48', roughness: 0.32 }),
  rim: new MeshStandardMaterial({ name: 'Glazed pot lip', color: '#63756a', roughness: 0.3 }),
  soil: new MeshStandardMaterial({ name: 'Earth', color: '#302b23', roughness: 1 }),
  moss: new MeshStandardMaterial({ name: 'Moss', color: '#7d8b48', roughness: 1 }),
  bark: new MeshStandardMaterial({ name: 'Aged bark', color: '#755139', roughness: 0.97 }),
  needles: new MeshStandardMaterial({ name: 'Deep green canopy', color: '#2c5841', roughness: 0.96 }),
  tips: new MeshStandardMaterial({ name: 'New growth', color: '#54815b', roughness: 0.96 }),
};

// Merge geometry by material and moving part to keep the model inexpensive to draw.
const batches = new Map();
function add(geometry, material, position = [0, 0, 0], scale = [1, 1, 1], parent = plant) {
  geometry.scale(...scale).translate(...position);
  geometry.deleteAttribute('uv');
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  const key = `${parent.name}:${material}`;
  if (!batches.has(key)) batches.set(key, { parent, material, geometries: [] });
  batches.get(key).geometries.push(flat);
}
const random = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// A small cedar display table. Ground origin and Y-up match Three.js.
for (const x of [-0.4, 0.4]) {
  for (const z of [-0.28, 0.28]) {
    add(new BoxGeometry(0.095, 0.72, 0.095), 'cedar', [x, 0.36, z], undefined, stand);
  }
  add(new BoxGeometry(0.055, 0.07, 0.61), 'edge', [x, 0.21, 0], undefined, stand);
}
for (const z of [-0.3, 0.3]) {
  add(new BoxGeometry(0.9, 0.12, 0.065), 'cedar', [0, 0.65, z], undefined, stand);
}
for (let i = 0; i < 7; i++) {
  add(new BoxGeometry(0.135, 0.065, 0.82), 'edge', [-0.438 + i * 0.146, 0.75, 0], undefined, stand);
}

// Lathed hollow ceramic bowl, oval in plan; its feet rest on the table.
const bowlY = 0.82;
const profile = [
  [0, 0.035], [0.29, 0.035], [0.34, 0.055], [0.39, 0.17],
  [0.415, 0.185], [0.415, 0.215], [0.38, 0.215], [0.36, 0.175],
  [0.31, 0.08], [0, 0.08],
].map(([r, y]) => new Vector2(r, y));
add(new LatheGeometry(profile, 48), 'ceramic', [0, bowlY, 0], [1.18, 1, 0.8]);
for (const x of [-0.25, 0.25]) {
  for (const z of [-0.16, 0.16]) {
    add(new BoxGeometry(0.085, 0.085, 0.075), 'ceramic', [x, 0.824, z]);
  }
}
const lip = [[0.38, 0.197], [0.414, 0.197], [0.414, 0.215], [0.38, 0.215], [0.38, 0.197]];
add(new LatheGeometry(lip.map((p) => new Vector2(...p)), 48), 'rim', [0, bowlY, 0], [1.18, 1, 0.8]);
add(new CylinderGeometry(0.355, 0.355, 0.035, 40), 'soil', [0, 1.008, 0], [1.18, 1, 0.8]);
for (let i = 0; i < 26; i++) {
  const angle = i * 2.4;
  const r = 0.3 * Math.sqrt(random(i + 70));
  const size = 0.035 + random(i + 40) * 0.045;
  add(new IcosahedronGeometry(1, 1), 'moss', [Math.cos(angle) * r * 1.15, 1.026, Math.sin(angle) * r * 0.75], [size, 0.016, size * 0.8]);
}

// Curved tapering trunk and branches instead of stacked cylinders.
function branch(points, startRadius, endRadius, segments = 18) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const sides = 9;
  const geometry = new TubeGeometry(curve, segments, 1, sides, false);
  const vertices = geometry.attributes.position;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const center = curve.getPointAt(t);
    const radius = startRadius * (1 - t) ** 1.2 + endRadius * t;
    for (let j = 0; j <= sides; j++) {
      const index = i * (sides + 1) + j;
      const point = new Vector3().fromBufferAttribute(vertices, index).sub(center).multiplyScalar(radius).add(center);
      vertices.setXYZ(index, point.x, point.y, point.z);
    }
  }
  geometry.computeVertexNormals();
  add(geometry, 'bark');
}
branch([[-0.09, 1.03, 0], [-0.2, 1.2, 0.015], [-0.16, 1.39, 0.02], [0.05, 1.58, 0], [0.17, 1.78, -0.02], [0.08, 2.06, 0.015], [0.17, 2.21, 0]], 0.12, 0.013, 32);
branch([[-0.17, 1.4, 0.02], [-0.35, 1.45, 0.01], [-0.54, 1.59, 0.055], [-0.57, 1.68, 0.06]], 0.06, 0.008);
branch([[0.04, 1.57, 0], [0.3, 1.59, -0.015], [0.52, 1.78, 0.04], [0.55, 1.83, 0.04]], 0.052, 0.008);
branch([[0.16, 1.78, -0.02], [-0.05, 1.83, -0.15], [-0.19, 1.98, -0.19]], 0.04, 0.006);
branch([[-0.05, 1.5, 0], [0.05, 1.66, 0.22], [0.16, 1.76, 0.32]], 0.036, 0.005);
for (let i = 0; i < 7; i++) {
  const angle = i * Math.PI * 2 / 7;
  branch([[-0.11, 1.12, 0], [-0.09 + Math.cos(angle) * 0.12, 1.055, Math.sin(angle) * 0.1], [-0.07 + Math.cos(angle) * 0.24, 1.025, Math.sin(angle) * 0.2]], 0.042, 0.007, 10);
}

// Five asymmetric foliage pads, with irregular clusters and lighter outer tips.
const pads = [
  { center: [-0.58, 1.7, 0.06], size: [0.37, 0.17, 0.28] },
  { center: [0.54, 1.86, 0.04], size: [0.4, 0.19, 0.3] },
  { center: [-0.22, 2.02, -0.19], size: [0.32, 0.16, 0.26] },
  { center: [0.16, 1.78, 0.32], size: [0.25, 0.13, 0.2] },
  { center: [0.15, 2.23, 0], size: [0.36, 0.22, 0.29] },
];
pads.forEach(({ center, size }, pad) => {
  add(new IcosahedronGeometry(1, 2), 'needles', center, size);
  for (let i = 0; i < 33; i++) {
    const seed = 300 + pad * 101 + i * 7;
    const angle = i * 2.399;
    const radial = Math.sqrt(random(seed));
    const position = [
      center[0] + Math.cos(angle) * radial * size[0],
      center[1] + (random(seed + 1) - 0.25) * size[1],
      center[2] + Math.sin(angle) * radial * size[2],
    ];
    const r = 0.065 + random(seed + 2) * 0.05;
    add(new IcosahedronGeometry(1, 1), i % 4 === 0 ? 'tips' : 'needles', position, [r * 1.1, r * 0.75, r]);
  }
});

for (const { parent, material, geometries } of batches.values()) {
  const merged = mergeGeometries(geometries);
  if (!merged) throw new Error(`Could not merge ${material}`);
  const mesh = new Mesh(mergeVertices(merged), materials[material]);
  merged.dispose();
  mesh.name = `${parent.name}_${material}`;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  geometries.forEach((geometry) => geometry.dispose());
}
const result = await new GLTFExporter().parseAsync(root, { binary: true });
const output = new URL('../public/models/dojo-bonsai.glb', import.meta.url);
await mkdir(new URL('../public/models/', import.meta.url), { recursive: true });
await writeFile(output, new Uint8Array(result));
let triangles = 0;
root.traverse((node) => {
  if (node.isMesh) triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3;
});
console.log(`Bonsai saved: ${Math.round(result.byteLength / 1024)} KiB, ${triangles} triangles, ${batches.size} meshes.`);
