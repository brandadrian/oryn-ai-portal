// Box with geraniums below a window, one metre wide. Its origin is the middle of the sill on the wall
import { Color, Matrix4, OctahedronGeometry, type BufferGeometry } from 'three';
import { createRandomFor } from '../../shared/random';
import { createGeometry } from '../rendering/meshes';
import { createBoxes } from './part-shapes';

const WOOD = 0x6b4a3a;
const LEAVES = [0x4d7a35, 0x3f6a2e, 0x5f8a42];
const BLOSSOMS = [0xc22f2f, 0xd8556b, 0xc22f2f, 0xe2e0dc];
const PLANTS = 11;
const SEED = 1340;

export function createFlowerBox(): BufferGeometry {
  const random = createRandomFor(SEED);
  const box = createBoxes([[0, -0.05, 0.1, 1, 0.18, 0.2, WOOD]]);
  const lists = {
    position: [] as number[],
    normal: [] as number[],
    color: [] as number[],
    uv: [] as number[],
  };
  const add = (body: BufferGeometry, tone?: Color): void => {
    const { position, normal, color, uv } = body.attributes;
    if (!position || !normal || !uv) return;
    lists.position.push(...position.array);
    lists.normal.push(...normal.array);
    lists.uv.push(...uv.array);
    for (let i = 0; i < position.count; i++)
      lists.color.push(
        ...(tone ? tone.toArray() : [color?.getX(i) ?? 1, color?.getY(i) ?? 1, color?.getZ(i) ?? 1]),
      );
  };
  add(box);
  for (let i = 0; i < PLANTS; i++) {
    const isBlossom = i % 2 === 1;
    const tones = isBlossom ? BLOSSOMS : LEAVES;
    const size = isBlossom ? 0.07 + random() * 0.03 : 0.12 + random() * 0.05;
    const up = (isBlossom ? 0.1 : 0.03) + random() * 0.1;
    const place = new Matrix4()
      .makeRotationY(random() * Math.PI)
      .setPosition((i + 0.5) / PLANTS - 0.5, up, 0.18 + random() * 0.1);
    add(
      new OctahedronGeometry(size).applyMatrix4(place),
      new Color(tones[Math.floor(random() * tones.length)]),
    );
  }
  return createGeometry(lists);
}
