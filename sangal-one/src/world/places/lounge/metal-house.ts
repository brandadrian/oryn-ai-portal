import type { Material } from 'three';
import type { Span } from '../../building-kit/masonry/wall-surface';
import { createFront, drawGlazing, openingOf, type HandFront, type WindowLook } from './hand-front';
import type { BankLetters } from './markings';
import type { LoungeSite } from './site';
import { drawShell, type LoungeWall } from './wall-edge';

/** Ground floor and four floors above it, in metres from the foot of a wall that is 18.95 m high */
const ROWS: readonly Span[] = [
  [0.25, 4.3],
  [4.95, 7.35],
  [8.35, 11.05],
  [12, 14.75],
  [15.7, 18.3],
];
const USUAL_M = 18.95;
const AXIS_M = 2.85;
const WINDOW_M = 1.8;
const SMALLEST_M = 1.4;
const DEPTH_M = 0.3;
const SINK_M = 0.6;
const LOW_WALL_M = 4;
const HIDDEN_WALL = 2;
const PICTURE_M = 2;
const SEED = 765;

const FRAME = 0x33393b;
const GLASS = 0xd6e0e6;
const BLIND = 0x43494c;
const BLIND_SHARE = 0.42;
const METAL = 0x9fa6a4;
const DARK_METAL = 0x5d4a46;

/** The entrance lies under the building: two floors are cut out of the front to the square */
const ENTRANCE = { from: 1.5, to: 16.2, top: 7.85, depth: 1.9, startsAt: { x: -271.7, z: 312.8 } };
const DOORS: Span = [7.2, 12];
const BEHIND: Span = [0.1, 3.6];

const glazing = (out: number): WindowLook => ({ out, frame: FRAME, frameWidth: 0.09, glass: GLASS });

const isHidden = (wall: LoungeWall): boolean => ((wall[7] ?? 0) & HIDDEN_WALL) !== 0;
const isEntranceWall = ([x = 0, z = 0]: LoungeWall): boolean =>
  Math.hypot(x - ENTRANCE.startsAt.x, z - ENTRANCE.startsAt.z) < 1;
const lengthOf = ([x = 0, z = 0, toX = 0, toZ = 0]: LoungeWall): number => Math.hypot(toX - x, toZ - z);

/** Windows of all floors, in regular axes */
function windowsOf({ length, height }: HandFront): { along: Span; up: Span }[] {
  const count = Math.max(1, Math.round(length / AXIS_M));
  const axis = length / count;
  const half = Math.min(WINDOW_M, axis * 0.66) / 2;
  const scale = height / USUAL_M;
  return ROWS.flatMap(([bottom, top]) =>
    Array.from({ length: count }, (_, i) => ({
      along: [(i + 0.5) * axis - half, (i + 0.5) * axis + half] as const,
      up: [bottom * scale, top * scale] as const,
    })),
  );
}

/** Glass with a narrow side part for air, or the dark slats in front of it */
function drawWindow(front: HandFront, along: Span, up: Span, out = -DEPTH_M): void {
  const { mason, near, random } = front;
  drawGlazing(front, [along, up], glazing(out));
  const side = along[1] - (along[1] - along[0]) * 0.28;
  near.part('trim', [side, (up[0] + up[1]) / 2, out + 0.06], [0.07, up[1] - up[0], 0.06], FRAME);
  if (random() > BLIND_SHARE) return;
  const closed = (up[1] - up[0]) * (random() < 0.7 ? 1 : 0.45);
  const width = along[1] - along[0];
  mason.part(
    'trim',
    [(along[0] + along[1]) / 2, up[1] - closed / 2, out + 0.13],
    [width, closed, 0.04],
    BLIND,
  );
}

/** Space under the building with the doors of the bank and the name */
function drawEntrance(front: HandFront, sign: Material, uprightSign: Material): void {
  const { mason, near } = front;
  const { from, to, top, depth } = ENTRANCE;
  mason.face([from, to], [-SINK_M, top], -depth);
  const out = -depth + 0.02;
  const axis = (to - from) / 5;
  for (let i = 0; i < 5; i++) {
    const along: Span = [from + (i + 0.16) * axis, from + (i + 0.84) * axis];
    drawWindow(front, along, [4.95, 7.3], out);
    if (along[1] < DOORS[0] || along[0] > DOORS[1]) drawWindow(front, along, BEHIND, out);
  }
  const [middle, width] = [(DOORS[0] + DOORS[1]) / 2, DOORS[1] - DOORS[0]];
  mason.part('part', [middle, 1.8, -depth + 0.5], [width + 0.5, 4.2, 0.45], DARK_METAL);
  const doors = -depth + 0.52;
  mason.part('pane', [middle, 1.5, doors], [width, 2.9, 1], 0xe4eaec);
  for (let bar = -2; bar <= 2; bar++)
    near.part('trim', [middle + (bar * width) / 4, 1.5, doors + 0.06], [0.07, 2.9, 0.06], METAL);
  mason.part('part', [middle, 3.25, 0.1], [width + 0.9, 0.14, depth], METAL);
  mason.with(sign).picture([middle - 1.6, middle + 1.6], [3.34, 3.74], -depth + 0.54);
  mason.with(uprightSign).picture([0.02, 0.5], [14.4, 18.2], 0.06);
}

function drawMetalFront(site: LoungeSite, wall: LoungeWall, seed: number, letters: BankLetters): void {
  const front = createFront(site, wall, { material: site.surfaces.slats, seed, pictureWidth: PICTURE_M });
  const { mason, length, height } = front;
  const hall = isEntranceWall(wall)
    ? openingOf([ENTRANCE.from, ENTRANCE.to], [-SINK_M, ENTRANCE.top], ENTRANCE.depth)
    : undefined;
  const windows = (length < SMALLEST_M ? [] : windowsOf(front)).filter(
    ({ along, up }) => !hall || up[0] > hall.up[1] || along[0] > hall.along[1] || along[1] < hall.along[0],
  );
  const openings = windows.map(({ along, up }) => openingOf(along, up, DEPTH_M));
  mason.wall([0, length], [-SINK_M, height], hall ? [hall, ...openings] : openings);
  for (const { along, up } of windows) drawWindow(front, along, up);
  if (!hall) return;
  const { bankSign } = site.place.buildings;
  drawEntrance(front, letters.get(bankSign), letters.get(bankSign, true));
}

/** Long windows of the storey on the roof, on the measured wall */
function drawTopStorey(site: LoungeSite, wall: LoungeWall, seed: number): void {
  const front = createFront(site, wall, { material: site.surfaces.slats, seed });
  const count = Math.max(1, Math.round(front.length / AXIS_M));
  for (let i = 0; i < count; i++) {
    const middle = ((i + 0.5) * front.length) / count;
    drawGlazing(
      front,
      [
        [middle - 0.95, middle + 0.95],
        [0.9, 2.5],
      ],
      glazing(0.02),
    );
  }
}

/** House of the bank in a dress of grey metal, with the entrance to the square */
export function drawMetalHouse(site: LoungeSite, letters: BankLetters): void {
  const { batch, tile, surfaces, place } = site;
  const materials: [Material, Material] = [surfaces.slats, surfaces.flatRoof];
  const walls = drawShell(batch, tile, place.buildings.metal, materials, (wall) => !isHidden(wall));
  for (const [i, wall] of walls.entries())
    if (!isHidden(wall)) drawMetalFront(site, wall, SEED + i, letters);
    else if ((wall[5] ?? 0) - (wall[4] ?? 0) < LOW_WALL_M && lengthOf(wall) > AXIS_M)
      drawTopStorey(site, wall, SEED + i);
}
