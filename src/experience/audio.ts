let context: AudioContext | null = null;
let ambience: AudioBufferSourceNode | null = null;
let master: GainNode | null = null;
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
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < samples.length; i++) {
      last = (last + (Math.random() * 2 - 1) * 0.018) / 1.025;
      samples[i] = last * 0.5;
    }
    ambience = context.createBufferSource();
    ambience.buffer = buffer;
    ambience.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;
    ambience.connect(filter).connect(master);
    ambience.start();
  }
  await context.resume();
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
  ambience?.stop();
  void context?.close();
  ambience = null;
  master = null;
  context = null;
}
