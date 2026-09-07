export type Destination = 'garden' | 'dojo' | 'pond' | 'bamboo';
export type ObjectId = 'doors' | 'bell' | 'scroll' | 'cushion' | 'koi' | 'swords' | 'bonsai';
export type Vec3 = [number, number, number];

// Camera views and visitor-facing content, separate from the 3D models.
export const views: Record<
  Destination,
  { title: string; subtitle: string; eye: Vec3; target: Vec3; spawn: Vec3 }
> = {
  garden: {
    title: 'The garden',
    subtitle: 'Follow the stone path. Find a little stillness.',
    eye: [25, 18, 30],
    target: [0, 1, 1],
    spawn: [0, 1.7, 19],
  },
  dojo: {
    title: 'Inside the dojo',
    subtitle: 'A place for practice, patience, and possibility.',
    eye: [0, 3.2, 10],
    target: [0, 1.9, -2],
    spawn: [0, 2.22, 3.7],
  },
  pond: {
    title: 'The koi pond',
    subtitle: 'Watch the water. Feed the koi.',
    eye: [-18, 9, 13],
    target: [-11, 0, 3],
    spawn: [-6.4, 1.7, 8.3],
  },
  bamboo: {
    title: 'The bamboo grove',
    subtitle: 'Slow down beneath the canopy.',
    eye: [20, 7, -3],
    target: [12, 2, -8],
    spawn: [10, 1.7, -3],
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
};
export const WORLD_RADIUS = 23;
export const POND = { x: -11, z: 3, rx: 4.1, rz: 3.2 };
export const SAKURA = { x: 10, z: 7, h: 5.2 };
export const BONSAI = { x: -3.6, z: 7.35, radius: 0.67 };
// Wall collision, rather than a solid bounding box for the whole building.
export function isBlocked(x: number, z: number, doorsOpen: boolean): boolean {
  const r = 0.28;
  if (Math.hypot(x, z) > WORLD_RADIUS - r) return true;
  if (Math.hypot(x - BONSAI.x, z - BONSAI.z) < BONSAI.radius + r) return true;
  if (((x - POND.x) / (POND.rx + r)) ** 2 + ((z - POND.z) / (POND.rz + r)) ** 2 < 1) return true;
  const inBox = (x1: number, x2: number, z1: number, z2: number) =>
    x > x1 - r && x < x2 + r && z > z1 - r && z < z2 + r;
  return (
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
  if (Math.abs(x) < 6.7 && z > -5.6 && z < 5.9) return 0.52;
  if (Math.abs(x) < 2.3 && z >= 5.9 && z < 7.5) return Math.max(0, ((7.5 - z) / 1.6) * 0.52);
  return 0;
}
