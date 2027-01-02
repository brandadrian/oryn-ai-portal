import { dressWall, type DressLook } from './dress';
import { REVEAL, STONE } from './main-building-axes';
import { drawPortalDoor, drawWallLantern } from './portal-door';
import { drawRaisedLetters } from './raised-letters';
import { drawRoughStones, type FreeSpan } from './rough-stones';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { WallPlane, type StationWall } from './wall-plane';

/** Corner projections: from, to and the side of the round clock */
const CORNERS: [number, number, number, number, number][] = [
  [-524.6, 132.9, -519.5, 126.9, -1],
  [-554.4, 165, -548.3, 160.8, 1],
];

const ROUGH_STONE = 0xada38f;
const LETTERS = { height: 0.5, color: 0x33363a };
const LOOK: DressLook = {
  axis: 4.2,
  groundFloor: 5,
  floor: 4.3,
  windowWidth: 1.15,
  group: 2,
  stone: STONE,
  plinth: ROUGH_STONE,
  reveal: REVEAL,
  hasRoughFoot: true,
};

function drawCornerWindows(plane: WallPlane, out: number): void {
  plane.window({ along: 0, y: 7.3, width: 2.5, height: 6.8 }, STONE, { bars: 5, rows: 10, out });
  plane.window({ along: 0, y: 13, width: 2.5, height: 2.1 }, STONE, { bars: 5, rows: 3, out });
  for (const along of [-0.75, 0.75])
    plane.window({ along, y: 16.3, width: 1.15, height: 1.7 }, STONE, { bars: 2, rows: 3, out });
  plane.arch({ along: 0, y: 19.9, width: 2.6, height: 1.5 }, STONE, plane.depth(0, 19.6) + 0.03);
}

/** Corner projections: tall narrow window, two floors above, attic with a half-round window, round clock and sign */
export function drawCorners(site: StationSite, look: StationLook, walls: readonly StationWall[]): void {
  const { ashlar, clockWhite, stationName } = look.materials;
  for (const [x, z, toX, toZ, side] of CORNERS) {
    const plane = new WallPlane(site, [x, z, toX, toZ], walls, REVEAL);
    const out = plane.depth(0, 8, 3) + 0.03;
    const length = plane.length;
    drawCornerWindows(plane, out);
    plane.add('part', [0, 18, out + 0.5], [length + 1.3, 0.5, 1], STONE);
    plane.add('part', [0, 18.4, out + 0.75], [length + 1.7, 0.3, 1.4], STONE);
    plane.add('part', [0, 15.05, out + 0.1], [length, 0.3, 0.3], STONE);
    plane.add('part', [0, 4.1, out + 0.1], [length, 0.3, 0.3], STONE);
    plane.add('part', [0, 0.9, out + 0.1], [length, 2.8, 0.3], 0xaca18a);
    plane.quad(ashlar, [-length / 2, length / 2], [-0.5, 2.3], out + 0.262, [1.6, 0.9]);
    drawRoughStones(plane, { bottom: -0.3, top: 2.2, rows: 5, color: ROUGH_STONE, out: out + 0.25 });
    drawRaisedLetters(plane, look.place.labels.operator, [0, 3.2, out + 0.1], LETTERS);
    plane.add('part', [0, 2.35, out + 0.2], [length + 0.2, 0.22, 0.56], STONE);
    const along = side * 3.1;
    const clockOut = plane.depth(along, 11) + 0.7;
    plane.quad(clockWhite, [along - 0.85, along + 0.85], [10.1, 11.8], clockOut);
    plane.add('stCyl', [along, 10.95, clockOut - 0.12], [0.3, 0.3, 0.3], 0x2b2e31);
    plane.quad(stationName, [-1.5, 1.5], [11.1, 11.65], out + 0.3);
  }
}

/** North-east side, south-west end and the side to the platforms */
const isLongSide = (wall: StationWall): boolean =>
  wall.length > 11 && wall.base < 1 && wall.eave < 19 && wall.length < 70 && wall.toX - wall.x !== 0;
const isWestEnd = (wall: StationWall): boolean =>
  wall.length > 4 && wall.length < 10 && wall.base < 1 && wall.eave > 14 && wall.x < -588;

/** North-east side, south-west end and the side to the platforms */
export function dressSides(site: StationSite, walls: readonly StationWall[]): void {
  for (const wall of walls)
    if (isLongSide(wall)) {
      const isFront = Math.sin(wall.turn) * 0.762 + Math.cos(wall.turn) * 0.648 > 0.8;
      if (!isFront) dressWall(site, wall, { ...LOOK, top: wall.eave });
    }
  for (const wall of walls)
    if (isWestEnd(wall)) dressWall(site, wall, { ...LOOK, axis: 4, top: Math.min(wall.eave, 17.9) });
  for (const wall of walls) if (wall.length > 70) dressWall(site, wall, { ...LOOK, top: wall.eave });
}

function drawColonnadeBays(plane: WallPlane, look: StationLook, [bays, step]: [number, number]): void {
  for (let i = 0; i < bays; i++) {
    const along = (i + 0.5) * step - plane.length / 2;
    if (i % 4 === 1) {
      drawPortalDoor(plane, look, { along, bottom: 0.15, width: 1.86, height: 3.05, out: 0.06 });
      for (const side of [-1, 1]) {
        plane.add('part', [along + side * 1.3, 1.6, 0.25], [0.5, 3.6, 0.8], STONE);
        drawWallLantern(plane, [along + side * 1.3, 2.5, 0.65]);
      }
      plane.add('part', [along, 3.6, 0.6], [3.6, 0.45, 1.4], STONE);
      plane.add('stBox', [along, 0.02, 0.9], [3, 0.25, 1.4], 0xa39a86);
      plane.window({ along, y: 5, width: 2.3, height: 1.5 }, STONE, { bars: 4, rows: 2, out: 0.03 });
    } else plane.window({ along, y: 3, width: 2.5, height: 4.6 }, STONE, { bars: 4, rows: 6, out: 0.03 });
    plane.window({ along, y: 8.2, width: 2.7, height: 2 }, STONE, { bars: 4, rows: 2, out: 0.03 });
  }
}

/** Doors with their pillars, where the foot of the wing has no rough stones */
const doorSpans = (length: number, [bays, step]: [number, number]): FreeSpan[] =>
  Array.from({ length: bays }, (_, bay) => bay)
    .filter((bay) => bay % 4 === 1)
    .map((bay) => ({ along: (bay + 0.5) * step - length / 2, half: 1.55, bottom: -1, top: 4 }));

/** Long west wing: colonnade with a terrace */
function drawColonnade(site: StationSite, look: StationLook, low: StationWall): void {
  const plane = new WallPlane(site, [low.x, low.z, low.toX, low.toZ], undefined, REVEAL);
  const bays = 10;
  const step = low.length / bays;
  for (let i = 0; i <= bays; i++) {
    const along = i * step - low.length / 2;
    plane.add('stCyl', [along, 5.2, 0.75], [1.05, 10.4, 1.05], 0xbfb093);
    plane.add('part', [along, 0.3, 0.75], [1.3, 1.6, 0.66], 0xb3a589);
    plane.add('part', [along, 10.5, 0.75], [1.35, 0.5, 0.7], STONE);
  }
  drawColonnadeBays(plane, look, [bays, step]);
  drawRoughStones(
    plane,
    { bottom: -0.5, top: 0.55, rows: 2, color: ROUGH_STONE, out: 0.02 },
    doorSpans(low.length, [bays, step]),
  );
  plane.add('part', [0, 11.2, 0.9], [low.length + 0.6, 0.8, 1.9], STONE);
  plane.add('part', [0, 12.75, 1.2], [low.length + 0.6, 0.2, 0.4], STONE);
  for (let i = 0; i <= bays; i++)
    plane.add('part', [i * step - low.length / 2, 12.1, 1.2], [0.6, 1.2, 0.45], STONE);
  site.later(() => {
    for (let i = 0; i < 64; i++)
      plane.add('stCyl', [(i / 63 - 0.5) * (low.length - 1), 12.1, 1.2], [0.24, 1.1, 0.24], STONE);
  });
  plane.quad(look.materials.stationName, [-2.2, 2.2], [6.1, 6.9], 0.7);
}

/** Floors set back above the terrace, with round dormers */
function drawUpperWing(site: StationSite, up: StationWall): void {
  const plane = new WallPlane(site, [up.x, up.z, up.toX, up.toZ], undefined, REVEAL);
  const bays = 11;
  const step = up.length / bays;
  for (let i = 0; i < bays; i++) {
    const along = (i + 0.5) * step - up.length / 2;
    for (const side of [-0.72, 0.72])
      plane.window({ along: along + side, y: 14.9, width: 1.1, height: 2.1 }, STONE, {
        bars: 2,
        rows: 3,
        out: 0.03,
      });
    plane.add('stDorm', [along, 18.9, -2.5], [1, 1, 1], 0x54504b);
    plane.add('arch', [along, 19.65, -0.08], [1.15, 0.72, 1], 0xdfe6e9);
    site.later(() => {
      for (const side of [-0.2, 0.2])
        plane.add('trim', [along + side, 19.6, -0.05], [0.06, 1.2, 0.05], 0xf0ede4);
      plane.add('trim', [along, 19.55, -0.05], [1.1, 0.06, 0.05], 0xf0ede4);
    });
  }
  plane.add('part', [0, 17.8, 0.3], [up.length, 0.45, 0.8], STONE);
}

/** Long west wing: colonnade below, floors set back above */
export function drawWestWing(site: StationSite, look: StationLook, walls: readonly StationWall[]): void {
  const low = walls.find((wall) => wall.length > 50 && wall.length < 60 && wall.base < 1);
  const up = walls.find((wall) => wall.length > 50 && wall.length < 60 && wall.base > 5);
  if (low) drawColonnade(site, look, low);
  if (up) drawUpperWing(site, up);
}
