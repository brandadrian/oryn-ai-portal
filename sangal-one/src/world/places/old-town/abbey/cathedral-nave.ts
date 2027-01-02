import { createRandomFor } from '../../../../shared/random';
import type { AbbeyWork } from './abbey-work';
import type { LocalFrame } from './local-frame';
import { drawArch, drawRays, drawShield, sweep, type OutlinePoint, type ProfileStep } from './profiles';
import { OLD_PATINA } from './cathedral-towers';
import { DARK, LIGHT, type Ring } from './sculptor';

const WHITE = 0xf1efe9;
const PATINA = 0x6f8f80;
const DEGREE = Math.PI / 180;
const ROTUNDA_M = 18.4;

/** Dormers on the roof above a long side */
function drawDormers(wall: LocalFrame, length: number): void {
  for (let i = 0; i < 4; i++)
    for (const row of [0, 1]) {
      const along = ((i + 0.5 + row * 0.35) * length) / 4 - length / 2;
      const up = 27.2 + row * 4;
      const out = -(up - 23.9) / 0.97 - 0.1;
      if (row && i === 3) continue;
      wall.part('part', [along, up, out], [0.85, 1, 1.6], 0x8d8272);
      wall.part('part', [along, up + 0.02, out + 0.8], [0.45, 0.6, 0.06], 0x23282b);
      wall.part('hip', [along, up + 0.5, out - 1], [1, 0.6, 1.5], 0x6d5040);
    }
}

/** Tall windows, ledge, plinth, down pipes and dormers of both long sides */
function drawLongSides(cathedral: LocalFrame): void {
  for (const side of [1, -1]) {
    const wallAt = (out: number, along: number): LocalFrame =>
      cathedral.moved(side * along, out, (side * Math.PI) / 2);
    for (const [start, end, count] of [
      [-5.4, -38.2, 7],
      [-67.8, -98.4, 6],
    ] as const) {
      const length = start - end;
      const wall = wallAt((start + end) / 2, side > 0 && end < -90 ? 15.05 : side > 0 ? 14.4 : 16.35);
      wall.part('part', [0, 23.1, 0.12], [length, 0.9, 0.5], LIGHT);
      wall.part('part', [0, 22.3, 0.04], [length, 0.18, 0.2], LIGHT);
      if (side > 0) wall.part('part', [0, 5.2, 0.1], [length, 2.6, 0.5], 0xb5b1a6);
      for (let i = 0; i < count; i++) {
        const along = ((i + 0.5) * length) / count - length / 2;
        const [up, height] = side > 0 ? [15.9, 11.2] : [16.3, 10.2];
        wall.part('hochfenster', [along, up, 0.06], [2.05, height / 5.3, 1]);
        wall.part('hochrahmen', [along, up, 0], [2.05, height / 5.3, 1], WHITE);
        if (i === 2 || i === 4)
          wall.part('part', [along - length / count / 2, 13.5, 0.16], [0.14, 19, 0.14], 0x3f4443);
      }
      drawDormers(wall, length);
    }
  }
  const door = cathedral.moved(15.05, -87.6, Math.PI / 2);
  for (const side of [-1, 1]) drawArch(door, 'tor', [side * 1.15, 6.3, 0.1], [1.5, 2.9]);
  door.part('part', [0, 8.05, 0.5], [5, 0.25, 1.2], OLD_PATINA);
}

interface Rotunda {
  side: number;
  middle: number;
  at: (degrees: number) => LocalFrame;
}

function rotundaOutline({ side, middle }: Rotunda): OutlinePoint[] {
  const end = side > 0 ? 45 : 40;
  const outline: OutlinePoint[] = [];
  for (let i = 0; i <= 30; i++) {
    const angle = (-end + (i * end) / 15) * DEGREE;
    outline.push([middle + side * ROTUNDA_M * Math.cos(angle), -53 - ROTUNDA_M * Math.sin(angle)]);
  }
  const [along, first, last] = side > 0 ? [14.3, -37.4, -68.6] : [-16.2, -40, -66];
  return [[along, first], ...outline, [along, last]];
}

function rotundaProfile(side: number): ProfileStep[] {
  const isRight = side > 0;
  // prettier-ignore
  return [[0.25, isRight ? 3.6 : 9], [0.25, isRight ? 6.5 : 9.4, 0xb5b1a6], [0, isRight ? 6.6 : 9.5], [0, 22.7], [0.16, 22.8, LIGHT], [0.16, 23.3, LIGHT], [0.04, 23.4], [0.04, 24.5], [0.35, 24.7, LIGHT], [0.65, 25.1, LIGHT], [0.65, 25.75, LIGHT], [-0.8, 26, PATINA]];
}

/** White fields, niches with saints and tall windows around the rotunda */
function drawRotundaWall(work: AbbeyWork, rotunda: Rotunda): void {
  const { side } = rotunda;
  for (const angle of [-24, 24]) {
    for (let i = 0; i < 4; i++)
      rotunda
        .at(angle - 4.7 + i * 3.13)
        .part('part', [0, side > 0 ? 14.9 : 16, 0.0], [1.06, side > 0 ? 15 : 12.6, 0.16], WHITE);
    for (const up of side > 0 ? [12.9, 18.7] : [18.7]) {
      const frame = rotunda.at(angle);
      drawArch(frame, 'nische', [0, up, 0.09], [1.8, 4], [0xe3ddcf, 0xaeaba2]);
      frame.part('part', [0, up - 2.1, 0.3], [2.6, 0.28, 0.9], LIGHT);
      work.sculptor.figure(frame, [0, up - 1.95, 0.45], 2.9, 0xe9e6de);
    }
  }
  for (const angle of [-36.5, 0, 36.5]) {
    const frame = rotunda.at(angle);
    const width = angle ? 2.3 : 3.2;
    const [up, height] = angle || side < 0 ? [16.4, 11.6] : [18, 9.4];
    frame.part('hochfenster', [0, up, 0.16], [width, height / 5.3, 1]);
    frame.part('hochrahmen', [0, up, 0.06], [width, height / 5.3, 1.5], WHITE);
    frame.part('sturz', [0, up + height / 2 - width / 2, 0.1], [width * 1.62, width * 1.62, 1.6], LIGHT);
  }
}

const gableTop = (along: number): number => {
  const share = Math.min(1, Math.abs(along) / 5.6);
  return share > 0.72
    ? 27.4 - (share - 0.72) * 3
    : share > 0.5
      ? 27.4 + (0.72 - share) * 13
      : 30.3 + 2.1 * Math.sqrt(1 - (share / 0.5) ** 2);
};

/** Gable with the coat of arms over the middle of the rotunda */
function drawArmsGable(work: AbbeyWork, frame: LocalFrame): void {
  const { sculptor } = work;
  const front = (along: number): number => Math.sqrt(ROTUNDA_M * ROTUNDA_M - along * along) - ROTUNDA_M + 0.5;
  drawShield(sculptor, frame, {
    halfWidth: 5.6,
    bottom: 25.7,
    top: gableTop,
    front,
    thickness: 0.8,
    color: LIGHT,
    pieces: 44,
  });
  const random = createRandomFor(77);
  for (let i = 0; i < 26; i++) {
    const [angle, share] = [random() * 2 * Math.PI, Math.sqrt(random())];
    const place: [number, number, number] = [
      2.6 * share * Math.cos(angle),
      28.9 + 2 * share * Math.sin(angle),
      0.48,
    ];
    const lump: [number, number, number] = [0.12 + random() * 0.14, 0.32 + random() * 0.3, 0.2];
    sculptor.lump(frame, place, lump, [0xb5ab97, 0xc2b8a4][i % 2] ?? LIGHT, { tilt: (random() - 0.5) * 2.8 });
  }
  sculptor.lump(frame, [0, 28.8, 0.5], [0.85, 1.2, 0.26], 0xd6cdb9);
  for (const side of [-1, 1]) frame.part('augenring', [side * 4.75, 26.7, 0.55], [1, 1, 2], LIGHT);
}

// prettier-ignore
const DOOR_COLUMN: Ring[] = [[4.4, 0.5], [5.5, 0.5], [5.6, 0.4], [9.8, 0.34], [10, 0.5]];
// prettier-ignore
const DOOR_VASE: Ring[] = [[11.2, 0.35], [11.9, 0.25], [12.3, 0.42], [12.7, 0.3], [13.1, 0.1]];

/** Main door in the north with columns and vases */
function drawRotundaDoor(work: AbbeyWork, frame: LocalFrame): void {
  const { sculptor } = work;
  const stone = sculptor.materials.stone;
  drawArch(frame, 'tor', [0, 7.5, 0.75], [2.9, 5.6]);
  frame.part('part', [0, 7.6, 0.35], [5.6, 6.2, 0.7], LIGHT);
  for (const side of [-1, 1]) {
    sculptor.rings(frame.at, [side * 2.4, 1], DOOR_COLUMN, {
      sides: 10,
      roundness: 2,
      color: LIGHT,
      material: stone,
    });
    frame.part('part', [side * 2.4, 10.5, 0.9], [1.15, 1, 1.2], LIGHT);
    sculptor.rings(frame.at, [side * 2.2, 0.9], DOOR_VASE, {
      sides: 8,
      roundness: 2,
      color: DARK,
      material: stone,
    });
  }
  frame.part('part', [0, 11.1, 0.75], [6.6, 0.3, 1.7], LIGHT);
  sculptor.lump(frame, [0, 10.5, 1], [0.8, 0.7, 0.3], LIGHT);
  sculptor.lump(frame, [0, 11.9, 0.9], [0.8, 0.7, 0.4], DARK);
  for (const along of [-2.4, 2.4]) {
    const [x, , z] = frame.at(along, 0, 0.9);
    work.site.tools.addObstacle({ x, z }, 0.6);
  }
}

/** Rotunda: smooth round wall with white fields, niches with figures and a gable with the coat of arms */
function drawRotunda(work: AbbeyWork, cathedral: LocalFrame): void {
  for (const side of [1, -1]) {
    const middle = side > 0 ? 2 : -2.7;
    const at = (degrees: number): LocalFrame => {
      const angle = degrees * DEGREE;
      return cathedral.moved(
        middle + side * ROTUNDA_M * Math.cos(angle),
        -53 - ROTUNDA_M * Math.sin(angle),
        side * (Math.PI / 2 + angle),
      );
    };
    const rotunda = { side, middle, at };
    sweep(work.sculptor, cathedral, [rotundaOutline(rotunda), rotundaProfile(side)], 0xd0cec6, {
      isClosed: false,
      inside: [middle, -53],
      material: work.sculptor.materials.plaster,
    });
    drawRotundaWall(work, rotunda);
    drawArmsGable(work, at(0));
    if (side > 0) drawRotundaDoor(work, at(0));
  }
}

/** West side with the round choir, and the golden star on it */
function drawWestSide(work: AbbeyWork, cathedral: LocalFrame): void {
  for (const [along, out, sine, cosine] of [
    [5.35, -103.75, 0.64, -0.77],
    [-6, -103.9, -0.65, -0.76],
    [11, -99.5, 0, -1],
    [-11.3, -99.4, 0, -1],
  ] as const) {
    const frame = cathedral.moved(along, out, Math.atan2(sine, cosine));
    frame.part('hochfenster', [0, 15.6, sine ? 0.16 : 0.06], [1.8, 11 / 5.3, 1]);
    frame.part('hochrahmen', [0, 15.6, sine ? 0.1 : 0], [1.8, 11 / 5.3, 1], WHITE);
  }
  const top = cathedral.moved(-0.5, -103.9);
  work.sculptor.ball(top, [0, 41, 0], 0.35);
  drawRays(top, [0, 42.3, 0], 0.7);
}

/** Nave, rotunda and choir of the cathedral. */
export function drawCathedralBody(work: AbbeyWork, cathedral: LocalFrame): void {
  drawLongSides(cathedral);
  drawRotunda(work, cathedral);
  drawWestSide(work, cathedral);
}
