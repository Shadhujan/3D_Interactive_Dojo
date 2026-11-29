import { BRIDGE, POND, TRAIL, isGrassArea } from '../../experience/config';

export function rojiStepCenter(i: number): [number, number] {
  return [-2.7 - i * 0.85, 8.8 - Math.sin(i * 0.25) * 1.3];
}

export const rojiTrailStones = TRAIL.slice(1).flatMap(([bx, bz], i) => {
  const [ax, az] = TRAIL[i];
  const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
  return Array.from({ length: steps }, (_, j) => ({
    x: ax + (bx - ax) * j / steps,
    z: az + (bz - az) * j / steps,
    angle: Math.atan2(bx - ax, bz - az),
    roji: i < 2,
  }));
}).filter(({ x, z }) => !(Math.abs(x - BRIDGE.x) < BRIDGE.halfWidth &&
  Math.abs(z - BRIDGE.z) < BRIDGE.halfLength + 0.1));

export const rojiStonePositions = [
  ...Array.from({ length: 8 }, (_, i) => {
    const [x, z] = rojiStepCenter(i);
    return { x, z };
  }),
  ...rojiTrailStones.filter(stone => stone.roji),
];

export const shrubCenters = [
  [-15.9, 0.5, .72], [-15.6, -.55, .66], [-15.1, -1.57, .82], [-14.7, -2.6, .77],
  [-13.7, -3.22, .93], [-12.65, -3.58, .73], [-11.46, -3.62, .71],
  [-16.86, .3, .92], [-16.6, -1.35, 1.04], [-15.9, -3.55, 1.06], [-14.7, -4.85, 1.0],
  [-12.95, -4.7, .82], [-11.43, -4.86, .9], [-10.1, -4.66, .68],
  [-13.53, -5.85, .96], [-12.4, -6.12, .95], [-11.21, -6.02, .82],
  [-15.1, -3.3, .94], [-11.4, -3.0, .75], [-10.1, -3.6, .81],
  [-16.95, 2.32, .84], [-16.98, 3.8, .74], [-17.62, 4.8, 1.1],
];
export const fernCenters = [
  [-15.4, 1.62, .57], [-14.4, -1.03, .58], [-13, -1.02, .63], [-10.94, -1.28, .62],
  [-15.64, 4.57, .63], [-14.48, 5.91, .52], [-12.35, 6.17, .43], [-11.22, 6.66, .43],
];
export const canopy = [[-15.68, -0.5, 3.05], [-14.75, -1.14, 3.4], [-13.78, -.62, 3.54], [-12.83, -1.25, 3.5]];

export function isRojiAccentArea(x: number, z: number) {
  return isGrassArea(x, z) && Math.hypot((x - POND.x) * 0.82, z - POND.z) < 9.4;
}
