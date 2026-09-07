import { POND, SAKURA } from './config';

let context: AudioContext | null = null;
let master: GainNode | null = null;
let windGain: GainNode | null = null;
let waterGain: GainNode | null = null;
const sources: AudioBufferSourceNode[] = [];
const nodes: AudioNode[] = [];

function proximity(distance: number, near: number, far: number): number {
  const t = Math.max(0, Math.min(1, (distance - near) / (far - near)));
  return 1 - t * t * (3 - 2 * t);
}

export function ambientLevelsAt(x: number, z: number) {
  return {
    wind: proximity(Math.hypot(x - SAKURA.x, z - SAKURA.z), 2.5, 12),
    water: proximity(Math.hypot(x - POND.x, z - POND.z), Math.max(POND.rx, POND.rz) + 1.5, 16),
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
  }
  await context.resume();
}

export function updateAmbience(x: number, z: number): void {
  if (!context || context.state !== 'running' || !windGain || !waterGain) return;
  const { wind, water } = ambientLevelsAt(x, z);
  const now = context.currentTime;
  const gust = 0.65 + Math.sin(now * 0.65) * 0.17 + Math.sin(now * 0.21) * 0.1;
  windGain.gain.setTargetAtTime(wind * gust, now, 0.2);
  waterGain.gain.setTargetAtTime(water * 0.8, now, 0.2);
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
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start();
    oscillator.stop(now + 4.1);
  });
}
export function disposeAudio() {
  for (const source of sources.splice(0)) {
    source.stop();
    source.disconnect();
  }
  for (const node of nodes.splice(0)) node.disconnect();
  master?.disconnect();
  if (context && context.state !== 'closed') void context.close();
  windGain = waterGain = null;
  master = null;
  context = null;
}
