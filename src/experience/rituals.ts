import { POND } from './config';

export type Feed = { serial: number; at: number; x: number; z: number };
export function feedingSpot(serial: number, point?: { x: number; z: number }) {
  let x = point ? point.x - POND.x : Math.sin(serial * 2.4) * 1.45;
  let z = point ? point.z - POND.z : Math.cos(serial * 2.4) * 0.9;
  // Leave room for the fish around the food, clear of the sloped banks.
  const radius = Math.hypot(x / 1.65, z / 1.1);
  if (radius > 1) { x /= radius; z /= radius; }
  return { x, z };
}
export function koiTarget(index: number, time: number, feed: Feed | null) {
  const age = feed ? time - feed.at : Infinity;
  const feeding = age >= 0 && age < 5.5;
  const angle = feeding ? index * Math.PI / 3 + age * 0.28 : time * (0.22 + index * 0.018) + index * 2.4;
  const radius = feeding ? 0.65 + (index % 2) * 0.17 : 1.65 + (index % 3) * 0.3;
  return {
    x: Math.sin(angle) * radius + (feeding ? feed!.x : 0),
    z: Math.cos(angle) * radius * 0.64 + (feeding ? feed!.z : 0),
    feeding,
  };
}
export const TEA_DURATION = 4.8;
export function teaPose(age: number) {
  const smooth = (t: number) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
  const lift = smooth(age / 0.9) * (1 - smooth((age - 3.7) / 1.1));
  const tilt = smooth((age - 0.8) / 0.7) * (1 - smooth((age - 3.2) / 0.5));
  return { lift, tilt, pouring: age >= 1.5 && age < 3.2, fill: smooth((age - 1.5) / 1.7) };
}
