import { InstancedMesh, Object3D, type BufferGeometry, type Material } from 'three';
import { isInOutline } from '../../../shared/geometry';
import { createRandomFor } from '../../../shared/random';
import type { LoungeSite } from './site';

const DIRECTIONS = 24;
const MAX_ROPE_M = 34;
const ROPE = 0x3b3d3f;

/** True where a rope can be fixed: a house of the old town or of the tile */
function isWall({ surroundings, tile }: LoungeSite, x: number, z: number): boolean {
  if (surroundings.isInCore(x, z)) return surroundings.isInOldTownHouse(x, z);
  return tile.solids.some(
    ([left, right, top, bottom, ring]) =>
      x > left && x < right && z > top && z < bottom && isInOutline(ring, x, z),
  );
}

/** Distance and direction to the walls around, nearest first */
function findWalls(site: LoungeSite, x: number, z: number): [number, number][] {
  const arms: [number, number][] = [];
  for (let step = 0; step < DIRECTIONS; step++) {
    const angle = (step * Math.PI) / 12;
    let reach = 0.6;
    while (reach < MAX_ROPE_M && !isWall(site, x + reach * Math.cos(angle), z + reach * Math.sin(angle)))
      reach += 0.3;
    if (reach < MAX_ROPE_M) arms.push([reach, angle]);
  }
  return arms.sort((first, second) => first[0] - second[0]);
}

/** Ropes to the nearest wall and to one on the other side */
function drawRopes(site: LoungeSite, [x, height, z, size]: [number, number, number, number]): void {
  const arms = findWalls(site, x, z);
  const [first] = arms;
  if (!first) return;
  const second = arms.find((arm) => Math.cos(arm[1] - first[1]) < -0.5) ?? arms.at(-1) ?? first;
  for (const [reach, angle] of [first, second]) {
    const [start, end] = [height + size * 0.3, Math.min(height + 1.1 + reach * 0.1, height + 3.2)];
    const length = Math.hypot(reach, end - start);
    site.batch.part(
      'trim',
      [x + (reach / 2) * Math.cos(angle), (start + end) / 2, z + (reach / 2) * Math.sin(angle)],
      [length, 0.035, 0.035],
      [-angle, Math.atan2(end - start, reach)],
      ROPE,
    );
  }
}

/** Lamps: places from several photos, ropes to the nearest walls */
export function drawLights(site: LoungeSite, [bulb, skin]: [BufferGeometry, Material]): void {
  const { lights } = site.place;
  const lamps = new InstancedMesh(bulb, skin, lights.length);
  const pose = new Object3D();
  const random = createRandomFor(77);
  lights.forEach(({ at: [x, z], height, size }, i) => {
    random();
    pose.position.set(x, height, z);
    pose.rotation.set((random() - 0.5) * 0.3, random() * 7, (random() - 0.5) * 0.3);
    pose.scale.set(size, size, size * (0.86 + random() * 0.12));
    pose.updateMatrix();
    lamps.setMatrixAt(i, pose.matrix);
    drawRopes(site, [x, height, z, size]);
  });
  lamps.computeBoundingSphere();
  lamps.castShadow = true;
  site.group.add(lamps);
}
