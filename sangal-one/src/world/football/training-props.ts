import * as THREE from 'three';
import { BALL_RADIUS, type Ball } from '../../domain/football/ball';
import { GOAL } from '../../domain/football/goal-frame';
import type { Point } from '../../shared/geometry';
import type { FigureKit } from '../people/figure-kit';
import { releaseCanvasAfterUpload } from '../rendering/canvas-memory';

const WHITE = 0xf7f8f6;
const ORANGE = 0xf0641e;
const TARGET_GREEN = 0xcafa76;
const MESH_SIZE = 0.5;

type Corner = readonly [number, number, number];

function createNetTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    context.strokeStyle = '#f4f6f4';
    context.lineWidth = 2.6;
    for (let i = 0; i <= 64; i += 16) {
      context.strokeRect(i, -1, 64, 66);
      context.strokeRect(-1, i, 66, 64);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return releaseCanvasAfterUpload(texture);
}

/** Flat pieces of net as one mesh. The corners go round each piece. */
function createNet(pieces: readonly (readonly [Corner, Corner, Corner, Corner])[]): THREE.Mesh {
  const positions: number[] = [];
  const pattern: number[] = [];
  const lengthBetween = (from: Corner, to: Corner) =>
    Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / MESH_SIZE;
  for (const [first, second, third, fourth] of pieces) {
    const width = lengthBetween(first, second);
    const height = lengthBetween(second, third);
    positions.push(...first, ...second, ...third, ...first, ...third, ...fourth);
    pattern.push(0, 0, width, 0, width, height, 0, 0, width, height, 0, height);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(pattern, 2));
  geometry.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({
    map: createNetTexture(),
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geometry, material);
}

/** A mobile training goal in full size. */
export function createGoal(kit: FigureKit): THREE.Group {
  const { halfWidth, height, depth, backHeight } = GOAL;
  const group = new THREE.Group();
  const frame = kit.parts();
  const thick = 0.12;
  const thin = 0.05;
  const top = height + thick / 2;
  frame.bar(WHITE, [-halfWidth - thick / 2, top, 0], [halfWidth + thick / 2, top, 0], thick);
  frame.bar(WHITE, [-halfWidth, 0.03, -depth], [halfWidth, 0.03, -depth], thin);
  for (const side of [-halfWidth, halfWidth]) {
    frame.bar(WHITE, [side, 0, 0], [side, top, 0], thick);
    frame.bar(WHITE, [side, 0.03, 0], [side, 0.03, -depth], thin);
    frame.bar(WHITE, [side, 0, -depth], [side, backHeight, -depth], thin);
    frame.bar(WHITE, [side, backHeight, -depth], [side, height, 0], thin);
  }
  frame.mesh(group);
  const sides = [-halfWidth, halfWidth].map(
    (x) =>
      [
        [x, 0, 0],
        [x, 0, -depth],
        [x, backHeight, -depth],
        [x, height, 0],
      ] as const,
  );
  group.add(
    createNet([
      ...sides,
      [
        [-halfWidth, 0, -depth],
        [halfWidth, 0, -depth],
        [halfWidth, backHeight, -depth],
        [-halfWidth, backHeight, -depth],
      ],
      [
        [-halfWidth, backHeight, -depth],
        [halfWidth, backHeight, -depth],
        [halfWidth, height, 0],
        [-halfWidth, height, 0],
      ],
    ]),
  );
  return group;
}

/** Ring with a dot in the middle, drawn over everything so that the keeper never hides it. */
export function createTarget(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const outline = new THREE.Shape().absarc(0, 0, 0.36, 0, Math.PI * 2);
  outline.holes.push(new THREE.Path().absarc(0, 0, 0.27, 0, Math.PI * 2));
  const dot = new THREE.Shape().absarc(0, 0, 0.07, 0, Math.PI * 2);
  const material = new THREE.MeshBasicMaterial({
    color: TARGET_GREEN,
    transparent: true,
    depthTest: false,
    fog: false,
    toneMapped: false,
  });
  const target = new THREE.Mesh(new THREE.ShapeGeometry([outline, dot], 32), material);
  target.renderOrder = 10;
  target.visible = false;
  return target;
}

/** All training cones as one mesh. */
export function addCones(
  kit: FigureKit,
  parent: THREE.Object3D,
  places: readonly (Point & { y: number })[],
): void {
  const cone = new THREE.ConeGeometry(0.5, 1, 12);
  const parts = kit.parts();
  for (const { x, y, z } of places) {
    parts.add(kit.shapes.rod, ORANGE, x, y + 0.015, z, 0.3, 0.03, 0.3);
    parts.add(cone, ORANGE, x, y + 0.17, z, 0.2, 0.31, 0.2);
    parts.add(kit.shapes.rod, WHITE, x, y + 0.15, z, 0.125, 0.045, 0.125);
  }
  parts.mesh(parent);
}

/** White ball with twelve dark patches. */
function createBallGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(BALL_RADIUS, 4);
  const patches = new THREE.IcosahedronGeometry(1, 0).getAttribute('position');
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  const spot = new THREE.Vector3();
  const patch = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 3) {
    spot.set(0, 0, 0);
    for (let j = 0; j < 3; j++) spot.add(patch.fromBufferAttribute(position, i + j));
    spot.normalize();
    let nearest = -1;
    for (let j = 0; j < patches.count; j++) {
      nearest = Math.max(nearest, spot.dot(patch.fromBufferAttribute(patches, j)));
    }
    const shade = nearest > 0.94 ? 0.03 : 0.95;
    for (let j = 0; j < 9; j++) colors.push(shade);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

const UP = new THREE.Vector3(0, 1, 0);

/** All balls in one draw call and their shadows in a second one. */
export class BallMeshes {
  #balls: THREE.InstancedMesh;
  #shadows: THREE.InstancedMesh;
  #turns: THREE.Quaternion[];
  #last: THREE.Vector3[];
  #matrix = new THREE.Matrix4();
  #size = new THREE.Vector3(1, 1, 1);

  constructor(parent: THREE.Object3D, count: number) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
    this.#balls = new THREE.InstancedMesh(createBallGeometry(), material, count);
    const disc = new THREE.CircleGeometry(BALL_RADIUS * 1.15, 14).rotateX(-Math.PI / 2);
    const shade = new THREE.MeshBasicMaterial({
      color: 0x0a140a,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.#shadows = new THREE.InstancedMesh(disc, shade, count);
    for (const mesh of [this.#balls, this.#shadows]) {
      mesh.frustumCulled = false;
      parent.add(mesh);
    }
    this.#turns = Array.from({ length: count }, () => new THREE.Quaternion());
    this.#last = Array.from({ length: count }, () => new THREE.Vector3());
  }

  /** `heightAt` gives the ground at a place of the training area. */
  update(balls: readonly Ball[], heightAt: (place: Point) => number): void {
    balls.forEach(({ place }, index) => {
      const turn = this.#turns[index];
      const last = this.#last[index];
      if (!turn || !last) return;
      const ground = heightAt(place);
      const now = new THREE.Vector3(place.x, ground + place.y, place.z);
      const way = now.clone().sub(last).setY(0);
      const length = way.length();
      if (length > 1e-4) {
        const axis = UP.clone().cross(way).normalize();
        turn.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, length / BALL_RADIUS)).normalize();
      }
      last.copy(now);
      this.#balls.setMatrixAt(index, this.#matrix.compose(now, turn, this.#size));
      now.y = ground + 0.03;
      this.#shadows.setMatrixAt(index, this.#matrix.makeTranslation(now));
    });
    this.#balls.instanceMatrix.needsUpdate = true;
    this.#shadows.instanceMatrix.needsUpdate = true;
  }
}
