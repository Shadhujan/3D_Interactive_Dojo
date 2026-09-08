import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

export const palette = {
  wood: '#513225',
  trim: '#302a25',
  cedar: '#99704a',
  paper: '#eee0b9',
  roof: '#344747',
  moss: '#53674c',
  stone: '#8c9288',
};
export const random = (seed: number) => {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const textureCache = new Map<string, CanvasTexture>();
export function surfaceTexture(kind: 'wood' | 'tatami' | 'scroll' | 'ground'): CanvasTexture {
  const cached = textureCache.get(kind);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = kind === 'scroll' ? 512 : 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = kind === 'ground' ? '#728859' : kind === 'wood' ? '#bc946d' : kind === 'tatami' ? '#b7b181' : '#e8dbbb';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (kind === 'ground') {
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(36,66,29,.055)' : 'rgba(189,201,124,.07)';
      const size = 1 + random(i + 24) * 8;
      ctx.fillRect(random(i) * 256, random(i + 5) * 256, size, size * 0.45);
    }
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
  if (kind === 'ground') texture.repeat.set(0.14, 0.14);
  textureCache.set(kind, texture);
  return texture;
}
