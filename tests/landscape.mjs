import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import ts from 'typescript';

async function moduleUrl(path, dependencies = {}) {
  let { outputText } = ts.transpileModule(await readFile(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
  });
  for (const [name, url] of Object.entries(dependencies)) outputText = outputText.replaceAll(`'${name}'`, `'${url}'`);
  return 'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64');
}
const configUrl = await moduleUrl('../src/experience/config.ts');
const { POND, GROUND_Y, GROUND_RADIUS, ISLAND_BOTTOM } = await import(configUrl);
const { createGroundGeometry, createPondBasinGeometry, createGrassTuftGeometry } = await import(
  await moduleUrl('../src/components/scene/landscapeGeometry.ts', {
    '../../experience/config': configUrl,
    three: new URL('../node_modules/three/build/three.module.js', import.meta.url).href,
  })
);
const ground = new Mesh(createGroundGeometry(), new MeshBasicMaterial());
ground.rotation.x = -Math.PI / 2;
ground.position.y = GROUND_Y;
ground.updateMatrixWorld();
const basin = new Mesh(createPondBasinGeometry(), new MeshBasicMaterial());
basin.position.set(POND.x, 0, POND.z);
basin.updateMatrixWorld();
const down = new Vector3(0, -1, 0);
const cast = (mesh, x, z) => new Raycaster(new Vector3(x, 5, z), down).intersectObject(mesh);
let checked = 0;
function check(name, run) { run(); checked++; console.log('PASS ' + name); }

check('The pond opening contains no ground triangles', () => {
  for (let x = -0.8; x <= 0.8; x += 0.2) {
    for (let z = -0.8; z <= 0.8; z += 0.2) {
      if (x * x + z * z > 0.8) continue;
      assert.equal(cast(ground, POND.x + x * POND.rx, POND.z + z * POND.rz).length, 0);
    }
  }
});
check('Ground continues around the bank and into the extended garden', () => {
  for (const [x, z] of [[POND.x + POND.rx + 0.2, POND.z], [POND.x, POND.z - POND.rz - 0.2], [30, 0], [-28, 16]]) {
    const hit = cast(ground, x, z)[0];
    assert.ok(hit, `${x}, ${z}`);
    assert.ok(Math.abs(hit.point.y - GROUND_Y) < 1e-5);
  }
  assert.equal(cast(ground, GROUND_RADIUS + 0.1, 0).length, 0);
});
check('The basin has an upward-facing floor and sloped banks below the water', () => {
  const center = cast(basin, POND.x, POND.z)[0];
  const bank = cast(basin, POND.x + POND.rx * 0.94, POND.z)[0];
  assert.ok(center && bank);
  assert.ok(Math.abs(center.point.y - POND.bedY) < 1e-5);
  assert.ok(bank.point.y > center.point.y && bank.point.y < POND.waterY);
  assert.ok(center.face.normal.y > 0.99);
});
check('Ground, water, fish, basin, and island bottom occupy distinct heights', () => {
  assert.ok(GROUND_Y > POND.waterY);
  assert.ok(POND.fishY + 0.15 < POND.waterY);
  assert.ok(POND.fishY - 0.15 > POND.bedY);
  assert.ok(POND.bedY > ISLAND_BOTTOM + 0.5);
});
const grass = createGrassTuftGeometry();
check('Grass is made of thin rooted ribbons with a modest triangle budget', () => {
  const bounds = new Box3().setFromBufferAttribute(grass.attributes.position);
  assert.equal(bounds.min.y, 0);
  assert.ok(bounds.max.y > 0.7 && bounds.max.y <= 1);
  assert.equal(grass.index.count / 3, 20);
  // Paired vertices form each ribbon's edges, narrowing toward its tip.
  const vertices = grass.attributes.position;
  for (let i = 0; i < vertices.count; i += 2) {
    const a = new Vector3().fromBufferAttribute(vertices, i);
    const b = new Vector3().fromBufferAttribute(vertices, i + 1);
    assert.ok(a.distanceTo(b) < 0.073);
  }
});
check('All landscape positions and normals are finite', () => {
  for (const geometry of [ground.geometry, basin.geometry, grass]) {
    for (const attribute of Object.values(geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite));
  }
});
const roji = await import(await moduleUrl('../src/components/scene/rojiLayout.ts', { '../../experience/config': configUrl }));
const { isBlocked, TRAIL } = await import(configUrl);
check('Roji steps stay on the original walkable route', () => {
  for (let i = 0; i < 8; i++) {
    const [x, z] = roji.rojiStepCenter(i);
    assert.equal(isBlocked(x, z, true), false);
    assert.ok(cast(ground, x, z).length);
  }
});
check('Roji planting roots stay on ground outside the pond, stepping stones and trail', () => {
  for (const [x, z] of [...roji.shrubCenters, ...roji.fernCenters]) {
    assert.ok(cast(ground, x, z).length, `no ground at ${x}, ${z}`);
    assert.ok(((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2 > 1);
    for (let i = 0; i < 8; i++) {
      const [px, pz] = roji.rojiStepCenter(i);
      assert.ok(Math.hypot(x - px, z - pz) > 1.0);
    }
    assert.ok(TRAIL.every(([px, pz]) => Math.hypot(x - px, z - pz) > 0.75));
  }
});
const stoneAsset = await readFile(new URL('../public/models/roji-stepping-stone.glb', import.meta.url));
check('The stepping stone bakes surface detail into a compact game asset', () => {
  assert.equal(stoneAsset.subarray(0, 4).toString(), 'glTF');
  const data = JSON.parse(stoneAsset.subarray(20, 20 + stoneAsset.readUInt32LE(12)).toString());
  const part = data.meshes[0].primitives[0];
  assert.ok(data.accessors[part.indices].count / 3 <= 600);
  assert.ok(data.materials[part.material].normalTexture);
  assert.ok(stoneAsset.length < 128 * 1024);
});
for (const mesh of [ground, basin]) { mesh.geometry.dispose(); mesh.material.dispose(); }
grass.dispose();
console.log(checked + ' landscape checks passed.');
