import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { SouthPlace } from './south-kit';
import { LENGTH, WIDTH } from './hall-roof';
import type { Hall, Site } from './site';

/** Steel tub, drain pipe and cover on the square */
export function drawFittings({ long, site }: Hall): void {
  const { batch, tools } = site;
  const round = tools.shapes.cylinder;
  batch.box([42.9, 0.55, 256.9], [1.15, 1.15, 1.15], 0x9a9a95, 0, round);
  batch.box([42.9, 1.11, 256.9], [1.02, 0.06, 1.02], 0x3e3a33, 0, round);
  tools.addObstacle({ x: 42.9, z: 256.9 }, 0.6);
  let [x, , z] = long.W(-0.5, 0, -0.35);
  batch.box([x, 0.55, z], [0.34, 1.05, 0.34], 0x8d8f8d, 0, round);
  batch.box([x, 1.1, z], [0.36, 0.1, 0.36], 0x4a4c4b, 0, round);
  [x, , z] = long.W(-3, 0, -1.2);
  batch.box([x, 0.065, z], [0.9, 0.03, 0.9], 0x6b5147, 0, round);
}

/** Paving laid onto the ground, one metre per field */
function drape(
  { batch, tools }: Site,
  place: SouthPlace,
  [u0, u1, w0, w1]: readonly [number, number, number, number],
  { material, pictureM }: { material: Material; pictureM: number },
): void {
  const at = (side: number, depth: number): Position => {
    const [x, , z] = place.W(side, 0, depth);
    return [x, tools.groundAt(x, z) + 0.055, z];
  };
  for (let side = u0; side < u1; side++)
    for (let depth = w0; depth < w1; depth++) {
      const [left, right, near, far] = [
        side / pictureM,
        (side + 1) / pictureM,
        depth / pictureM,
        (depth + 1) / pictureM,
      ];
      const [first, second, third, fourth] = [
        at(side, depth),
        at(side + 1, depth),
        at(side + 1, depth + 1),
        at(side, depth + 1),
      ];
      batch.triangle(material, [first, second, third], [left, near, right, near, right, far]);
      batch.triangle(material, [first, third, fourth], [left, near, right, far, left, far]);
    }
}

/** Rusty slats before the stream */
function drawSlats({ site }: Hall): void {
  const { batch, tools, south, tile } = site;
  const from: [number, number] = [48.5, 271.2];
  const to: [number, number] = [39.5, 277.6];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const turn = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  for (let i = 0; i < length / 0.19; i++) {
    const share = (i * 0.19) / length;
    const x = from[0] + (to[0] - from[0]) * share;
    const z = from[1] + (to[1] - from[1]) * share;
    const low = Math.min(tools.groundAt(x, z), 6.3) - 0.1;
    const high = 7.55 + share * -0.25;
    batch.part(
      'part',
      [x, (low + high) / 2, z],
      [0.11, high - low, 0.035],
      turn + Math.PI / 2,
      i % 3 ? 0x7a4a35 : 0x69402f,
    );
  }
  south.solid(tile, [
    [from[0] - 0.1, from[1] - 0.1],
    [to[0] - 0.1, to[1] - 0.1],
    [to[0] + 0.1, to[1] + 0.1],
    [from[0] + 0.1, from[1] + 0.1],
  ]);
}

/** Grey setts along the hall, red-brown clinker elsewhere, the slats and the hall as obstacles. Its floor is a level of its own */
export function drawSquare(hall: Hall): void {
  const { site, long } = hall;
  const { setts, clinker } = site.materials;
  drape(site, long, [-6, 10, 0, 3], { material: setts, pictureM: 1.6 });
  drape(site, long, [-6, -1, -6, 0], { material: setts, pictureM: 1.6 });
  drape(site, long, [-6, 10, 3, 12], { material: clinker, pictureM: 1.7 });
  drawSlats(hall);
  long.solid(site.tile, 0, LENGTH, -WIDTH, 0.1);
}
