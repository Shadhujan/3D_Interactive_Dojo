import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

export const palette = {
  wood: '#71503b',
  trim: '#38322e',
  cedar: '#a37b53',
  paper: '#e8dcc3',
  roof: '#3c5456',
  moss: '#53674c',
  stone: '#8c9288',
};
export const random = (seed: number) => {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const textureCache = new Map<string, CanvasTexture>();
type Surface = 'wood' | 'tatami' | 'scroll' | 'ground' | 'cedar' | 'stone' | 'gravel' | 'paper' | 'tile' | 'upright-cedar';
const patina: Partial<Record<Surface, { rgb: [number, number, number]; scale: number }>> = {
  ground: { rgb: [111, 126, 92], scale: 0.19 },
  cedar: { rgb: [226, 216, 203], scale: 1 },
  stone: { rgb: [217, 215, 204], scale: 1 },
  gravel: { rgb: [206, 200, 183], scale: 3 },
  paper: { rgb: [246, 237, 215], scale: 1 },
  tile: { rgb: [218, 222, 220], scale: 1 },
};
function paintPatina(ctx: CanvasRenderingContext2D, kind: Surface, base: [number, number, number], size: number) {
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * Math.PI * 2, v = y / size * Math.PI * 2;
    const grain = random(y * size + x + 143) - 0.5;
    const broad = Math.sin(u * 3 + v * 2) * Math.cos(v * 3 - u) + 0.35 * Math.sin(u * 7 - v * 5);
    const lines = Math.sin(v * 66 + Math.sin(u * 2) * 2.6 + Math.cos(u * 4 + v * 2) * 0.9);
    let delta = broad * 12 + grain * 20;
    if (kind === 'cedar') delta = broad * 11 + grain * 9 + lines * 13 + Math.sin(v * 139 + Math.cos(u * 3) * 5) * 4;
    if (kind === 'paper') delta = broad * 2 + grain * 11 + Math.sin(u * 107 + v * 89) * 2;
    if (kind === 'tile') delta = broad * 4 + grain * 11 + Math.pow((Math.cos(v * 26) + 1) / 2, 4) * 19 - 8;
    if (kind === 'ground') delta = broad * 17 + grain * 31 + Math.sin(u * 21 + v * 27) * 3;
    if (kind === 'gravel') delta = broad * 5 + grain * 42;
    const index = (y * size + x) * 4;
    for (let c = 0; c < 3; c++) img.data[index+c] = base[c] + delta;
    img.data[index+3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (kind === 'ground' || kind === 'gravel' || kind === 'stone') {
    const pebbles = kind === 'gravel' ? 3800 : 2000;
    for (let i = 0; i < pebbles; i++) {
      const x = random(i+3)*size, y = random(i+9)*size;
      const r = 0.6 + random(i+299)*(kind === 'gravel' ? 4.4 : 2.8);
      ctx.fillStyle = i % 3 ? 'rgba(50,45,31,.26)' : kind === 'gravel' ? 'rgba(254,244,210,.40)' : 'rgba(254,244,199,.21)';
      ctx.beginPath();
      ctx.ellipse(x,y,r,r*(0.49+random(i+17)*0.42),i*2.4,0,2*Math.PI);
      ctx.fill();
    }
  }
}
export function surfaceTexture(kind: Surface): CanvasTexture {
  const cached = textureCache.get(kind);
  if (cached) return cached;
  if (kind === 'upright-cedar') {
    const grain = surfaceTexture('cedar').clone();
    grain.center.set(0.5, 0.5);
    grain.rotation = Math.PI / 2;
    grain.needsUpdate = true;
    textureCache.set(kind, grain);
    return grain;
  }
  const canvas = document.createElement('canvas');
  const finish = patina[kind];
  canvas.width = finish ? 384 : 256;
  canvas.height = kind === 'scroll' ? 512 : canvas.width;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = kind === 'ground' ? '#728859' : kind === 'wood' ? '#bc946d' : kind === 'tatami' ? '#b7b181' : '#e8dbbb';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (finish) {
    paintPatina(ctx, kind, finish.rgb, canvas.width);
  } else if (kind === 'scroll') {
    ctx.fillStyle = '#333a32';
    ctx.textAlign = 'center';
    ctx.font = '64px serif';
    ['初', '心'].forEach((character, i) => ctx.fillText(character, 128, 205 + i * 100));
    ctx.fillStyle = '#aa4b39';
    ctx.fillRect(176, 352, 24, 24);
    ctx.fillStyle = '#f0dbbe';
    ctx.font = '16px serif';
    ctx.fillText('道', 188, 370);
  } else {
    for (let i = 0; i < 180; i++) {
      ctx.strokeStyle = `rgba(42,39,22,${0.03 + random(i) * 0.13})`;
      ctx.lineWidth = kind === 'wood' ? 0.7 : 1;
      const y = i * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y + random(i + 2) * 5, 170, y - random(i + 3) * 5, 256, y);
      ctx.stroke();
    }
    if (kind === 'tatami')
      for (let x = 0; x < 256; x += 4) {
        ctx.fillStyle = 'rgba(236,226,159,.15)';
        ctx.fillRect(x, 0, 1, 256);
      }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  if (finish) texture.repeat.setScalar(finish.scale);
  texture.anisotropy = 4;
  textureCache.set(kind, texture);
  return texture;
}

export function lanternHalo() {
  const cached = textureCache.get('lantern-halo');
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const ramp = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  ramp.addColorStop(0, 'rgba(255,220,160,.76)');
  ramp.addColorStop(0.28, 'rgba(255,156,80,.39)');
  ramp.addColorStop(0.6, 'rgba(255,123,58,.11)');
  ramp.addColorStop(1, 'rgba(255,120,56,0)');
  ctx.fillStyle = ramp;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  textureCache.set('lantern-halo', texture);
  return texture;
}

export function shadowFalloff() {
  const cached = textureCache.get('shadow-falloff');
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const ramp = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  ramp.addColorStop(0, 'rgba(255,255,255,1)');
  ramp.addColorStop(0.32, 'rgba(255,255,255,.93)');
  ramp.addColorStop(0.64, 'rgba(255,255,255,.36)');
  ramp.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = ramp;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new CanvasTexture(canvas);
  textureCache.set('shadow-falloff', texture);
  return texture;
}
