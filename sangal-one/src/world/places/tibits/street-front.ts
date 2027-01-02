import type { TibitsFront } from '../../../content/schemas/tibits';
import { drawDormer } from './dormer';
import type { HouseDrawing } from './house-drawing';
import { Mason, type Opening } from '../../building-kit/masonry/mason';
import { drawPilaster } from './pilaster';
import { BAND, BAND_TOP, EAVE, GROUND, PILASTER_TOP, PLINTH_TOP, SECOND_FLOOR } from './storeys';
import { FlatSurface, type Span } from '../../building-kit/masonry/wall-surface';
import {
  drawHallWindow,
  drawWindowGroup,
  groupOpening,
  hallOpening,
  UPPER_FLOORS,
  type WindowGroup,
} from './windows';

const WINDOWS_PER_BAY = 3;
/** The staircase has its windows at other heights than the floors */
const STAIR_ROWS: readonly Span[] = [
  [6.9, 9.15],
  [9.35, 11.5],
  [11.7, SECOND_FLOOR[1]],
];
const SIDE_DOOR = { half: 0.85, up: [GROUND, 3.6], depth: 0.5, head: 2.6 } as const;
const END_PILASTER_M = 0.5;
const EAVE_OUT_M = 0.72;
const LETTERS_M = { length: 12.4, height: 0.78 };
/** Hangs on two rods, so far out that the round tower does not hide the name */
const SIGN = { back: 0.7, front: 1.65, size: 0.95, height: 4.35 };
const PIPE = 0x3b3733;
const BOARD = 0x26272a;

interface Front {
  house: HouseDrawing;
  mason: Mason;
  spec: TibitsFront;
  length: number;
  /** Upper windows of the bays and of the staircase */
  groups: WindowGroup[];
  stairs: WindowGroup | undefined;
}

const sideDoorOpening = (along: number): Opening => ({
  along: [along - SIDE_DOOR.half, along + SIDE_DOOR.half],
  up: SIDE_DOOR.up,
  depth: SIDE_DOOR.depth,
});

function drawWall({ mason, spec, length, groups, stairs }: Front): void {
  const openings = [...groups, ...(stairs ? [stairs] : [])].map(groupOpening);
  openings.push(...spec.bays.map(hallOpening));
  if (stairs) openings.push(sideDoorOpening(stairs.along));
  mason.wall([0, length], [GROUND, EAVE], openings);
}

/** Pilasters between the windows of the hall and narrow ones beside the outer windows */
function drawPilasters({ house, mason, spec }: Front): void {
  const openings = spec.bays.map((bay) => hallOpening(bay).along);
  const [first, last] = [openings[0], openings.at(-1)];
  if (!first || !last) return;
  const spans: Span[] = [
    [first[0] - END_PILASTER_M, first[0]],
    ...openings.slice(1).map(([left], index): Span => [openings[index]?.[1] ?? left, left]),
    [last[1], last[1] + END_PILASTER_M],
  ];
  for (const span of spans) drawPilaster(house, mason, span, [PLINTH_TOP, PILASTER_TOP]);
}

/** Plinth, band with the lettering and frieze. The staircase interrupts the lower two. */
function drawMouldings({ mason, length, stairs }: Front): void {
  const gaps = (opening: Opening | undefined): Span[] =>
    opening
      ? [
          [0, opening.along[0]],
          [opening.along[1], length],
        ]
      : [[0, length]];
  for (const along of gaps(stairs && sideDoorOpening(stairs.along)))
    mason.block({ along, up: [GROUND, PLINTH_TOP], out: [0, 0.08] });
  for (const along of gaps(stairs && groupOpening(stairs))) {
    mason.block({ along, up: BAND, out: [0, 0.07] });
    mason.block({ along, up: [BAND[1], BAND_TOP], out: [0, 0.2] });
  }
  mason.block({ along: [0, length], up: [14.02, 14.12], out: [0, 0.06] });
  mason.block({ along: [0, length], up: [14.3, 14.5], out: [0, 0.2] });
}

/** Light eaves board and the gutter */
function drawEave({ house, mason, spec, length }: Front): void {
  // The corner without the tower is closed by the boards of both fronts
  const left = spec.towerAt === 'start' ? 0 : -EAVE_OUT_M;
  const right = spec.towerAt === 'end' ? length : length + EAVE_OUT_M;
  const [middle, width] = [(left + right) / 2, right - left];
  mason.part('part', [middle, 14.67, EAVE_OUT_M], [width, 0.34, EAVE_OUT_M], house.colors.fascia);
  mason.part('trim', [middle, EAVE + 0.02, EAVE_OUT_M + 0.06], [width, 0.12, 0.16], house.colors.metal);
}

function drawLettering({ house, mason, spec }: Front): void {
  if (!spec.hasLettering) return;
  const [first = 0, last = 0] = [spec.bays[0], spec.bays.at(-1)];
  const middle = (first + last) / 2;
  const [half, up] = [LETTERS_M.length / 2, (BAND[0] + BAND[1]) / 2];
  const letters = mason.with(house.materials.frontLetters);
  // Two layers give the metal letters their thickness
  for (const out of [0.09, 0.12])
    letters.picture(
      [middle - half, middle + half],
      [up - LETTERS_M.height / 2, up + LETTERS_M.height / 2],
      out,
    );
}

function drawAwnings({ house, mason, spec }: Front): void {
  if (!spec.hasAwnings) return;
  const cloth = mason.with(house.materials.awning);
  for (const bay of spec.bays) {
    const { along } = hallOpening(bay);
    cloth.ledge(along, 2.86, [-0.18, 1.2], 2.36);
    cloth.face(along, [2.2, 2.36], 1.2);
    for (const end of along)
      mason.part('trim', [end, 2.34, 1.18], [0.05, 0.05, 1.18], house.colors.hallFrames);
  }
}

function drawSideDoor({ house, mason, stairs }: Front): void {
  if (!stairs) return;
  const { along, up } = sideDoorOpening(stairs.along);
  const [width, { doorFrames }] = [along[1] - along[0], house.colors];
  const out = -SIDE_DOOR.depth + 0.08;
  mason.with(house.materials.hallGlass).picture(along, up, -SIDE_DOOR.depth);
  for (const place of [along[0] + 0.05, stairs.along, along[1] - 0.05])
    mason.part('trim', [place, (up[0] + up[1]) / 2, out], [0.1, up[1] - up[0], 0.08], doorFrames);
  for (const height of [up[1] - 0.05, SIDE_DOOR.head])
    mason.part('trim', [stairs.along, height, out], [width, 0.1, 0.08], doorFrames);
}

/** Downpipe at the tower and the small sign across the front */
function drawTowerEnd({ house, mason, spec, length }: Front): void {
  if (!spec.towerAt) return;
  const isStart = spec.towerAt === 'start';
  const [pipe, sign] = isStart ? [0.14, 0.95] : [length - 0.14, length - 0.95];
  mason.part('part', [pipe, (GROUND + 14.4) / 2, 0.2], [0.12, 14.4 - GROUND, 0.12], PIPE);
  const { back, front, size, height } = SIGN;
  mason.part('part', [sign, height, front], [0.1, size, size], BOARD);
  for (const up of [height - size / 3, height + size / 3])
    mason.part('trim', [sign, up, back], [0.04, 0.04, back], BOARD);
  const letters = mason.with(house.materials.entranceLetters);
  for (const side of [-1, 1]) {
    // The name is read from both sides, its left end is towards the reader's left
    const [start, end] = side < 0 ? [back + 0.04, front - 0.04] : [front - 0.04, back + 0.04];
    letters.across(sign + side * 0.06, [4.25, 4.47], [start, end]);
  }
}

export function drawStreetFront(house: HouseDrawing, spec: TibitsFront): void {
  const [[x, z], [toX, toZ]] = [spec.from, spec.to];
  const surface = new FlatSurface({ x, z }, { x: toX, z: toZ }, house.content.foot);
  const mason = new Mason(house.main, surface, house.materials.stone);
  const groupAt = (along: number, rows: readonly Span[]): WindowGroup => ({
    along,
    count: WINDOWS_PER_BAY,
    rows,
  });
  const front: Front = {
    house,
    mason,
    spec,
    length: surface.ends[1],
    groups: spec.bays.map((bay) => groupAt(bay, UPPER_FLOORS)),
    stairs: spec.stairs === undefined ? undefined : groupAt(spec.stairs, STAIR_ROWS),
  };
  drawWall(front);
  drawPilasters(front);
  drawMouldings(front);
  drawEave(front);
  drawLettering(front);
  drawAwnings(front);
  drawSideDoor(front);
  drawTowerEnd(front);
  for (const bay of spec.bays) drawHallWindow(house, mason, bay);
  for (const group of front.groups) drawWindowGroup(house, mason, group);
  if (front.stairs) drawWindowGroup(house, mason, front.stairs);
  for (const along of [...spec.bays, ...(spec.stairs ? [spec.stairs] : [])]) drawDormer(house, mason, along);
}
