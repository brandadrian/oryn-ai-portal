import { drawHedge } from './garden';
import { drawStripe, type PaintSurfaces } from './markings';
import type { GrabenWork } from './work';

const START = [-252.6, -37] as const;
const END = [-242.3, -8] as const;
const BIKE_COLORS = [0x2f4d63, 0xd9d7cf, 0x8a2f2b, 0x2c3133, 0x3f6b4a, 0xc9a33a, 0x45494c] as const;

/** Places along the parking strip: `along` its length, `side` to the left of it */
interface Strip {
  length: number;
  dx: number;
  dz: number;
  at: (along: number, side: number) => [number, number];
}

function createStrip(): Strip {
  const length = Math.hypot(END[0] - START[0], END[1] - START[1]);
  const dx = (END[0] - START[0]) / length;
  const dz = (END[1] - START[1]) / length;
  return {
    length,
    dx,
    dz,
    at: (along, side) => [START[0] + dx * along - dz * side, START[1] + dz * along + dx * side],
  };
}

/** Parking places: white on the left, yellow on the right in front of the office building */
function drawPlaces(work: GrabenWork, { length, at }: Strip, { white, yellow }: PaintSurfaces): void {
  drawStripe(work, white, at(0, -2), at(length - 3, -2), 0.12);
  for (let along = 0; along < length - 2; along += along < 9 ? 0.9 : 5.4)
    drawStripe(work, white, at(along, -2), at(along, -4), 0.1);
  drawStripe(work, yellow, at(4, 2.2), at(length + 14, 2.2), 0.12);
  for (let along = 4; along < length + 15; along += 2.6)
    drawStripe(work, yellow, at(along, 2.2), at(along + 1.4, 6.2), 0.11);
}

function drawBikes(work: GrabenWork, { dx, dz, at }: Strip): void {
  const { batch, tools } = work.site;
  const turn = Math.atan2(-dz, dx);
  BIKE_COLORS.forEach((color, i) => {
    const [x, z] = at(1 + i * 0.85, -3.1);
    batch.box([x, 0, z], [1, 1, 1], color, turn + Math.PI / 2, work.shapes.bike);
    tools.addObstacle({ x, z }, 0.4);
    if (i % 2 === 0) batch.box([x + 0.4 * dx, 0.42, z + 0.4 * dz], [0.05, 0.84, 0.9], 0x9da3a5, turn);
  });
}

/** Transformer box and the collection point for waste */
function drawBoxes(work: GrabenWork, { dx, dz, at }: Strip): void {
  const { batch, tools } = work.site;
  const turn = Math.atan2(-dz, dx);
  const [x, z] = at(20.3, -4.8);
  batch.box([x, 0.85, z], [2.6, 1.7, 1.1], 0x6b6f6d, turn);
  batch.box([x, 1.72, z], [2.75, 0.1, 1.25], 0x565a58, turn);
  tools.addObstacle({ x: x - 0.5 * dx, z: z - 0.5 * dz }, 0.5);
  tools.addObstacle({ x: x + 0.7 * dx, z: z + 0.7 * dz }, 0.5);
  for (let i = 0; i < 3; i++) {
    const [binX, binZ] = at(23.5 + i * 1.5, -4.3);
    batch.box([binX, 0.55, binZ], [0.8, 1.1, 0.8], 0xb5babb, 0, work.shapes.rod);
    batch.box([binX, 1.14, binZ], [0.84, 0.1, 0.84], 0x8f9596, 0, work.shapes.rod);
    batch.box([binX - 0.2, 1.35, binZ], [0.1, 0.4, 0.1], 0x8f9596);
    tools.addObstacle({ x: binX, z: binZ }, 0.45);
  }
}

/** Parking places at the Pärkli with hedge, bicycles, transformer and waste */
export function drawParking(work: GrabenWork, surfaces: PaintSurfaces): void {
  const strip = createStrip();
  drawPlaces(work, strip, surfaces);
  drawHedge(work, strip.at(1, -4.9), strip.at(18, -4.9), { height: 1.35, width: 1 });
  drawBikes(work, strip);
  drawBoxes(work, strip);
}
