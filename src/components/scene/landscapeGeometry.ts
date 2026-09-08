import { BufferGeometry, Float32BufferAttribute, Path, Shape, ShapeGeometry } from 'three';
import { GROUND_RADIUS, GROUND_Y, POND } from '../../experience/config';

export function createGroundGeometry() {
  const outline = new Shape();
  outline.absarc(0, 0, GROUND_RADIUS, 0, Math.PI * 2, false);
  const opening = new Path();
  // The ground's local Y becomes negative world Z after its -90 degree rotation.
  opening.absellipse(POND.x, -POND.z, POND.rx, POND.rz, 0, Math.PI * 2, true, 0);
  outline.holes.push(opening);
  return new ShapeGeometry(outline, 96);
}

export function createPondBasinGeometry() {
  const positions: number[] = [];
  const indices: number[] = [];
  const rings = [[1, GROUND_Y], [0.94, -0.3], [0.83, -0.75], [0.7, POND.bedY]];
  const segments = 96;
  for (const [radius, height] of rings) {
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2;
      positions.push(Math.cos(angle) * POND.rx * radius, height, Math.sin(angle) * POND.rz * radius);
    }
  }
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let i = 0; i < segments; i++) {
      const a = ring * (segments + 1) + i, b = a + 1, c = a + segments + 1, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const center = positions.length / 3;
  positions.push(0, POND.bedY, 0);
  for (let i = 0; i < segments; i++) {
    const a = (rings.length - 1) * (segments + 1) + i;
    indices.push(a, center, a + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createGrassTuftGeometry() {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  // Five thin, bent ribbons. Roots are dark; narrower tips catch the light.
  for (let blade = 0; blade < 5; blade++) {
    const angle = blade * 2.4, height = 0.72 + blade * 0.065;
    const start = positions.length / 3;
    for (let row = 0; row < 3; row++) {
      const t = row / 2;
      const width = row === 2 ? 0.001 : 0.036 * (1 - t * 0.65);
      for (const side of [-1, 1]) {
        const spread = 0.08 + t * t * 0.22;
        positions.push(
          Math.cos(angle) * spread - Math.sin(angle) * width * side,
          height * t,
          Math.sin(angle) * spread + Math.cos(angle) * width * side,
        );
        colors.push(0.22 + t * 0.38, 0.31 + t * 0.36, 0.12 + t * 0.18);
      }
    }
    for (let row = 0; row < 2; row++) {
      const a = start + row * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
