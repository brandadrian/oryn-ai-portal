import { createRandomFor } from '../../../../shared/random';
import type { AbbeyWork } from './abbey-work';
import type { LocalFrame } from './local-frame';
import {
  drawArch,
  drawRays,
  drawRoundWindow,
  drawShield,
  sweep,
  type OutlinePoint,
  type ProfileStep,
} from './profiles';
import { GREY } from './cathedral-towers';
import { LIGHT, SAND, type Ring } from './sculptor';

const PATINA = 0x6f8f80;
const HALF_M = 5.6;
const INSIDE: OutlinePoint = [0, -30];

type Curve = (along: number) => number;
/** How far the curved middle stands out between the towers */
const wave = (along: number, base: number, reach: number): number =>
  base + reach * (0.5 + 0.5 * Math.cos(Math.PI * Math.max(-1, Math.min(1, along / HALF_M)))) ** 0.85;
const lower: Curve = (along) => wave(along, 3.2, 3.1);
const upper: Curve = (along) => wave(along, 2.5, 2.1);
const lineOf = (curve: Curve): OutlinePoint[] =>
  Array.from({ length: 25 }, (_, i) => {
    const along = -HALF_M + (i * 11.2) / 24;
    return [along, curve(along)];
  });
/** Frame on the curve, turned along it */
const onCurve = (cathedral: LocalFrame, curve: Curve, along: number): LocalFrame => {
  const step = 0.05;
  const slope = (curve(along - step) - curve(along + step)) / (2 * step);
  return cathedral.moved(along, curve(along), Math.atan2(slope, 1));
};
/** Upper edge of the shield */
const crown: Curve = (along) => {
  const share = Math.min(1, Math.abs(along) / HALF_M);
  return 32.4 + 5.9 * (0.5 + 0.5 * Math.cos(Math.PI * share)) + 0.35 * Math.sin(2 * Math.PI * share) ** 2;
};

// prettier-ignore
const LOWER_PROFILE: ProfileStep[] = [[0.35, 3.6], [0.35, 7], [0, 7.3], [0, 18.9], [0.1, 19, LIGHT], [0.1, 20.4], [0.3, 20.6, LIGHT], [0.3, 21.5], [0.65, 21.9, LIGHT], [0.95, 22.4, LIGHT], [0.95, 22.85, LIGHT], [0, 22.95]];
// prettier-ignore
const UPPER_PROFILE: ProfileStep[] = [[0.15, 22.8], [0.15, 24], [0, 24.1, LIGHT], [0, 28.7], [0.12, 28.8, LIGHT], [0.12, 29.6], [0.45, 30.1, LIGHT], [0.55, 30.5, LIGHT], [0, 30.7, LIGHT]];
// prettier-ignore
const PILLAR: Ring[] = [[7.5, 0.82], [7.8, 0.78], [8, 0.68], [11.6, 0.68], [11.7, 0.78, LIGHT], [12, 0.78, LIGHT], [12.1, 0.62], [18, 0.55], [18.1, 0.62, LIGHT], [18.7, 0.72, LIGHT], [19.2, 0.95, LIGHT]];

/** Copper cover of the ledge and a balustrade in the middle */
function drawLedge(work: AbbeyWork, cathedral: LocalFrame): void {
  const [bottom, top] = [lineOf(lower), lineOf(upper)];
  for (let i = 1; i < bottom.length; i++) {
    const [[a0, a1], [b0, b1]] = [bottom[i - 1] ?? [0, 0], bottom[i] ?? [0, 0]];
    const [[c0, c1], [d0, d1]] = [top[i] ?? [0, 0], top[i - 1] ?? [0, 0]];
    cathedral.polygon(work.sculptor.materials.sheet, PATINA, [
      [a0, 22.95, a1],
      [b0, 22.95, b1],
      [c0, 22.95, c1],
      [d0, 22.95, d1],
    ]);
    const frame = onCurve(cathedral, lower, (b0 + a0) / 2);
    const length = Math.hypot(b0 - a0, b1 - a1);
    if (Math.abs(b0 - 0.24) < 5) {
      frame.part('part', [0, 23.9, 0.45], [length + 0.1, 0.16, 0.3], 0xe6e1d4);
      frame.part('part', [0, 23.02, 0.45], [length + 0.1, 0.14, 0.3], 0xe6e1d4);
      for (const share of [-0.25, 0.25])
        frame.part('trim', [share * length, 23.45, 0.45], [0.15, 0.75, 0.15], 0xe6e1d4);
    }
  }
}

/** Three doors with windows above them, and two pillars with saints */
function drawDoorsAndPillars(work: AbbeyWork, cathedral: LocalFrame): void {
  const { sculptor } = work;
  for (const along of [0, -3.85, 3.85]) {
    const frame = onCurve(cathedral, lower, along);
    const width = along ? 1.5 : 1.8;
    drawArch(frame, 'gitter', [0, 8.6, 0], [width, 3.2]);
    sculptor.gableField(frame, [0, 10.9, 0.15], [width * 1.75, 0.8]);
    drawArch(frame, 'arch', [0, 13.9, 0], [width, 3.2], [LIGHT, 0xc8ccd0]);
    for (let i = -2; i < 3; i++)
      frame.part('trim', [i * width * 0.2, 13.7, 0.1], [0.05, 2.9, 0.05], 0xd8d8d4);
    frame.part('part', [0, 12.1, 0.15], [width * 1.5, 0.22, 0.5], LIGHT);
    frame.part('part', [0, 16, 0.15], [width * 1.6, 0.2, 0.5], LIGHT);
    drawRoundWindow(frame, [0, 17.6, 0], [width * 0.72, 1.9]);
  }
  for (const along of [-2.15, 2.15]) {
    const frame = onCurve(cathedral, lower, along);
    const out = 0.15;
    frame.part('part', [0, 5.5, out], [1.7, 3.8, 1.7], GREY);
    frame.part('part', [0, 7.35, out], [1.85, 0.3, 1.85], LIGHT);
    sculptor.rings(frame.at, [0, out], PILLAR, {
      sides: 14,
      roundness: 2,
      color: LIGHT,
      material: sculptor.materials.stone,
    });
    for (let i = 0; i < 9; i++)
      sculptor.lump(
        frame,
        [0.66 * Math.sin((i * Math.PI) / 4.5), 18.7, out + 0.66 * Math.cos((i * Math.PI) / 4.5)],
        [0.2, 0.42, 0.2],
        LIGHT,
      );
    for (const [up, width, height] of [
      [19.9, 1.5, 1.4],
      [21.1, 1.85, 1],
      [22.2, 2.5, 0.6],
      [22.65, 2.9, 0.4],
    ] as const)
      frame.part('part', [0, up, out + 0.1], [width, height, width], up > 22 ? LIGHT : SAND);
    frame.part('part', [0, 23.5, 0.45], [1.15, 1.3, 1.15], LIGHT);
    frame.part('part', [0, 24.2, 0.45], [1.35, 0.2, 1.35], LIGHT);
    sculptor.figure(frame, [0, 24.3, 0.45], 2.9, 0xa39a88, along > 0);
  }
}

function drawUpperMiddle(work: AbbeyWork, cathedral: LocalFrame): void {
  const { sculptor } = work;
  const middle = onCurve(cathedral, upper, 0);
  drawArch(middle, 'laden', [0, 25.6, 0], [1.5, 2.9], [LIGHT, 0x7c2f22]);
  sculptor.gableField(middle, [0, 27.4, 0.1], [2.3, 0.8]);
  for (const along of [-4.5, -2.1, 2.1, 4.5]) {
    const frame = onCurve(cathedral, upper, along);
    sculptor.lump(frame, [0, 28.6, 0.05], [0.42, 0.5, 0.25], LIGHT);
    sculptor.lump(frame, [0, 27.8, 0.05], [0.26, 0.5, 0.18], LIGHT);
    sculptor.lump(frame, [0, 27.1, 0.05], [0.14, 0.4, 0.12], LIGHT);
  }
}

/** Shield with a cloud of stone lumps and five saints, two more on the ends */
function drawShieldWithSaints(work: AbbeyWork, cathedral: LocalFrame): void {
  const { sculptor } = work;
  drawShield(sculptor, cathedral, {
    halfWidth: HALF_M,
    bottom: 30.6,
    top: crown,
    front: upper,
    thickness: 0.9,
    color: SAND,
  });
  const random = createRandomFor(1766);
  for (let i = 0; i < 66; i++) {
    const [angle, share] = [random() * 2 * Math.PI, Math.sqrt(random())];
    const along = 2.7 * share * Math.cos(angle) * (1.1 - 0.2 * Math.sin(angle));
    const up = 33.6 + 2.5 * share * Math.sin(angle);
    if (up > crown(along) - 0.5) continue;
    const frame = onCurve(cathedral, upper, along);
    const size = 0.13 + random() * 0.17;
    const lump: [number, number, number] = [size, size * (1.6 + random() * 1.6), 0.16 + random() * 0.22];
    const color = [0xaca28e, 0xb9af9b, 0xa0967f][i % 3] ?? SAND;
    sculptor.lump(frame, [0, up, 0.04], lump, color, { tilt: (random() - 0.5) * 2.6 });
  }
  for (const [along, up, height] of [
    [0, 34.6, 2.3],
    [-1, 33, 2],
    [1.05, 33, 2],
    [-1.9, 32, 1.5],
    [1.95, 32, 1.5],
  ] as const)
    sculptor.figure(onCurve(cathedral, upper, along), [0, up - 0.9, 0.1], height, 0xb9af9b);
  for (const side of [-1, 1]) {
    const frame = onCurve(cathedral, upper, side * 4.75);
    frame.part('augenring', [0, 31.7, 0.12], [1, 1, 2], LIGHT);
    sculptor.lump(frame, [0, 31.7, 0.1], [0.3, 0.3, 0.2], LIGHT);
    sculptor.figure(onCurve(cathedral, upper, side * 3.55), [0, crown(3.55) + 0.2, -0.4], 1.9, 0xa39a88);
  }
}

// prettier-ignore
const LANTERN_ROOF: readonly (readonly [number, number])[] = [[3.6, 1.2], [3.9, 0.85], [4.2, 0.95], [4.6, 1.15], [5, 1.02], [5.4, 0.6], [5.7, 0.68], [6, 0.55], [6.5, 0.2], [7.6, 0.06]];

/** Small tower on the gable */
function drawGableLantern(work: AbbeyWork, frame: LocalFrame, up: number, scale: number): void {
  const piece = (
    along: number,
    height: number,
    out: number,
    size: readonly [number, number, number],
    color: number,
  ): void => {
    frame.part(
      'part',
      [along, up + height * scale, out],
      [size[0] * scale, size[1] * scale, size[2] * scale],
      color,
    );
  };
  piece(0, 0.15, 0, [2.3, 0.5, 2.3], LIGHT);
  piece(0, 0.55, 0, [2, 0.5, 2], SAND);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) piece(i * 0.72 * scale, 1.95, j * 0.72 * scale, [0.38, 2.5, 0.38], LIGHT);
  piece(0, 3.3, 0, [2.1, 0.35, 2.1], LIGHT);
  piece(0, 3.55, 0, [2.4, 0.2, 2.4], PATINA);
  const rings = LANTERN_ROOF.map(([height, radius]): Ring => [up + height * scale, radius * scale]);
  work.sculptor.rings(frame.at, [0, 0], rings, { sides: 14, roundness: 2.6, color: PATINA });
  work.sculptor.ball(frame, [0, up + 7.5 * scale, 0], 0.3 * scale);
  drawRays(frame, [0, up + 8.8 * scale, 0], 0.65 * scale);
}

/** The curved middle of the front between the two towers, with its shield and the small tower on the gable. */
export function drawCathedralFront(work: AbbeyWork, cathedral: LocalFrame): void {
  sweep(work.sculptor, cathedral, [lineOf(lower), LOWER_PROFILE], SAND, { isClosed: false, inside: INSIDE });
  sweep(work.sculptor, cathedral, [lineOf(upper), UPPER_PROFILE], SAND, { isClosed: false, inside: INSIDE });
  drawLedge(work, cathedral);
  drawDoorsAndPillars(work, cathedral);
  drawUpperMiddle(work, cathedral);
  drawShieldWithSaints(work, cathedral);
  drawGableLantern(work, cathedral.moved(0, 3.9), 38.2, 0.85);
}
