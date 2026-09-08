import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

async function moduleUrl(path, dependencies = {}) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  let { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
  });
  for (const [name, url] of Object.entries(dependencies)) {
    outputText = outputText.replaceAll(`'${name}'`, `'${url}'`);
  }
  return 'data:text/javascript;base64,' + Buffer.from(outputText).toString('base64');
}
const configUrl = await moduleUrl('../src/experience/config.ts');
const { POND, SAKURA, RETREAT, STREAM, streamZ } = await import(configUrl);
const audio = await import(await moduleUrl('../src/experience/audio.ts', { './config': configUrl }));

let checked = 0;
async function check(name, run) {
  await run();
  console.log('PASS ' + name);
  checked++;
}
await check('Each location has its own sound; distant parts of the garden are quiet', () => {
  assert.deepEqual(audio.ambientLevelsAt(SAKURA.x, SAKURA.z), { wind: 1, water: 0, flute: 0 });
  assert.deepEqual(audio.ambientLevelsAt(POND.x, POND.z), { wind: 0, water: 1, flute: 0 });
  assert.deepEqual(audio.ambientLevelsAt(0, -20), { wind: 0, water: 0, flute: 0 });
});
await check('Sounds fade continuously as the visitor moves away', () => {
  for (const [name, origin] of [['wind', SAKURA], ['water', POND]]) {
    let previous = 1;
    for (let distance = 0; distance <= 25; distance += 0.05) {
      const level = audio.ambientLevelsAt(origin.x + distance, origin.z)[name];
      assert.ok(level >= 0 && level <= previous + 1e-10);
      assert.ok(previous - level < 0.01, 'no sudden volume step');
      previous = level;
    }
    assert.equal(previous, 0);
  }
});
await check('Water can be heard from outside the pond collision boundary', () => {
  assert.ok(audio.ambientLevelsAt(POND.x + POND.rx + 0.5, POND.z).water > 0.95);
});

// A small AudioContext stand-in checks graph lifecycle and envelopes, not perceived sound quality.
class Param {
  value = 0;
  targets = [];
  setTargetAtTime(value, time, duration) { this.targets.push({ value, time, duration }); }
  setValueAtTime(value) { this.value = value; }
  exponentialRampToValueAtTime(value) { this.value = value; }
}
class Node {
  gain = new Param();
  frequency = new Param();
  playbackRate = new Param();
  connected = [];
  starts = 0;
  stops = 0;
  connect(node) { this.connected.push(node); return node; }
  disconnect() { this.connected = []; }
  start() { this.starts++; }
  stop() { this.stops++; }
}
const contexts = [];
class TestAudioContext {
  state = 'suspended';
  sampleRate = 8000;
  currentTime = 1;
  destination = new Node();
  gains = [];
  sources = [];
  oscillators = [];
  constructor() { contexts.push(this); }
  createGain() { const n = new Node(); this.gains.push(n); return n; }
  createBiquadFilter() { return new Node(); }
  createBufferSource() { const n = new Node(); this.sources.push(n); return n; }
  createOscillator() { const n = new Node(); this.oscillators.push(n); return n; }
  createBuffer(channels, size) {
    assert.equal(channels, 1);
    const samples = new Float32Array(size);
    return { getChannelData: () => samples };
  }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  async close() { this.state = 'closed'; }
}
globalThis.AudioContext = TestAudioContext;

await check('Audio is created only when enabled, with four reusable loops', async () => {
  audio.updateAmbience(10, 7);
  audio.ringBell();
  await audio.enableSound(false);
  assert.equal(contexts.length, 0);
  await audio.enableSound(true);
  await audio.enableSound(true);
  assert.equal(contexts.length, 1);
  assert.equal(contexts[0].sources.length, 4);
  for (const source of contexts[0].sources) {
    assert.equal(source.loop, true);
    assert.equal(source.starts, 1);
    const samples = source.buffer.getChannelData(0);
    assert.ok(samples.every(Number.isFinite));
    assert.ok(samples.every(value => Math.abs(value) <= 1));
    assert.ok(samples.some(value => Math.abs(value) > 0.01));
    assert.equal(Math.abs(samples[0]), 0);
    assert.equal(Math.abs(samples.at(-1)), 0);
  }
});
await check('The audio graph follows proximity and ramps volume instead of stepping', () => {
  const [, wind, water] = contexts[0].gains;
  audio.updateAmbience(SAKURA.x, SAKURA.z);
  assert.ok(wind.gain.targets.at(-1).value > 0);
  assert.equal(water.gain.targets.at(-1).value, 0);
  audio.updateAmbience(POND.x, POND.z);
  assert.equal(wind.gain.targets.at(-1).value, 0);
  assert.ok(water.gain.targets.at(-1).value > 0);
  assert.ok(water.gain.targets.at(-1).duration > 0);
});
await check('Mute stops playback and bell creation; unmute reuses the same context', async () => {
  const ctx = contexts[0];
  await audio.enableSound(false);
  assert.equal(ctx.state, 'suspended');
  audio.ringBell();
  assert.equal(ctx.oscillators.length, 0);
  const targets = ctx.gains[1].gain.targets.length;
  audio.updateAmbience(SAKURA.x, SAKURA.z);
  assert.equal(ctx.gains[1].gain.targets.length, targets);
  await audio.enableSound(true);
  assert.equal(contexts.length, 1);
  audio.ringBell();
  assert.equal(ctx.oscillators.length, 4);
});

await check('Theme volume is global and flute fades toward the tea garden', () => {
  const [, , , theme, flute] = contexts[0].gains;
  audio.updateAmbience(RETREAT.x, RETREAT.z, 0.2, 0.7);
  assert.equal(theme.gain.targets.at(-1).value, 0.2);
  assert.equal(flute.gain.targets.at(-1).value, 0.7);
  audio.updateAmbience(0, -20, 0.2, 0.7);
  assert.equal(theme.gain.targets.at(-1).value, 0.2);
  assert.equal(flute.gain.targets.at(-1).value, 0);
  audio.updateAmbience(RETREAT.x, RETREAT.z, 0, 0);
  assert.equal(theme.gain.targets.at(-1).value, 0);
  assert.equal(flute.gain.targets.at(-1).value, 0);
});
await check('The new stream has audible water on both banks', () => {
  for (const x of [STREAM.startX + 1, STREAM.endX - 1])
    for (const side of [-1, 1]) assert.ok(audio.ambientLevelsAt(x, streamZ(x) + side * 1.4).water > 0.95);
});
await check('Door reversal replaces its sound and muting cancels pending effects', async () => {
  const ctx = contexts[0];
  audio.slideDoors(true);
  const opening = ctx.sources.at(-1);
  audio.slideDoors(false);
  const closing = ctx.sources.at(-1);
  assert.equal(opening.stops, 1);
  assert.equal(opening.buffer, closing.buffer);
  assert.notEqual(opening.playbackRate.value, closing.playbackRate.value);
  audio.pourTeaSound();
  const pour = ctx.sources.at(-1);
  await audio.enableSound(false);
  assert.equal(closing.stops, 1);
  assert.equal(pour.stops, 1);
  const count = ctx.sources.length;
  audio.slideDoors(true); audio.pourTeaSound();
  assert.equal(ctx.sources.length, count);
  await audio.enableSound(true);
});
await check('Unmount releases all loops and allows a fresh mount', async () => {
  const ctx = contexts[0];
  audio.disposeAudio();
  audio.disposeAudio();
  assert.equal(ctx.state, 'closed');
  for (const source of ctx.sources) {
    assert.equal(source.stops, 1);
    assert.equal(source.connected.length, 0);
  }
  await audio.enableSound(true);
  assert.equal(contexts.length, 2);
  assert.equal(contexts[1].sources.length, 4);
  audio.disposeAudio();
});
console.log(checked + ' ambience checks passed.');
