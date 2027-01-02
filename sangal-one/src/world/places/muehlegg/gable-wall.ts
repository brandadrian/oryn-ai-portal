import type { Position } from '../../../shared/geometry';
import { FLOOR, LENGTH } from './hall-roof';
import type { Hall } from './site';
import type { SouthPlace } from './south-kit';

const TRACK_DIRECTION = [0.696, 0.718] as const;

/** One step of the stepped gable, two brick faces and cover stones */
function drawStep(
  { site }: Hall,
  wall: SouthPlace,
  [from, to, high]: readonly [number, number, number],
): void {
  const { goldBrick } = site.materials;
  wall.wall(goldBrick, from, 5.8, to, high, 0, 1);
  wall.wall(goldBrick, from, 5.8, to, high, -0.5, 1);
  wall.box((from + to) / 2, high + 0.1, -0.25, to - from + 0.22, 0.22, 0.78, 0x8f8b80);
  wall.box((from + to) / 2, high - 0.05, -0.25, to - from + 0.08, 0.1, 0.64, 0x7d796f);
}

/** The middle of the gable with the way through to the stairs */
function drawPassage({ site }: Hall, wall: SouthPlace): void {
  const { goldBrick } = site.materials;
  const [left, right, top] = [-2.6, -1.1, FLOOR + 2.7];
  for (const depth of [0, -0.5]) {
    wall.wall(goldBrick, -3.45, 5.8, left, top, depth, 1);
    wall.wall(goldBrick, right, 5.8, -0.95, top, depth, 1);
    wall.wall(goldBrick, -3.45, top, -0.95, 14, depth, 1);
  }
  for (const at of [left, right]) wall.side(goldBrick, at, 5.8, top, -0.5, 0, 1);
  wall.box((left + right) / 2, top, -0.25, right - left, 0.12, 0.56, 0x8f8b80);
  wall.box(-2.2, 14.1, -0.25, 2.72, 0.22, 0.78, 0x8f8b80);
  wall.box(-2.2, 13.95, -0.25, 2.58, 0.1, 0.64, 0x7d796f);
}

/** Corner pillar of rusticated ashlar with a ball on top */
function drawPillar({ site }: Hall, wall: SouthPlace): void {
  const { tools, batch } = site;
  wall.box(1.72, 9.1, -0.25, 0.95, 6.8, 0.85, 0xd29b5c);
  for (let i = 0; i < 8; i++)
    wall.box(1.72, 6.1 + i * 0.86, -0.22, 1.04, 0.4, 0.96, [0x8d897e, 0x9b978b, 0x85816f][i % 3] ?? 0);
  wall.box(1.72, 12.75, -0.22, 1.02, 0.7, 0.95, 0x8c887d);
  wall.box(1.72, 13.16, -0.22, 1.3, 0.16, 1.2, 0x9b978b);
  wall.box(1.72, 13.35, -0.22, 0.95, 0.26, 0.9, 0x807c71);
  const [x, , z] = wall.W(1.72, 0, -0.22);
  batch.box([x, 13.72 - tools.groundAt(x, z), z], [0.66, 0.72, 0.66], 0x77736a, 0, tools.shapes.ball);
}

function drawSignAndDoor({ site }: Hall, wall: SouthPlace, text: string): void {
  const sign = site.south.label(text, '#f4f5f2', '#2d57a8', {
    h: 112,
    size: 0.82,
    style: 'normal',
    border: '#2d57a8',
    font: '"Arial Narrow", Arial, sans-serif',
  });
  wall.quad(sign, [-3.42, 12.1, 0.05], [-0.68, 12.1, 0.05], [-0.68, 12.72, 0.05], [-3.42, 12.72, 0.05]);
  wall.box(-0.05, FLOOR + 1.35, 0.05, 1.75, 2.7, 0.08, 0x2b3134);
  for (const at of [-0.46, 0.36]) wall.kit('pane', at, FLOOR + 1.35, 0.11, 0.74, 2.5);
  wall.box(-0.05, FLOOR + 2.3, 0.12, 1.7, 0.07, 0.05, 0x4b5357);
}

/** Fire wall of yellow brick with a stepped gable, across the end of the hall */
export function drawGableWall(hall: Hall, text: string): void {
  const { long, site } = hall;
  const [x, , z] = long.W(LENGTH + 0.15, 0, 0);
  const wall = site.south.place(x, z, long.r - Math.PI / 2);
  drawPassage(hall, wall);
  drawStep(hall, wall, [-5.1, -3.45, 13.15]);
  drawStep(hall, wall, [-0.95, 0.7, 13.15]);
  drawStep(hall, wall, [0.7, 1.3, 12.35]);
  for (const [at, high] of [
    [-3.45, 14],
    [-0.95, 14],
    [0.7, 13.15],
  ] as const)
    wall.side(site.materials.goldBrick, at, 11, high, -0.5, 0, 1);
  drawPillar(hall, wall);
  drawSignAndDoor(hall, wall, text);
}

/** Concrete chimney behind the ridge */
export function drawChimney({ long, site }: Hall): void {
  const { tools, batch } = site;
  const [x, , z] = long.W(8.7, 0, -3.75);
  batch.box([x, 11.9 - tools.groundAt(x, z), z], [0.62, 5.2, 0.62], 0x9a968a, long.r);
  batch.box([x, 14.55 - tools.groundAt(x, z), z], [0.82, 0.2, 0.82], 0x8a867a, long.r);
  batch.box([x, 14.8 - tools.groundAt(x, z), z], [0.56, 0.4, 0.56], 0x77736a, long.r);
}

/** The wall across the way, where the stairs leave the engine house */
const isTrackEnd = (points: readonly Position[], normal: Position): boolean =>
  normal[0] * TRACK_DIRECTION[0] + normal[2] * TRACK_DIRECTION[1] > 0.8 &&
  points.every(([x, , z]) => x > 58.5 && x < 62.7 && z > 275.8);

/** Engine house behind the hall, drawn from the survey */
export function drawEngineHouse({ site }: Hall, id: string, [ax, az]: readonly [number, number]): void {
  const depth = ([x, , z]: Position): number => (x - ax) * 0.553 + (z - az) * 0.833;
  const { goldBrick, slateRoof } = site.materials;
  site.south.measuredShape(
    site.tile,
    id,
    (points, normal, isRoof) => {
      if (!points.every((point) => depth(point) > 9.3)) return null;
      if (isRoof) return slateRoof;
      // The end towards the track has an opening, see stairs.ts
      if (isTrackEnd(points, normal)) return null;
      const isHidden = Math.max(...points.map(depth)) < 10.6 && normal[0] * 0.553 + normal[2] * 0.833 < -0.8;
      return isHidden ? null : goldBrick;
    },
    1.6,
  );
}
