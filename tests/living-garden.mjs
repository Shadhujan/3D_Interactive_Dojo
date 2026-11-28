import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import ts from 'typescript';

async function moduleUrl(path, dependencies = {}) {
  let { outputText } = ts.transpileModule(await readFile(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
  });
  for (const [name, url] of Object.entries(dependencies)) outputText = outputText.replaceAll(`'${name}'`, `'${url}'`);
  return 'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64');
}
const configUrl = await moduleUrl('../src/experience/config.ts');
const config = await import(configUrl);
const { POND, STREAM, BRIDGE, streamZ, isBlocked, floorHeight, GROUND_Y } = config;
const { feedingSpot, koiTarget, koiWakeStrength, teaPose, teaSurfaceEffects, TEA_DURATION } = await import(await moduleUrl('../src/experience/rituals.ts', { './config': configUrl }));
const { journey } = await import(await moduleUrl('../src/experience/journey.ts'));
const { createGroundGeometry, createStreamGeometry } = await import(await moduleUrl('../src/components/scene/landscapeGeometry.ts', {
  '../../experience/config': configUrl,
  three: new URL('../node_modules/three/build/three.module.js', import.meta.url).href,
}));
let checked = 0;
function check(name, run) { run(); checked++; console.log('PASS ' + name); }

check('Repeated button feeds select different spots immediately', () => {
  let previous;
  for (let serial = 1; serial <= 100; serial++) {
    const spot = feedingSpot(serial);
    if (previous) assert.ok(Math.hypot(spot.x - previous.x, spot.z - previous.z) > 0.5);
    const a = koiTarget(0, 10, { serial, at: 10, ...spot });
    assert.equal(a.feeding, true);
    previous = spot;
  }
});
check('Clicked feeding spots keep all six koi inside the deep part of the pond', () => {
  for (let angle = 0; angle < Math.PI * 2; angle += 0.15) {
    const spot = feedingSpot(1, { x: POND.x + Math.cos(angle) * POND.rx, z: POND.z + Math.sin(angle) * POND.rz });
    const feed = { at: 10, serial: 1, ...spot };
    for (let time = 10; time < 15.5; time += 0.2) for (let i = 0; i < 6; i++) {
      const fish = koiTarget(i, time, feed);
      assert.ok((fish.x / (POND.rx * 0.78)) ** 2 + (fish.z / (POND.rz * 0.78)) ** 2 < 1);
    }
  }
});
check('Fish gather around separate points and leave when the food is gone', () => {
  const feed = { serial: 1, at: 10, ...feedingSpot(1) };
  for (let time = 10; time < 15.5; time += 0.2) {
    const fish = Array.from({ length: 6 }, (_, i) => koiTarget(i, time, feed));
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) assert.ok(Math.hypot(fish[i].x - fish[j].x, fish[i].z - fish[j].z) > 0.35);
  }
  assert.equal(koiTarget(0, 15.6, feed).feeding, false);
  const replacement = { serial: 2, at: 15.6, ...feedingSpot(2) };
  assert.equal(koiTarget(0, 15.6, replacement).feeding, true);
});
check('Koi wake is absent when still and gets stronger at a moving turn without overshooting', () => {
  assert.equal(koiWakeStrength(0, 2), 0);
  assert.ok(koiWakeStrength(0.42, 0) > 0);
  assert.ok(koiWakeStrength(0.42, 0.7) > koiWakeStrength(0.42, 0));
  assert.equal(koiWakeStrength(0.42, -0.7), koiWakeStrength(0.42, 0.7));
  assert.ok(koiWakeStrength(20, 20) <= 0.46);
});
check('Tea pours only while the pot is lifted, then returns to rest with a full cup', () => {
  assert.deepEqual(teaPose(0), { lift: 0, tilt: 0, pouring: false, fill: 0 });
  let previousFill = 0;
  for (let age = 0; age < TEA_DURATION; age += 0.01) {
    const pose = teaPose(age);
    for (const value of [pose.lift, pose.tilt, pose.fill]) assert.ok(Number.isFinite(value) && value >= 0 && value <= 1);
    if (pose.pouring) { assert.ok(pose.lift > 0.99); assert.ok(pose.tilt > 0.99); }
    assert.ok(pose.fill >= previousFill);
    previousFill = pose.fill;
  }
  const end = teaPose(TEA_DURATION + 1);
  assert.equal(end.lift, 0); assert.equal(end.tilt, 0); assert.equal(end.pouring, false); assert.equal(end.fill, 1);
});
check('Tea surface effects begin at impact, stay inside the cup and fade to one wisp then none', () => {
  const clear = { steam: 0, secondWisp: 0, ripple: 0, rippleRadius: 0 };
  assert.deepEqual(teaSurfaceEffects(1.499, false), clear);
  const pouring = teaSurfaceEffects(1.8, false);
  assert.ok(pouring.steam > 0 && pouring.secondWisp > 0 && pouring.ripple > 0);
  for (let age = 1.5; age < 4; age += 0.025) {
    const { rippleRadius } = teaSurfaceEffects(age, false);
    assert.ok(rippleRadius < 0.0432 + teaPose(age).fill * 0.0106);
  }
  const cooling = teaSurfaceEffects(5, false);
  assert.ok(cooling.steam > 0);
  assert.equal(cooling.secondWisp, 0);
  assert.equal(cooling.ripple, 0);
  assert.ok(teaSurfaceEffects(12, false).steam < cooling.steam);
  assert.deepEqual(teaSurfaceEffects(15.21, false), clear);
  assert.deepEqual(teaSurfaceEffects(2, true), clear);
});
check('Every guided segment is walkable, including leaving the dojo and crossing the stream', () => {
  let previous = [0, 19];
  for (const stop of journey) for (const point of stop.path) {
    for (let i = 0; i <= 200; i++) {
      const x = previous[0] + (point[0] - previous[0]) * i / 200;
      const z = previous[1] + (point[1] - previous[1]) * i / 200;
      assert.equal(isBlocked(x, z, true), false, `${stop.title}: ${x}, ${z}`);
    }
    previous = point;
  }
});
check('Bridge lifts the visitor smoothly while stream banks and rails block falling in', () => {
  let previous = floorHeight(BRIDGE.x, BRIDGE.z - BRIDGE.halfLength - 0.1);
  for (let z = BRIDGE.z - BRIDGE.halfLength; z <= BRIDGE.z + BRIDGE.halfLength; z += 0.02) {
    assert.equal(isBlocked(BRIDGE.x, z, true), false);
    const y = floorHeight(BRIDGE.x, z);
    assert.ok(y >= 0.05 && y <= 0.57);
    assert.ok(Math.abs(y - previous) < 0.08);
    previous = y;
  }
  assert.equal(isBlocked(BRIDGE.x + BRIDGE.halfWidth, BRIDGE.z, true), true);
  assert.equal(isBlocked(-19, streamZ(-19), true), true);
  assert.equal(isBlocked(-19, streamZ(-19) + 1.4, true), false);
});
const ground = new Mesh(createGroundGeometry(), new MeshBasicMaterial());
ground.rotation.x = -Math.PI / 2; ground.position.y = GROUND_Y; ground.updateMatrixWorld();
const bed = new Mesh(createStreamGeometry(), new MeshBasicMaterial()); bed.updateMatrixWorld();
const water = new Mesh(createStreamGeometry(true), new MeshBasicMaterial()); water.updateMatrixWorld();
const cast = (mesh, x, z) => new Raycaster(new Vector3(x, 5, z), new Vector3(0, -1, 0)).intersectObject(mesh);
check('Stream has a real terrain opening with separated bed and water surfaces', () => {
  for (let x = STREAM.startX + 0.1; x < STREAM.endX - 0.1; x += 0.25) {
    const z = streamZ(x);
    assert.equal(cast(ground, x, z).length, 0);
    const bottom = cast(bed, x, z)[0], surface = cast(water, x, z)[0];
    assert.ok(bottom && surface);
    assert.ok(Math.abs(bottom.point.y - STREAM.bedY) < 0.001);
    assert.ok(Math.abs(surface.point.y - STREAM.waterY) < 0.001);
    assert.ok(surface.point.y - bottom.point.y > 0.4);
    assert.ok(cast(ground, x, z + STREAM.halfWidth + 0.1).length > 0);
  }
});
for (const mesh of [ground, bed, water]) { mesh.geometry.dispose(); mesh.material.dispose(); }
console.log(checked + ' living garden checks passed.');
