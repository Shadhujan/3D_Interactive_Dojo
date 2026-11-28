export type Destination = 'garden' | 'dojo' | 'pond' | 'bamboo' | 'retreat';
export type ObjectId = 'doors' | 'bell' | 'scroll' | 'cushion' | 'koi' | 'swords' | 'bonsai' | 'bench' | 'tea';
export type Vec3 = [number, number, number];

export const WORLD_RADIUS = 36;
export const GROUND_RADIUS = WORLD_RADIUS + 1.8;
export const GROUND_Y = -0.05;
export const ISLAND_BOTTOM = -2.6;
export const POND = { x: -11, z: 3, rx: 4.1, rz: 3.2, waterY: -0.14, bedY: -1.25, fishY: -0.52 };
export const POND_SURFACE_SCALE = 0.975;
export const SAKURA = { x: 10, z: 7, h: 5.2 };
export const BONSAI = { x: -3.6, z: 7.35, radius: 0.67 };
export const RETREAT = { x: -22, z: 16, radius: 4.3 };
export const STREAM = { startX: -22, endX: -8.5, halfWidth: 0.85, waterY: -0.16, bedY: -0.65 };
export const BRIDGE = { x: -14.5, z: 10.75, halfLength: 2.3, halfWidth: 1.3 };
export function streamZ(x: number) { return BRIDGE.z + Math.sin((x - BRIDGE.x) * 0.3) * 0.7; }
export function bridgeHeight(z: number) {
  const t = Math.min(1, Math.abs(z - BRIDGE.z) / BRIDGE.halfLength);
  return 0.06 + 0.5 * Math.cos(t * Math.PI / 2);
}
export function onBridge(x: number, z: number) {
  return Math.abs(x - BRIDGE.x) < BRIDGE.halfWidth - 0.28 && Math.abs(z - BRIDGE.z) <= BRIDGE.halfLength + 1e-8;
}
export const TRAIL: [number, number][] = [[-8.8, 7.5], [-13, 8.2], [-14.5, 8.3], [-14.5, 13.2], [-18, 16], [-21, 17]];

// Camera views and visitor-facing content, separate from the 3D models.
export const views: Record<
  Destination,
  { label: string; title: string; subtitle: string; eye: Vec3; target: Vec3; spawn: Vec3;
    rest?: { eye: Vec3; target: Vec3 } }
> = {
  garden: {
    label: 'Garden',
    title: 'The garden',
    subtitle: 'Follow the stone path. Find a little stillness.',
    eye: [35, 27, 43],
    target: [-3, 1, 2],
    spawn: [0, 1.7, 19],
  },
  dojo: {
    label: 'Dojo',
    title: 'Inside the dojo',
    subtitle: 'A place for practice, patience, and possibility.',
    eye: [0, 3.2, 10],
    target: [0, 1.9, -2],
    spawn: [0, 2.22, 3.7],
    rest: { eye: [0, 1.5, 1.5], target: [0, 2, -4] },
  },
  pond: {
    label: 'Koi pond',
    title: 'The koi pond',
    subtitle: 'Watch the water. Feed the koi.',
    eye: [-18, 9, 13],
    target: [-11, 0, 3],
    spawn: [-6.4, 1.7, 8.3],
  },
  bamboo: {
    label: 'Bamboo',
    title: 'The bamboo grove',
    subtitle: 'Slow down beneath the canopy.',
    eye: [20, 7, -3],
    target: [12, 2, -8],
    spawn: [10, 1.7, -3],
  },
  retreat: {
    label: 'Tea garden',
    title: 'A quieter corner',
    subtitle: 'Follow the lanterns. Rest beneath the trees.',
    eye: [-30, 8, 25],
    target: [RETREAT.x, 0.8, RETREAT.z],
    spawn: [-18.6, 1.7, 17.5],
    rest: { eye: [RETREAT.x, 1.35, RETREAT.z + 2.65], target: [-10, 2.5, 3] },
  },
};
export const objectInfo: Record<ObjectId, { title: string; label: string; body: string }> = {
  doors: {
    title: 'Shoji doors',
    label: 'Slide the doors',
    body: 'The timber frames slide apart to reveal the practice hall. Step inside from the stone path.',
  },
  bell: {
    title: 'A moment of arrival',
    label: 'Ring the bell',
    body: 'A small pause before entering. Enable sound to hear the bell ring out across the garden.',
  },
  scroll: {
    title: 'Begin, then keep going.',
    label: 'Read the scroll',
    body: 'This dojo began as an experiment in building a place on the web. The scroll is also a place for your own story: edit this content to introduce yourself, your work, or what you are learning.',
  },
  cushion: {
    title: 'Take a quiet minute',
    label: 'Sit and breathe',
    body: 'Follow the circle for a gentle breathing rhythm. You can leave at any time.',
  },
  koi: {
    title: 'The koi gather',
    label: 'Feed the koi',
    body: 'The fish swim toward the feeding spot, then return to their usual paths. Watch their tails and the ripples on the surface.',
  },
  swords: {
    title: 'Practice, with intention',
    label: 'Inspect the bokken',
    body: 'Wooden practice swords rest on a timber rack. Each object here is built from editable 3D geometry, so you can change the shape, material, and placement in the source.',
  },
  bonsai: {
    title: 'A small tree. A slower moment.',
    label: 'Inspect the bonsai',
    body: 'A twisting trunk, exposed roots, and layers of green above a moss-covered pot. Turn the pot to discover its shape from another angle.',
  },
  tea: {
    title: 'Tea, slowly.',
    label: 'Pour some tea',
    body: 'Lift the pot and pour a warm cup. The benches are a separate place to sit and breathe.',
  },
  bench: {
    title: 'Stay a little longer.',
    label: 'Sit in the tea garden',
    body: 'Settle beside the tea table and take a quiet moment. Follow the breathing circle at your own pace.',
  },
};

export function distanceToTrail(x: number, z: number): number {
  let distance = Infinity;
  for (let i = 1; i < TRAIL.length; i++) {
    const [ax, az] = TRAIL[i - 1], [bx, bz] = TRAIL[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return distance;
}

export function isGrassArea(x: number, z: number): boolean {
  if (Math.hypot(x, z) > GROUND_RADIUS - 1.2) return false;
  if (Math.abs(x) < 7.4 && z > -6.4 && z < 7.8) return false;
  if (Math.abs(x) < 2.15 && z > 6 && z < 23) return false;
  if (((x - POND.x) / (POND.rx + 0.7)) ** 2 + ((z - POND.z) / (POND.rz + 0.7)) ** 2 < 1) return false;
  if (Math.hypot(x - RETREAT.x, z - RETREAT.z) < RETREAT.radius + 0.6) return false;
  if (x > STREAM.startX - 0.7 && x < STREAM.endX + 0.7 && Math.abs(z - streamZ(x)) < STREAM.halfWidth + 0.8) return false;
  if (distanceToTrail(x, z) < 1.1) return false;
  if (x > -10 && x < -1.8 && z > 7 && z < 9.7) return false;
  if (Math.hypot(x - BONSAI.x, z - BONSAI.z) < 1.1 || Math.hypot(x - 3.5, z - 7.65) < 1.2) return false;
  return true;
}
// Wall collision, rather than a solid bounding box for the whole building.
export function isBlocked(x: number, z: number, doorsOpen: boolean): boolean {
  const r = 0.28;
  if (Math.hypot(x, z) > WORLD_RADIUS - r) return true;
  if (x > STREAM.startX - r && x < STREAM.endX + r && Math.abs(z - streamZ(x)) < STREAM.halfWidth + r && !onBridge(x, z)) return true;
  if (Math.abs(z - BRIDGE.z) < BRIDGE.halfLength && Math.abs(x - BRIDGE.x) > BRIDGE.halfWidth - r && Math.abs(x - BRIDGE.x) < BRIDGE.halfWidth + r) return true;
  if (Math.hypot(x - BONSAI.x, z - BONSAI.z) < BONSAI.radius + r) return true;
  if (Math.hypot(x - RETREAT.x, z - RETREAT.z) < 0.65 + r) return true;
  if (((x - POND.x) / (POND.rx + r)) ** 2 + ((z - POND.z) / (POND.rz + r)) ** 2 < 1) return true;
  const inBox = (x1: number, x2: number, z1: number, z2: number) =>
    x > x1 - r && x < x2 + r && z > z1 - r && z < z2 + r;
  return (
    inBox(RETREAT.x - 1.85, RETREAT.x + 1.85, RETREAT.z + 2.45, RETREAT.z + 3.15) ||
    inBox(RETREAT.x - 3.15, RETREAT.x - 2.45, RETREAT.z - 1.85, RETREAT.z + 1.85) ||
    inBox(-6.2, -5.8, -5.2, 5.2) ||
    inBox(5.8, 6.2, -5.2, 5.2) ||
    inBox(-6.2, 6.2, -5.2, -4.8) ||
    inBox(-6, -2, 4.85, 5.15) ||
    inBox(2, 6, 4.85, 5.15) ||
    (!doorsOpen && inBox(-2, 2, 4.85, 5.15)) ||
    inBox(2.8, 4.2, 7, 8.3)
  );
}
export function floorHeight(x: number, z: number): number {
  if (onBridge(x, z)) return bridgeHeight(z);
  if (Math.abs(x) < 6.7 && z > -5.6 && z < 5.9) return 0.52;
  if (Math.abs(x) < 2.3 && z >= 5.9 && z < 7.5) return Math.max(0, ((7.5 - z) / 1.6) * 0.52);
  return 0;
}
