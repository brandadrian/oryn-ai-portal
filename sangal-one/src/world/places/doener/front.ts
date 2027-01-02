// The front in the lane: the painted shop window is cut out, a real window and an open door take its place
import type { Material } from 'three';
import type { DoenerContent } from '../../../content/schemas/doener';
import { cutOpening } from '../../../domain/city/wall-opening';
import type { CityBatch, Triangles } from '../../building-kit/city-batch';
import { WallFrame } from '../../building-kit/wall-frame';
import { DOOR, OPENING, ROOM, WINDOW, type ShopPlace } from './layout';

/** Parts of the front lie at most this far before or behind the wall */
const FRONT_M = 0.34;
const FRAME_COLOR = '#1d1e1f';
const SILL_COLOR = '#2b2b2a';
const STEP_COLOR = '#8f8a80';
const PILLAR_COLOR = '#b0a891';
/** The painted window of the neighbour begins behind this pillar */
const PILLAR = { from: 5.3, to: 6.34 };

const isAtFront = ({ frame }: ShopPlace, x: number, z: number): boolean =>
  Math.abs(frame.acrossOf(x, z)) < FRONT_M;

const NUMBERS_PER_CORNER = { position: 3, picture: 2 };

/** One triangle as corners: along, up, then place in the city and in the picture */
function readTriangle(
  [positions, uvs]: Triangles,
  index: number,
  { frame }: ShopPlace,
  base: number,
): number[][] {
  return [0, 1, 2].map((j) => {
    const at = (index * 3 + j) * NUMBERS_PER_CORNER.position;
    const pictureAt = (index * 3 + j) * NUMBERS_PER_CORNER.picture;
    const [x = 0, y = 0, z = 0] = positions.slice(at, at + NUMBERS_PER_CORNER.position);
    return [
      frame.alongOf(x, z),
      y - base,
      x,
      y,
      z,
      ...uvs.slice(pictureAt, pictureAt + NUMBERS_PER_CORNER.picture),
    ];
  });
}

function isBesideOpening(corners: readonly number[][]): boolean {
  const alongs = corners.map(([along = 0]) => along);
  return Math.max(...alongs) <= OPENING.left || Math.min(...alongs) >= OPENING.right;
}

function openTriangles(triangles: Triangles, place: ShopPlace, base: number): void {
  const count = triangles[0].length / (3 * NUMBERS_PER_CORNER.position);
  const kept: Triangles = [[], []];
  let isChanged = false;
  for (let index = 0; index < count; index++) {
    const corners = readTriangle(triangles, index, place, base);
    const isOnFront = corners.every(([, , x = 0, , z = 0]) => isAtFront(place, x, z));
    const isCut = isOnFront && !isBesideOpening(corners);
    isChanged ||= isCut;
    for (const corner of (isCut ? cutOpening(corners, OPENING) : [corners]).flat()) {
      kept[0].push(...corner.slice(2, 5));
      kept[1].push(...corner.slice(5));
    }
  }
  if (isChanged) [triangles[0], triangles[1]] = kept;
}

/** Takes the painted front out of everything the old town has drawn there. */
export function openFront(batch: CityBatch, place: ShopPlace, base: number): void {
  for (const triangles of batch.faces.values()) openTriangles(triangles, place, base);
  for (const part of batch.parts.values())
    part.copies = part.copies.filter(([{ elements }]) => {
      const [x = 0, y = 0, z = 0] = elements.slice(12, 15);
      const [along, up] = [place.frame.alongOf(x, z), y - base];
      const isInOpening = along > OPENING.left && along < OPENING.right && up < OPENING.top;
      return !(isInOpening && isAtFront(place, x, z));
    });
}

/** Frame of window and door, sill, step and the pillar beside the neighbour */
function drawFrame(wall: WallFrame, floorUp: number): void {
  const from = -wall.length / 2;
  const box = (
    [left, right]: readonly [number, number],
    [bottom, top]: readonly [number, number],
    [front, thick]: readonly [number, number],
    color: string,
  ): void => {
    wall.block(
      [from + (left + right) / 2, (bottom + top) / 2, front],
      [right - left, top - bottom, thick],
      color,
    );
  };
  const top = OPENING.top;
  const sill = floorUp + WINDOW.sill;
  box([WINDOW.from - 0.1, PILLAR.from], [-0.3, sill], [0.08, 0.3], SILL_COLOR);
  box([WINDOW.from - 0.1, PILLAR.from], [sill, sill + 0.05], [0.13, 0.4], FRAME_COLOR);
  box([0.3, DOOR.to + 0.1], [-0.3, floorUp - 0.005], [0.06, 0.4], STEP_COLOR);
  for (const post of [DOOR.from - 0.05, DOOR.to + 0.05, (WINDOW.from + WINDOW.to) / 2, WINDOW.to + 0.03])
    box([post - 0.05, post + 0.05], [floorUp, top], [0.06, 0.12], FRAME_COLOR);
  box(
    [DOOR.from, PILLAR.from],
    [floorUp + DOOR.height, floorUp + DOOR.height + 0.07],
    [0.06, 0.12],
    FRAME_COLOR,
  );
  box([0.4, PILLAR.from], [top - 0.08, top + 0.02], [0.08, 0.14], FRAME_COLOR);
  box([PILLAR.from, PILLAR.to], [-0.3, top + 0.02], [0.16, 0.4], PILLAR_COLOR);
}

/**
 * Dark walls behind the room. They belong to the old town and are always there, so that nobody looks through the house
 * while the room itself is not loaded.
 */
function drawShell(batch: CityBatch, place: ShopPlace, dark: Material): void {
  const { left, right, back, height } = ROOM;
  const [west, east, rear, top, low] = [left - 0.06, right + 0.06, back + 0.06, height + 0.06, -0.06];
  const corner = (along: number, depth: number, up: number) => place.at(along, depth, up);
  batch.quad(dark, [
    corner(west, rear, low),
    corner(east, rear, low),
    corner(east, rear, top),
    corner(west, rear, top),
  ]);
  batch.quad(dark, [
    corner(west, 0.1, low),
    corner(west, rear, low),
    corner(west, rear, top),
    corner(west, 0.1, top),
  ]);
  batch.quad(dark, [
    corner(east, rear, low),
    corner(east, 0.1, low),
    corner(east, 0.1, top),
    corner(east, rear, top),
  ]);
  batch.quad(dark, [
    corner(west, 0.1, low),
    corner(east, 0.1, low),
    corner(east, rear, low),
    corner(west, rear, low),
  ]);
  batch.quad(dark, [
    corner(west, rear, top),
    corner(east, rear, top),
    corner(east, 0.1, top),
    corner(west, 0.1, top),
  ]);
}

/** Call it after the houses of the old town are drawn and before they are joined. */
export function drawDoenerFront(
  batch: CityBatch,
  content: DoenerContent,
  place: ShopPlace,
  dark: Material,
): void {
  const { from, to, base, eave } = content.front;
  openFront(batch, place, base);
  const wall = new WallFrame(batch, {
    from: { x: from[0], z: from[1] },
    to: { x: to[0], z: to[1] },
    base,
    eave,
  });
  drawFrame(wall, content.floor - base);
  drawShell(batch, place, dark);
}
