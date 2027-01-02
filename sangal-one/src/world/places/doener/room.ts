// Floor, walls, lamps and plants of the shop
import type { Random } from '../../../shared/random';
import { COUNTER, LOUNGE, OPENING, ROOM, TABLES, WINDOW } from './layout';
import type { Lamp, LitShapes, RoomPoint } from './lit-shapes';

const WALL = 0x2c2a29;
const CEILING = 0x242221;
const BRASS = 0xb98a3e;
const CORD = 0x141414;
const WARM = [1.5, 1.08, 0.66] as const;
const DAYLIGHT = [1.9, 2.1, 2.35] as const;
const POT = 0xd8d2c6;
const LEAVES = [0x3f7a2e, 0x4f9138, 0x356827, 0x63a548] as const;

/** Hanging lamps: height of the lower edge */
const SHADE_UP = 2.12;
const SHADES: readonly (readonly [along: number, depth: number])[] = [
  ...[2.3, 3.9, 5.5].map((depth) => [COUNTER.along + 0.25, depth] as const),
  ...TABLES.depths.map((depth) => [TABLES.along, depth] as const),
  [LOUNGE.along, LOUNGE.depth],
];
const PLANTS: readonly (readonly [along: number, depth: number])[] = [
  [2.3, 0.75],
  [3.6, 0.7],
  [4.9, 0.72],
  [0.75, 2.2],
  [0.75, 3.8],
  [0.75, 5.2],
  [0.8, 8.9],
  [5, 8.9],
];

export const LAMPS: readonly Lamp[] = [
  ...SHADES.map(([along, depth]): Lamp => ({ at: [along, depth, SHADE_UP - 0.06], light: WARM })),
  // Daylight through the window and the door
  { at: [3.6, -0.5, 1.9], light: DAYLIGHT },
  { at: [1.2, -0.4, 1.7], light: DAYLIGHT },
  // Spots below the ceiling: board, back wall
  { at: [3.1, 3.8, 2.8], light: [0.8, 0.7, 0.55] },
  { at: [2.9, 7.6, 2.75], light: [0.7, 0.55, 0.42] },
];

function drawWalls(shapes: LitShapes): void {
  const { left, right, front, back, height } = ROOM;
  const [wide, deep] = [right - left, back - front];
  const up: RoomPoint = [0, 0, height];
  const into: RoomPoint = [0, deep, 0];
  const along: RoomPoint = [wide, 0, 0];
  shapes.face([left, front - 0.3, 0], along, [0, deep + 0.3, 0], [0, 0, 1], { picture: 'wood', repeat: 1.3 });
  shapes.face([left, front, height], along, into, [0, 0, -1], { color: CEILING });
  shapes.face([left, front, 0], into, up, [1, 0, 0], { color: WALL });
  shapes.face([left, back, 0], along, up, [0, -1, 0], { color: WALL });
  // Glazed dark tiles behind the counter
  shapes.face([right, front, 0], into, up, [-1, 0, 0], { color: 0x3b4243, picture: 'tiles', repeat: 0.62 });
  // Inner side of the front beside and above the opening
  shapes.box([left, 0.02, 0], [OPENING.left + 0.02, front, height], { color: WALL });
  shapes.box([left, 0.05, height - 0.02], [right, front, height + 0.02], { color: WALL });
  shapes.box([WINDOW.to + 0.02, 0.02, 0], [WINDOW.to + 0.12, front + 0.02, height], { color: WALL });
  // Skirting
  shapes.box([left, front, 0], [left + 0.02, back, 0.1], { color: 0x151414 });
  shapes.box([left, back - 0.02, 0], [right, back, 0.1], { color: 0x151414 });
}

function drawBackWall(shapes: LitShapes): void {
  const { back } = ROOM;
  shapes.face([1.5, back - 0.03, 1.5], [2.8, 0, 0], [0, 0, 0.7], [0, -1, 0], { picture: 'neon', glow: 1.25 });
}

function drawShades(shapes: LitShapes): void {
  for (const [along, depth] of SHADES) {
    const place: RoomPoint = [along, depth, SHADE_UP];
    shapes.box([along - 0.008, depth - 0.008, SHADE_UP + 0.2], [along + 0.008, depth + 0.008, ROOM.height], {
      color: CORD,
      glow: 0.3,
    });
    shapes.round(
      place,
      [
        [0.19, 0],
        [0.15, 0.1],
        [0.05, 0.19],
        [0.02, 0.24],
      ],
      { color: BRASS },
      14,
    );
    shapes.round(
      [along, depth, SHADE_UP - 0.03],
      [
        [0, 0],
        [0.05, 0.03],
        [0.055, 0.07],
        [0, 0.11],
      ],
      {
        color: 0xffe3b0,
        glow: 2.4,
      },
    );
  }
}

/** Pot on a cord with long hanging shoots */
function drawPlant(shapes: LitShapes, [along, depth]: readonly [number, number], random: Random): void {
  const foot = 2.2 + random() * 0.12;
  shapes.box([along - 0.005, depth - 0.005, foot + 0.1], [along + 0.005, depth + 0.005, ROOM.height], {
    color: CORD,
  });
  shapes.round(
    [along, depth, foot],
    [
      [0.07, 0],
      [0.12, 0.16],
      [0.1, 0.16],
      [0, 0.14],
    ],
    { color: POT },
    10,
  );
  for (let shoot = 0; shoot < 13; shoot++) {
    const turn = random() * 2 * Math.PI;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const length = 0.25 + random() * 0.5;
    for (let i = 0; i < 9; i++) {
      const share = (i + 1) / 9;
      const out = 0.06 + 0.15 * Math.sqrt(share);
      const [x, z] = [along + cos * out, depth + sin * out];
      const up = foot + 0.2 - length * share ** 1.6;
      const size = 0.045 + random() * 0.03;
      const lean = random() - 0.5;
      shapes.leaf(
        [
          [x - sin * size, z + cos * size, up],
          [x + sin * size, z - cos * size, up + lean * 0.03],
          [x + cos * size * 1.4, z + sin * size * 1.4, up - size * 1.5],
        ],
        { color: LEAVES[Math.floor(random() * LEAVES.length)] ?? LEAVES[0] },
      );
    }
  }
}

/** Framed menu on the pillar beside the window, in the lane */
function drawPoster(shapes: LitShapes): void {
  const [left, right, low, high] = [5.5, 6.14, 1.05, 1.95];
  const out = -0.17;
  shapes.box([left - 0.04, out - 0.02, low - 0.04], [right + 0.04, out + 0.02, high + 0.04], {
    color: 0x1d1e1f,
    glow: 0.7,
  });
  shapes.face([left, out - 0.025, low], [right - left, 0, 0], [0, 0, high - low], [0, -1, 0], {
    picture: 'poster',
    glow: 0.95,
  });
}

export function drawRoom(shapes: LitShapes, random: Random): void {
  drawPoster(shapes);
  drawWalls(shapes);
  drawBackWall(shapes);
  drawShades(shapes);
  for (const plant of PLANTS) drawPlant(shapes, plant, random);
}
