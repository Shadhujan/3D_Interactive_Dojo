import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

// Exercise visitor routes and collisions without adding a test framework.
const source = await readFile(new URL('../src/experience/config.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
});
const { views, isBlocked, floorHeight, WORLD_RADIUS } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64')
);
let checked = 0;
function check(name, run) {
  run();
  checked++;
  console.log('PASS ' + name);
}
check('Every destination spawns on walkable ground', () => {
  for (const [name, { spawn }] of Object.entries(views)) {
    assert.equal(isBlocked(spawn[0], spawn[2], true), false, name);
    assert.ok(Math.abs(spawn[1] - floorHeight(spawn[0], spawn[2]) - 1.7) < 0.001, name);
  }
});
check('Open doors allow the full garden-to-interior route', () => {
  for (let z = 19; z >= -3; z -= 0.1) assert.equal(isBlocked(0, z, true), false, 'z=' + z);
});
check('Closed doors block entry', () => assert.equal(isBlocked(0, 5, false), true));
check('Side and back walls block crossing', () => {
  for (const [x, z] of [
    [6, 0],
    [-6, 0],
    [0, -5],
    [-4, 5],
    [4, 5],
  ])
    assert.equal(isBlocked(x, z, true), true);
});
check('Pond collision follows the visible elliptical shore', () => {
  assert.equal(isBlocked(-11, 3, true), true);
  assert.equal(isBlocked(-7, 3, true), true);
  assert.equal(isBlocked(-11, 6.8, true), false);
});
check('Bonsai stand blocks walking while its nearby garden path stays open', () => {
  assert.equal(isBlocked(-3.6, 7.35, true), true);
  for (const [x, z] of [[-2.7, 8.8], [-3.55, 8.48], [-4.4, 8.18]]) {
    assert.equal(isBlocked(x, z, true), false, `path ${x}, ${z}`);
  }
});
check('Both sides of a wall remain accessible', () => {
  assert.equal(isBlocked(5.4, 0, true), false);
  assert.equal(isBlocked(6.7, 0, true), false);
});
check('World edge includes the player radius', () => {
  assert.equal(isBlocked(WORLD_RADIUS, 0, true), true);
  assert.equal(isBlocked(WORLD_RADIUS - 0.5, 0, true), false);
});
check('Entrance ramp meets the porch without an abrupt full-height step', () => {
  assert.equal(floorHeight(0, 7.5), 0);
  assert.ok(floorHeight(0, 6.7) > 0 && floorHeight(0, 6.7) < 0.52);
  assert.equal(floorHeight(0, 5.8), 0.52);
});
console.log(checked + ' navigation checks passed.');
