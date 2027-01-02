import type { HouseDrawing } from './house-drawing';
import type { Mason, Opening } from '../../building-kit/masonry/mason';
import { FIRST_FLOOR, HALL, HALL_WINDOW, LOW_WINDOW, SECOND_FLOOR } from './storeys';
import type { Span } from '../../building-kit/masonry/wall-surface';

/** Tall narrow windows side by side and above each other, with stone between them */
export interface WindowGroup {
  /** Middle of the group along the front */
  along: number;
  /** Windows side by side */
  count: number;
  /** One height per floor, from the bottom */
  rows: readonly Span[];
}

export const UPPER_FLOORS: readonly Span[] = [FIRST_FLOOR, SECOND_FLOOR];

const WINDOW_M = 0.68;
const MULLION_M = 0.26;
/** Stepped edge of the stone around a group */
const STEP_M = 0.12;
const GROUP_DEPTH_M = 0.34;
const GLASS_TINT = 0xdde3e6;
const BLIND = 0xd6d3ca;
const CURTAIN_SHARE = 0.25;
const BLIND_SHARE = 0.3;
const TRANSOM = 0.74;
const BAR_M = 0.06;
const LOZENGE_MIN_M = 0.6;

const widthOf = (count: number): number => count * WINDOW_M + (count - 1) * MULLION_M + 2 * STEP_M;

export function groupOpening({ along, count, rows }: WindowGroup): Opening {
  const half = widthOf(count) / 2;
  const [bottom = 0, top = 0] = [rows[0]?.[0], rows.at(-1)?.[1]];
  return { along: [along - half, along + half], up: [bottom, top], depth: GROUP_DEPTH_M };
}

/** Frame, transom and the bar above it, seen from nearby */
function drawSash(house: HouseDrawing, mason: Mason, along: number, [bottom, top]: Span): void {
  const near = mason.with(house.materials.stone, house.near);
  const { upperFrames } = house.colors;
  const [height, out] = [top - bottom, -GROUP_DEPTH_M + BAR_M];
  const transom = bottom + height * TRANSOM;
  const middle = (bottom + top) / 2;
  for (const side of [-1, 1])
    near.part(
      'trim',
      [along + (side * (WINDOW_M - BAR_M)) / 2, middle, out],
      [BAR_M, height, BAR_M],
      upperFrames,
    );
  for (const up of [bottom + BAR_M / 2, transom, top - BAR_M / 2])
    near.part('trim', [along, up, out], [WINDOW_M, BAR_M, BAR_M], upperFrames);
  near.part('trim', [along, (transom + top) / 2, out], [BAR_M / 2, top - transom, BAR_M], upperFrames);
}

function drawGlass(house: HouseDrawing, mason: Mason, along: number, [bottom, top]: Span): void {
  const height = top - bottom;
  const kind = house.random() < CURTAIN_SHARE ? 'curtain' : 'pane';
  mason.part(kind, [along, (bottom + top) / 2, -GROUP_DEPTH_M + 0.01], [WINDOW_M, height, 1], GLASS_TINT);
  if (house.random() > BLIND_SHARE) return;
  const closed = height * (0.3 + house.random() * 0.7);
  mason.part('trim', [along, top - closed / 2, -GROUP_DEPTH_M + 0.1], [WINDOW_M, closed, 0.03], BLIND);
}

/** Stone between two floors with its pointed ornament */
function drawSpandrel(house: HouseDrawing, mason: Mason, along: number, [bottom, top]: Span): void {
  const out = -GROUP_DEPTH_M / 2;
  const width = WINDOW_M + MULLION_M;
  mason.block({
    along: [along - width / 2, along + width / 2],
    up: [bottom, top],
    out: [-GROUP_DEPTH_M, out],
  });
  mason.block({
    along: [along - width / 2, along + width / 2],
    up: [top - 0.1, top],
    out: [out, out + 0.07],
  });
  if (top - bottom > LOZENGE_MIN_M)
    mason
      .with(house.materials.stone, house.near)
      .lozenge([along, (bottom + top - 0.1) / 2, out], [WINDOW_M * 0.62, (top - bottom) * 0.72], 0.09);
}

/** Everything inside the opening of a group. The hole itself belongs to the wall. */
export function drawWindowGroup(house: HouseDrawing, mason: Mason, group: WindowGroup): void {
  const { along, up } = groupOpening(group);
  for (const [edge, inner] of [
    [along[0], along[0] + STEP_M],
    [along[1] - STEP_M, along[1]],
  ] as const)
    mason.block({ along: [edge, inner], up, out: [-GROUP_DEPTH_M, -0.14] });
  const pitch = WINDOW_M + MULLION_M;
  for (let i = 0; i < group.count; i++) {
    const middle = group.along + (i - (group.count - 1) / 2) * pitch;
    if (i) {
      const mullion: Span = [middle - pitch / 2 - MULLION_M / 2, middle - pitch / 2 + MULLION_M / 2];
      mason.block({ along: mullion, up, out: [-GROUP_DEPTH_M, -0.06] });
    }
    for (const [index, row] of group.rows.entries()) {
      drawGlass(house, mason, middle, row);
      drawSash(house, mason, middle, row);
      const above = group.rows[index + 1];
      if (above) drawSpandrel(house, mason, middle, [row[1], above[0]]);
    }
  }
}

const HALL_HALF_M = 1.48;
const HALL_DEPTH_M = 0.45;
/** Share of the two narrow lights beside the wide pane */
const SIDE_LIGHT = 0.22;
const HALL_TRANSOM = 5.4;
const HALL_BAR_M = 0.1;

export const hallOpening = (along: number): Opening => ({
  along: [along - HALL_HALF_M, along + HALL_HALF_M],
  up: HALL,
  depth: HALL_DEPTH_M,
});

/** Tall window of the former banking hall above a low one, in three parts */
export function drawHallWindow(house: HouseDrawing, mason: Mason, middle: number): void {
  const { along } = hallOpening(middle);
  const glass = mason.with(house.materials.hallGlass);
  glass.picture(along, HALL_WINDOW, -HALL_DEPTH_M);
  glass.picture(along, LOW_WINDOW, -HALL_DEPTH_M);
  mason.face(along, [HALL[0], LOW_WINDOW[0]], -HALL_DEPTH_M);
  mason.block({ along, up: [LOW_WINDOW[1], HALL_WINDOW[0]], out: [-HALL_DEPTH_M, -0.2] });
  const width = along[1] - along[0];
  const { hallFrames } = house.colors;
  for (const [bottom, top] of [LOW_WINDOW, HALL_WINDOW]) {
    for (const share of [0, SIDE_LIGHT, 1 - SIDE_LIGHT, 1]) {
      const place = along[0] + HALL_BAR_M / 2 + share * (width - HALL_BAR_M);
      mason.part(
        'trim',
        [place, (bottom + top) / 2, -HALL_DEPTH_M + 0.12],
        [HALL_BAR_M, top - bottom, 0.12],
        hallFrames,
      );
    }
    for (const up of [bottom + HALL_BAR_M / 2, top - HALL_BAR_M / 2])
      mason.part('trim', [middle, up, -HALL_DEPTH_M + 0.11], [width, HALL_BAR_M, 0.11], hallFrames);
  }
  mason.part('trim', [middle, HALL_TRANSOM, -HALL_DEPTH_M + 0.14], [width, HALL_BAR_M, 0.14], hallFrames);
}
