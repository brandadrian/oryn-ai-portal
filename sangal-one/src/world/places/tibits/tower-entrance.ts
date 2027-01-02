import type { HouseDrawing } from './house-drawing';
import type { Mason, Opening } from '../../building-kit/masonry/mason';
import { GROUND } from './storeys';
import type { Span } from '../../building-kit/masonry/wall-surface';

const LINTEL = 3.9;
/** Opening of the small round hall in front of the door */
export const PORTAL: Opening = { along: [-2.1, 2.1], up: [GROUND, LINTEL], depth: 1.6 };
/** Narrow openings on both sides of the entrance */
export const NICHE = {
  sides: [
    { along: [-5.25, -3.8], up: [GROUND, LINTEL], depth: 0.5 },
    { along: [3.8, 5.25], up: [GROUND, LINTEL], depth: 0.5 },
  ] as Opening[],
};
const RELIEF: Span = [4.2, 5.95];
const RELIEF_DEPTH_M = 0.3;
/** The square rises towards the tower, the steps end above it */
const FLOOR = 0.58;
const STEP = { up: 0.42, front: -0.12, back: -0.5 };
/** The door stands further in, where the round hall is narrower */
const DOOR = { half: 1.75, top: 3.45, head: 2.75 };
const LAMP = 0xfff0cf;
const SIGN = { half: 0.95, up: [3.2, 3.675] as Span, out: -0.1 };

/** The three panels of the relief, above the entrance and the two openings beside it */
export const reliefOpenings = (): Opening[] =>
  [PORTAL, ...NICHE.sides].map(({ along }) => ({ along, up: RELIEF, depth: RELIEF_DEPTH_M }));

/** Neutral stand-in for the protected relief: a frame, upright bars and plain pointed stones, no figures */
function drawRelief({ materials }: HouseDrawing, mason: Mason, { along, up }: Opening): void {
  const relief = mason.with(materials.relief);
  const [[left, right], [bottom, top]] = [along, up];
  const [width, middle] = [right - left, (bottom + top) / 2];
  const back = -RELIEF_DEPTH_M;
  relief.face(along, up, back);
  const edge = 0.09;
  for (const frame of [
    { along, up: [bottom, bottom + edge] },
    { along, up: [top - edge, top] },
    { along: [left, left + edge], up },
    { along: [right - edge, right], up },
  ] as const)
    relief.block({ ...frame, out: [back, back + 0.1] });
  const fields = Math.round(width / 0.7);
  const pitch = (width - 2 * edge) / fields;
  for (let field = 0; field < fields; field++) {
    const place = left + edge + (field + 0.5) * pitch;
    if (field)
      relief.block({
        along: [place - pitch / 2 - 0.05, place - pitch / 2 + 0.05],
        up,
        out: [back, back + 0.06],
      });
    relief.lozenge([place, middle, back], [pitch * 0.6, (top - bottom) * 0.66], 0.07);
  }
}

function drawDoor({ materials, colors, content }: HouseDrawing, mason: Mason): void {
  const back = -PORTAL.depth;
  const [left, right] = PORTAL.along;
  const { half, top, head } = DOOR;
  const { radius } = content.tower;
  const width = 2 * half * (1 - PORTAL.depth / radius);
  for (const along of [
    [left, -half],
    [half, right],
  ] as const)
    mason.face(along, [GROUND, LINTEL], back);
  mason.face([-half, half], [top, LINTEL], back);
  mason.with(materials.hallGlass).picture([-half, half], [FLOOR, top], back - 0.1);
  for (const share of [-1, -0.34, 0.34, 1])
    mason.part(
      'trim',
      [share * half, (FLOOR + top) / 2, back + 0.05],
      [0.13, top - FLOOR, 0.2],
      colors.doorFrames,
    );
  for (const up of [FLOOR + 0.06, head, top - 0.06])
    mason.part('trim', [0, up, back + 0.04], [width, 0.13, 0.2], colors.doorFrames);
}

/** Two steps, the floor of the round hall and its ceiling with lamps */
function drawHall(house: HouseDrawing, mason: Mason): void {
  const { along, depth } = PORTAL;
  mason.ledge(along, FLOOR, [-depth, STEP.back]);
  mason.face(along, [STEP.up, FLOOR], STEP.back);
  mason.ledge(along, STEP.up, [STEP.back, STEP.front]);
  mason.face(along, [GROUND, STEP.up], STEP.front);
  const near = mason.with(house.materials.stone, house.near);
  for (const place of [-1.3, 0, 1.3])
    near.part('trim', [place, LINTEL - 0.02, -0.75], [0.16, 0.03, 0.16], LAMP);
}

/** Plain name on a rail in the opening, without the sign of the company */
function drawName({ materials, colors, near }: HouseDrawing, mason: Mason): void {
  const letters = mason.with(materials.entranceLetters);
  for (const layer of [0, 0.03]) letters.picture([-SIGN.half, SIGN.half], SIGN.up, SIGN.out + layer);
  const rail = mason.with(materials.stone, near);
  rail.part('trim', [0, SIGN.up[0] + 0.1, SIGN.out - 0.05], [SIGN.half * 1.5, 0.03, 0.03], colors.hallFrames);
  for (const place of [-0.5, 0.5])
    rail.part(
      'trim',
      [place, (SIGN.up[0] + LINTEL) / 2, SIGN.out - 0.06],
      [0.03, LINTEL - SIGN.up[0], 0.03],
      colors.hallFrames,
    );
}

function drawNiche({ materials, colors }: HouseDrawing, mason: Mason, { along, up, depth }: Opening): void {
  mason.face(along, [up[0], 0.9], -depth);
  const middle = (along[0] + along[1]) / 2;
  const width = along[1] - along[0];
  mason.with(materials.hallGlass).picture(along, [0.9, up[1]], -depth);
  for (const place of [along[0] + 0.06, middle, along[1] - 0.06])
    mason.part('trim', [place, (0.9 + up[1]) / 2, -depth + 0.1], [0.1, up[1] - 0.9, 0.1], colors.doorFrames);
  for (const height of [0.96, 2.9, up[1] - 0.06])
    mason.part('trim', [middle, height, -depth + 0.1], [width, 0.1, 0.1], colors.doorFrames);
}

export function drawEntrance(house: HouseDrawing, mason: Mason): void {
  for (const opening of reliefOpenings()) drawRelief(house, mason, opening);
  drawHall(house, mason);
  drawDoor(house, mason);
  drawName(house, mason);
  for (const niche of NICHE.sides) drawNiche(house, mason, niche);
}
