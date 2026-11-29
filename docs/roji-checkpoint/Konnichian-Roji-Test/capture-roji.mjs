import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const app = process.argv[2] ?? 'http://127.0.0.1:4176/roji-test.html';
const out = process.argv[3] ?? new URL('./Evidence/', import.meta.url);
const chrome = process.env.DOJO_CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 49164;
const requestedSoftware = process.env.DOJO_SOFTWARE === '1';
const profile = await mkdtemp(join(tmpdir(), 'roji-browser-'));
const evidence = typeof out === 'string' ? out : decodeURIComponent(out.pathname.replace(/^\/(?=[A-Za-z]:)/, ''));
await mkdir(evidence, { recursive: true });
const args = [
  '--headless=new', '--no-first-run', '--disable-background-networking',
  '--disable-extensions', '--disable-sync', '--enable-unsafe-swiftshader',
  '--no-default-browser-check', '--remote-debugging-port=' + port, '--user-data-dir=' + profile,
];
if (requestedSoftware) args.push('--use-angle=swiftshader');
const browser = spawn(chrome, [...args, 'about:blank'], { windowsHide: true, stdio: 'ignore' });

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const errors = [];
const responses = [];
let ws;
let commandId = 0;
const pending = new Map();
function call(method, params = {}) {
  const id = ++commandId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Browser command timed out: ' + method));
    }, 60000);
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function waitFor(fn, detail, max = 30000) {
  const end = Date.now() + max;
  let lastError;
  while (Date.now() < end) {
    try {
      const result = await fn();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await pause(100);
  }
  throw new Error('Timed out waiting for ' + detail + (lastError ? ': ' + lastError.message : ''));
}
async function evaluate(fn, ...args) {
  const result = await call('Runtime.evaluate', {
    expression: '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')',
    userGesture: true, awaitPromise: true, returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  }
  return result.result.value;
}
async function connect() {
  const page = await waitFor(async () => {
    const reply = await fetch('http://127.0.0.1:' + port + '/json/list');
    return (await reply.json()).find((target) => target.type === 'page');
  }, 'Chrome debugging target');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const response = pending.get(message.id);
    if (response) {
      pending.delete(message.id);
      clearTimeout(response.timer);
      if (message.error) response.reject(new Error(message.error.message));
      else response.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      const messageText = message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ').slice(0, 1600);
      if (!errors.includes(messageText)) errors.push(messageText);
    }
    if (message.method === 'Network.responseReceived') {
      const { url, status } = message.params.response;
      if (url.endsWith('.glb') || status >= 400) responses.push({ url, status });
    }
  };
  for (const domain of ['Page', 'Runtime', 'Network']) await call(domain + '.enable');
  await call('Emulation.setFocusEmulationEnabled', { enabled: true });
}

async function button(label) {
  return waitFor(() => evaluate((label) => {
    const e = [...document.querySelectorAll('button')].find((item) =>
      item.getAttribute('aria-label') === label || item.textContent.trim() === label);
    if (!e || e.disabled || e.getClientRects().length === 0) return null;
    const box = e.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }, label), label);
}
async function mouse(type, point) {
  await call('Input.dispatchMouseEvent', { type, button: 'left', clickCount: 1, ...point });
}
async function touch(type, point) {
  await call('Input.dispatchTouchEvent', {
    type, touchPoints: point ? [{ id: 1, ...point }] : [],
  });
}
async function click(label, mobile) {
  const point = await button(label);
  if (mobile) {
    await touch('touchStart', point);
    await touch('touchEnd');
  } else {
    await mouse('mousePressed', point);
    await mouse('mouseReleased', point);
  }
}
async function key(code, pressed) {
  const generic = code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
  const windows = code.startsWith('Key') ? generic.toUpperCase().charCodeAt(0) :
    { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Escape: 27, ShiftLeft: 16 }[code];
  await call('Input.dispatchKeyEvent', {
    type: pressed ? 'keyDown' : 'keyUp', code, key: code === 'ShiftLeft' ? 'Shift' : generic,
    windowsVirtualKeyCode: windows, nativeVirtualKeyCode: windows,
    modifiers: code === 'ShiftLeft' && pressed ? 8 : 0,
  });
}
async function open(mobile) {
  const viewport = { width: mobile ? 390 : 1200, height: mobile ? 844 : 800, deviceScaleFactor: 1, mobile };
  await call('Emulation.setDeviceMetricsOverride', viewport);
  await call('Emulation.setTouchEmulationEnabled', { enabled: mobile, ...(mobile ? { maxTouchPoints: 2 } : {}) });
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  const started = Date.now();
  await call('Page.navigate', { url: app + '?evidence=1' });
  await waitFor(() => evaluate(() => document.querySelector('[data-roji-ready="true"]') &&
    window.__rojiEvidence?.frame?.calls > 0), mobile ? 'mobile garden' : 'desktop garden', 90000);
  const readyMs = Date.now() - started;
  const environment = await evaluate(() => {
    const entry = performance.getEntriesByType('resource').find((item) => item.name.endsWith('/Roji-Walk-v3.glb'));
    return {
      viewport: [innerWidth, innerHeight], canvas: [document.querySelector('canvas').width, document.querySelector('canvas').height],
      coarsePointer: matchMedia('(pointer: coarse)').matches, renderer: window.__rojiEvidence.renderer,
      asset: entry ? { url: entry.name, durationMs: entry.duration, transferBytes: entry.transferSize } : null,
    };
  });
  return { readyMs, ...environment };
}
async function screenshot(name) {
  await evaluate(() => {
    const probe = window.__rojiEvidence;
    probe.png = undefined;
    probe.sampledColors = undefined;
    probe.snap = true;
  });
  const shot = await waitFor(() => evaluate(() => {
    const probe = window.__rojiEvidence;
    return probe.png ? { png: probe.png, colors: probe.sampledColors } : null;
  }), 'rendered canvas PNG');
  if (shot.colors < 16) throw new Error(name + ' captured a blank browser frame.');
  await writeFile(join(evidence, name + '.png'), Buffer.from(shot.png.split(',')[1], 'base64'));
}
async function begin(video) {
  await evaluate((video) => {
    const probe = window.__rojiEvidence;
    probe.series = [];
    if (!video) return;
    const stage = document.createElement('canvas');
    stage.width = 960;
    stage.height = 640;
    const context = stage.getContext('2d');
    const stream = stage.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const codec = ['video/webm;codecs=vp8', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type));
    if (!codec) throw new Error('WebM recording is unavailable.');
    const recorder = new MediaRecorder(stream, { mimeType: codec, videoBitsPerSecond: 4800000 });
    const chunks = [];
    const bytes = new Promise((resolve, reject) => {
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onstop = () => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(new Blob(chunks, { type: codec }));
      };
    });
    probe.recording = { recorder, bytes };
    probe.capture = { context, track, nextFrame: 0, frames: 0 };
    recorder.start();
  }, video);
  return Date.now();
}
async function end(name, started, video) {
  const data = await evaluate(async (video) => {
    const probe = window.__rojiEvidence;
    const frames = probe.series;
    probe.series = undefined;
    if (!video) return { frames };
    const capturedFrames = probe.capture.frames;
    probe.capture = undefined;
    probe.recording.recorder.stop();
    const video64 = await probe.recording.bytes;
    return { frames, video64, capturedFrames };
  }, video);
  const durationSec = (Date.now() - started) / 1000;
  if (video) await writeFile(join(evidence, name + '.webm'), Buffer.from(data.video64, 'base64'));
  const values = data.frames.slice(2);
  const dts = values.map((f) => f.dt).sort((a, b) => a - b);
  const maxStep = values.slice(1).reduce((max, f, i) => Math.max(max, Math.abs(f.player[1] - values[i].player[1])), 0);
  return {
    durationSec, frames: values.length, capturedVideoFrames: data.capturedFrames ?? null,
    meanFps: values.length ? 1 / (dts.reduce((a, d) => a + d, 0) / dts.length) : null,
    p95FrameMs: dts.length ? dts[Math.floor((dts.length - 1) * .95)] * 1000 : null,
    maxDrawCalls: Math.max(0, ...values.map((f) => f.calls)),
    maxTriangles: Math.max(0, ...values.map((f) => f.tris)),
    maxWalkingHeightStepM: maxStep,
    foliageVisibilitySignatures: [...new Set(values.map((f) => f.visibleMeshes.join('|')))],
    track: values.filter((_, i) => i % Math.max(1, Math.round(values.length / 34)) === 0)
      .map(({ player, camera, calls, tris }) => ({ player, camera, calls, tris })),
  };
}

const frame = () => evaluate(() => window.__rojiEvidence.frame);
const targets = [
  [5.55, -2.48], [4.7, -1.9], [3.81, -1.45], [2.3, -1.28], [1.02, -.91], [-.24, -.52],
  [-1.51, -.18], [-2.27, .13], [-2.78, .29], [-3.62, .78], [-4.75, 1.35], [-5.30, 1.57],
];
function centerAt(z) {
  const i = targets.findIndex((p) => z >= p[0]);
  if (i < 0) return targets.at(-1)[1];
  if (i === 0) return targets[0][1];
  const [z1, x1] = targets[i - 1], [z2, x2] = targets[i];
  return x1 + (x2 - x1) * (z - z1) / (z2 - z1);
}
async function engageDesktop() {
  const point = { x: 660, y: 470 };
  await mouse('mousePressed', point);
  await pause(420);
  const locked = await evaluate(() => document.pointerLockElement === document.querySelector('canvas'));
  if (locked) await mouse('mouseReleased', point);
  return { point, locked };
}
async function releaseDesktop({ point, locked }) {
  if (!locked) await mouse('mouseReleased', point);
  await evaluate(() => document.exitPointerLock());
  await pause(180);
}
async function desktopWalk(mode) {
  await click(mode === 'daylight' ? 'Daylight' : 'Dusk', false);
  await click('Reset view', false);
  const start = await waitFor(async () => {
    const current = await frame();
    return Math.abs(current.camera[2] - 5.55) < .005 ? current : null;
  }, 'reference position');
  if (mode === 'daylight') await screenshot('daylight-matched');
  else await screenshot('dusk-matched');
  const engaged = await engageDesktop();
  const record = await begin(true);
  await pause(300);
  const forward = mode === 'daylight' ? 'KeyW' : 'ArrowUp';
  let at = start, lookedIntoPath = false;
  async function walkTo(z) {
    await key(forward, true);
    let side = null;
    const endBy = Date.now() + 32000;
    while (at.player[2] > z && Date.now() < endBy) {
      await pause(120);
      at = await frame();
      if (!lookedIntoPath && at.player[2] < -.2) {
        lookedIntoPath = true;
        await call('Input.dispatchMouseEvent', {
          type: 'mouseMoved', x: engaged.point.x + 20, y: engaged.point.y + 91,
          buttons: engaged.locked ? 0 : 1,
        });
      }
      const offset = at.player[0] - centerAt(at.player[2] - .15);
      const next = offset < -.27 ? 'KeyD' : offset > .22 ? 'KeyA' : null;
      if (next === side) continue;
      if (side) await key(side, false);
      if (next) await key(next, true);
      side = next;
    }
    if (side) await key(side, false);
    await key(forward, false);
    at = await frame();
  }
  await walkTo(-4.92);
  await pause(420);
  await screenshot(mode + '-bend');
  const walkthroughEnd = (await frame()).player;
  const stats = await end(mode + '-walkthrough', record, true);
  await walkTo(-5.16);
  await key(forward, true);
  await pause(590);
  const beforeBarrier = await frame();
  await pause(740);
  const afterBarrier = await frame();
  await key(forward, false);
  await key('KeyD', true);
  await pause(1200);
  const shoulder = await frame();
  await pause(680);
  const shoulderHeld = await frame();
  await key('KeyD', false);
  await key('KeyS', true);
  await pause(900);
  const reversed = await frame();
  await key('KeyS', false);
  await releaseDesktop(engaged);
  return {
    mode, nativeInput: forward, pointerLocked: engaged.locked, start, walkthroughEnd,
    reachedBend: afterBarrier.player[2] < -5.16,
    collision: {
      capHeldM: Math.abs(afterBarrier.player[2] - beforeBarrier.player[2]),
      end: afterBarrier.player, shoulder: shoulder.player, shoulderHeld: shoulderHeld.player,
      shoulderHeldDeltaM: Math.hypot(shoulderHeld.player[0] - shoulder.player[0], shoulderHeld.player[2] - shoulder.player[2]),
      reversed: reversed.player,
    },
    performance: stats,
  };
}

async function mobileWalk(mode) {
  await click(mode === 'daylight' ? 'Daylight' : 'Dusk', true);
  await click('Reset view', true);
  await waitFor(async () => Math.abs((await frame()).camera[2] - 5.55) < .01, 'mobile reset');
  const start = await frame();
  const record = await begin(false);
  let pos = start.player;
  let held = '';
  const endBy = Date.now() + 11000;
  while (pos[2] > 2.2 && Date.now() < endBy) {
    const xOffset = pos[0] - centerAt(pos[2] - .10);
    const next = xOffset < -.43 ? 'Move right' : xOffset > .35 ? 'Move left' : 'Move forward';
    if (next !== held) {
      if (held) await touch('touchEnd');
      await touch('touchStart', await button(next));
      held = next;
    }
    await pause(210);
    pos = (await frame()).player;
  }
  if (held) await touch('touchEnd');
  const stats = await end(mode, record, false);
  await touch('touchStart', await button('Move right'));
  await pause(1200);
  const shoulder = (await frame()).player;
  await pause(660);
  const shoulderHeld = (await frame()).player;
  await touch('touchEnd');
  const beforeDrag = await frame();
  await touch('touchStart', { x: 275, y: 368 });
  await touch('touchMove', { x: 323, y: 385 });
  await touch('touchEnd');
  await pause(250);
  const afterDrag = await frame();
  await screenshot('mobile-' + mode);
  return {
    mode, start: start.player, end: pos, walkDistanceZ: start.player[2] - pos[2],
    nativeTouchLookChanged: beforeDrag.direction.some((n, i) => Math.abs(n - afterDrag.direction[i]) > .01),
    shoulder, shoulderHeld,
    shoulderHeldDeltaM: Math.hypot(shoulderHeld[0] - shoulder[0], shoulderHeld[2] - shoulder[2]),
    performance: stats,
  };
}

let report = { url: app, errors, responses };
try {
  await connect();
  report.browser = await call('Browser.getVersion');
  report.desktop = { environment: await open(false), walks: [] };
  const modes = process.env.DOJO_DAY_LAST === '1' ? ['dusk', 'daylight'] : ['daylight', 'dusk'];
  for (const mode of modes) {
    const walk = await desktopWalk(mode);
    report.desktop.walks.push(walk);
    console.log('Desktop ' + mode, walk.reachedBend, walk.performance.meanFps, walk.collision);
  }
  if (process.env.DOJO_DESKTOP_ONLY !== '1') {
    report.mobileEmulated = { environment: await open(true), walks: [] };
    for (const mode of ['daylight', 'dusk']) {
      const walk = await mobileWalk(mode);
      report.mobileEmulated.walks.push(walk);
      console.log('Mobile ' + mode, walk.walkDistanceZ, walk.performance.meanFps, walk.nativeTouchLookChanged);
    }
  }
  const desktopPass = report.desktop.walks.every((walk) => walk.reachedBend &&
    walk.collision.capHeldM < .08 && walk.collision.shoulderHeldDeltaM < .18 &&
    walk.collision.reversed[2] > walk.collision.end[2] + .6);
  const mobilePass = !report.mobileEmulated || report.mobileEmulated.walks.every((walk) =>
    walk.walkDistanceZ > 2 && walk.nativeTouchLookChanged && walk.shoulderHeldDeltaM < .2);
  if (!desktopPass || !mobilePass || errors.length || responses.some(({ status }) => status >= 400)) process.exitCode = 1;
} catch (error) {
  report.failure = error.message;
  console.error(error);
  process.exitCode = 1;
} finally {
  await writeFile(join(evidence, 'browser-checks.json'), JSON.stringify(report, null, 2));
  ws?.close();
  browser.kill();
  await pause(300);
}
