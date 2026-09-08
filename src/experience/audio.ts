import { POND, SAKURA, RETREAT, STREAM, streamZ } from './config';

let context: AudioContext | null = null;
let master: GainNode | null = null;
let windGain: GainNode | null = null;
let waterGain: GainNode | null = null;
let themeGain: GainNode | null = null;
let fluteGain: GainNode | null = null;
const effects = new Map<AudioScheduledSourceNode, AudioNode[]>();
let doorEffect: AudioBufferSourceNode | null = null;
let slideBuffer: AudioBuffer | null = null;
let pourBuffer: AudioBuffer | null = null;
const sources: AudioBufferSourceNode[] = [];
const nodes: AudioNode[] = [];

function proximity(distance: number, near: number, far: number): number {
  const t = Math.max(0, Math.min(1, (distance - near) / (far - near)));
  return 1 - t * t * (3 - 2 * t);
}

export function ambientLevelsAt(x: number, z: number) {
  return {
    wind: proximity(Math.hypot(x - SAKURA.x, z - SAKURA.z), 2.5, 12),
    water: Math.max(
      proximity(Math.hypot(x - POND.x, z - POND.z), Math.max(POND.rx, POND.rz) + 1.5, 16),
      proximity(Math.hypot(x - Math.max(STREAM.startX, Math.min(STREAM.endX, x)), z - streamZ(Math.max(STREAM.startX, Math.min(STREAM.endX, x)))), 1.2, 5),
    ),
    flute: proximity(Math.hypot(x - RETREAT.x, z - RETREAT.z), 4.5, 16),
  };
}

function createAmbience(ctx: AudioContext, kind: 'wind' | 'water'): GainNode {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 12, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < samples.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + white * 0.04) / 1.04;
    samples[i] = kind === 'wind' ? brown * 2.4 + white * 0.035 : brown * 1.25 + white * 0.08;
  }
  if (kind === 'water') {
    // Short, falling-pitch droplets over a quiet bed of flowing water.
    for (let time = 0.15; time < 11.7; time += 0.16 + Math.random() * 0.3) {
      const start = Math.floor(time * ctx.sampleRate);
      const duration = 0.06 + Math.random() * 0.1;
      const pitch = 750 + Math.random() * 1400;
      for (let i = 0; i < duration * ctx.sampleRate; i++) {
        const t = i / ctx.sampleRate;
        const envelope = Math.sin(Math.PI * t / duration) * Math.exp(-28 * t);
        samples[start + i] += Math.sin(2 * Math.PI * pitch * (t - 1.8 * t * t)) * envelope * 0.18;
      }
    }
  }
  // Soft-limit rare noise peaks, then bring loop edges to zero to avoid clicks.
  for (let i = 0; i < samples.length; i++) samples[i] = Math.tanh(samples[i]);
  const fadeSamples = Math.floor(ctx.sampleRate * 0.025);
  for (let i = 0; i < fadeSamples; i++) {
    samples[i] *= i / fadeSamples;
    samples[samples.length - 1 - i] *= i / fadeSamples;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = kind === 'wind' ? 1500 : 3000;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(master!);
  sources.push(source);
  nodes.push(filter, gain);
  source.start();
  return gain;
}

export async function enableSound(enabled: boolean): Promise<void> {
  if (!enabled) {
    stopEffects();
    if (context) await context.suspend();
    return;
  }
  if (!context || context.state === 'closed') {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.32;
    master.connect(context.destination);
    windGain = createAmbience(context, 'wind');
    waterGain = createAmbience(context, 'water');
    themeGain = createMusic(context, 'theme');
    fluteGain = createMusic(context, 'flute');
  }
  await context.resume();
}

export function updateAmbience(x: number, z: number, themeVolume = 0.35, fluteVolume = 0.65): void {
  if (!context || context.state !== 'running' || !windGain || !waterGain) return;
  const { wind, water, flute } = ambientLevelsAt(x, z);
  const now = context.currentTime;
  const gust = 0.65 + Math.sin(now * 0.65) * 0.17 + Math.sin(now * 0.21) * 0.1;
  windGain.gain.setTargetAtTime(wind * gust, now, 0.2);
  waterGain.gain.setTargetAtTime(water * 0.8, now, 0.2);
  themeGain?.gain.setTargetAtTime(Math.max(0, Math.min(1, themeVolume)), now, 0.5);
  fluteGain?.gain.setTargetAtTime(flute * Math.max(0, Math.min(1, fluteVolume)), now, 0.5);
}

export function ringBell() {
  if (!context || !master || context.state !== 'running') return;
  const now = context.currentTime;
  [220, 447, 611, 903].forEach((frequency, i) => {
    const oscillator = context!.createOscillator(),
      envelope = context!.createGain();
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.001, now);
    envelope.gain.exponentialRampToValueAtTime(0.35 / (i + 1), now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + 4);
    oscillator.connect(envelope).connect(master!);
    trackEffect(oscillator, [envelope]);
    oscillator.start();
    oscillator.stop(now + 4.1);
  });
}
export function disposeAudio() {
  stopEffects();
  for (const source of sources.splice(0)) {
    source.stop();
    source.disconnect();
  }
  for (const node of nodes.splice(0)) node.disconnect();
  master?.disconnect();
  if (context && context.state !== 'closed') void context.close();
  windGain = waterGain = themeGain = fluteGain = null;
  slideBuffer = pourBuffer = null;
  master = null;
  context = null;
}

// Original sparse pentatonic phrases, synthesized locally; no remote audio or timers.
function createMusic(ctx: AudioContext, kind: 'theme' | 'flute') {
  const duration = 48;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  const notes = kind === 'theme'
    ? Array.from({ length: 6 }, (_, i) => ({ at: i * 8, length: 8, hz: [146.83, 174.61, 130.81, 146.83, 196, 146.83][i] }))
    : [0.8, 3.2, 6.7, 11.5, 15.2, 22, 25.1, 29.5, 34.5, 39.8, 43].map((at, i) => ({ at, length: i % 3 === 0 ? 3.1 : 2, hz: [587.33, 523.25, 440, 392, 440, 587.33, 698.46, 587.33, 523.25, 440, 293.66][i] }));
  for (const note of notes) {
    const start = Math.floor(note.at * ctx.sampleRate);
    for (let i = 0; i < note.length * ctx.sampleRate && start + i < samples.length; i++) {
      const t = i / ctx.sampleRate;
      const envelope = Math.sin(Math.PI * t / note.length) ** 2;
      const phase = 2 * Math.PI * note.hz * t;
      const tone = kind === 'theme'
        ? (Math.sin(phase) + 0.35 * Math.sin(phase * 1.5) + 0.22 * Math.sin(phase * 2.003)) * 0.13
        : (Math.sin(phase + 0.08 * Math.sin(t * 31)) + 0.15 * Math.sin(phase * 2) + (Math.random() * 2 - 1) * 0.025) * 0.26;
      samples[start + i] += envelope * tone;
      // A few quiet echoes keep the flute spacious without an unbounded feedback graph.
      if (kind === 'flute') for (let echo = 1; echo <= 3; echo++) {
        const at = start + i + Math.floor(echo * 0.29 * ctx.sampleRate);
        if (at < samples.length) samples[at] += envelope * tone * 0.24 ** echo;
      }
    }
  }
  samples[0] = samples[samples.length - 1] = 0;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(gain).connect(master!);
  sources.push(source); nodes.push(gain); source.start();
  return gain;
}

function trackEffect(source: AudioScheduledSourceNode, connected: AudioNode[]) {
  effects.set(source, connected);
  source.onended = () => {
    source.disconnect();
    for (const node of connected) node.disconnect();
    effects.delete(source);
    if (source === doorEffect) doorEffect = null;
  };
}
function stopEffects() {
  for (const [source, connected] of effects) {
    source.onended = null;
    source.stop(); source.disconnect();
    for (const node of connected) node.disconnect();
  }
  effects.clear(); doorEffect = null;
}
function effectBuffer(ctx: AudioContext, kind: 'slide' | 'pour') {
  const duration = kind === 'slide' ? 0.85 : 1.7;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate, white = Math.random() * 2 - 1;
    brown = (brown + white * 0.09) / 1.09;
    const envelope = Math.sin(Math.PI * t / duration) ** 0.7;
    samples[i] = kind === 'slide'
      ? envelope * (brown * 0.65 + white * 0.06) * (0.7 + 0.3 * Math.sin(t * 83))
      : envelope * (brown * 0.4 + white * 0.07 + Math.sin(2 * Math.PI * (950 * t - 150 * t * t)) * 0.02);
    if (kind === 'slide' && t > duration - 0.1) samples[i] += Math.sin((t - duration + 0.1) * 2 * Math.PI * 190) * Math.exp(-(t - duration + 0.1) * 70) * 0.13;
  }
  samples[0] = samples[samples.length - 1] = 0;
  return buffer;
}
export function slideDoors(opening: boolean) {
  if (!context || !master || context.state !== 'running') return;
  // Reversing the doors replaces the previous scrape instead of stacking sounds.
  if (doorEffect) { doorEffect.stop(); doorEffect.disconnect(); effects.delete(doorEffect); }
  slideBuffer ??= effectBuffer(context, 'slide');
  const source = context.createBufferSource();
  source.buffer = slideBuffer;
  source.playbackRate.value = opening ? 1 : 0.94;
  source.connect(master); trackEffect(source, []); doorEffect = source;
  source.start();
}
export function pourTeaSound() {
  if (!context || !master || context.state !== 'running') return;
  pourBuffer ??= effectBuffer(context, 'pour');
  const source = context.createBufferSource();
  source.buffer = pourBuffer; source.connect(master); trackEffect(source, []);
  source.start(context.currentTime + 1.5);
}
