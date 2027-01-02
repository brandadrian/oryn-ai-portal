import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import { drawPortalDoor, drawWallLantern } from './portal-door';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { WallPlane, type StationWall } from './wall-plane';

export const STONE = 0xc2b9a6;
const LIGHT_STONE = 0xb5a88c;
/** Depth of the windows of the station building */
export const REVEAL = 0.2;
const AXES = 6;
const STEPS = 16;

/** Columns of the middle part, from the east corner to the west */
export const COLUMNS: [number, number][] = [
  [-525, 133.8],
  [-527.5, 139.5],
  [-530.5, 144.3],
  [-533.5, 149],
  [-537.8, 152.8],
  [-541.8, 156.5],
  [-546.8, 159.5],
];

/** Turn of a column: across the line of its neighbours */
export function columnTurn(index: number): number {
  const [beforeX = 0, beforeZ = 0] = COLUMNS[Math.max(0, index - 1)] ?? [];
  const [afterX = 0, afterZ = 0] = COLUMNS[Math.min(6, index + 1)] ?? [];
  return Math.atan2(afterZ - beforeZ, beforeX - afterX);
}

/** Point of the curved line of the cornices: x, z and the direction out of the wall */
export type PathPoint = [x: number, z: number, outX: number, outZ: number];

/** Tall niche, large window, arched window, a pair of windows at the top */
function drawWindows(plane: WallPlane, look: StationLook, out: number): void {
  plane.window({ along: 0, y: 7.5, width: 2.5, height: 5 }, STONE, { bars: 5, rows: 8, out });
  plane.add('part', [0, 10.45, out], [2.9, 0.75, 0.22], LIGHT_STONE);
  plane.arch({ along: 0, y: 12.3, width: 2.5, height: 2.9 }, STONE, out);
  plane.site.later(() => {
    plane.add('ring', [0, 9.7, out - 0.02], [2.85, 10.2 / 1.9, 2.4], STONE);
  });
  for (const along of [-0.82, 0.82])
    plane.window({ along, y: 16.7, width: 1.15, height: 1.95 }, STONE, { bars: 2, rows: 3, out });
  drawPortal(plane, look, out);
}

/** Door between two pillars, below a canopy, with a lantern on each side */
function drawPortal(plane: WallPlane, look: StationLook, out: number): void {
  drawPortalDoor(plane, look, { along: 0, bottom: 0.3, width: 1.86, height: 3, out: out + 0.15 });
  for (const side of [-1, 1]) drawWallLantern(plane, [side * 1.35, 2.6, out + 0.62]);
  for (const side of [-1, 1]) {
    plane.add('part', [side * 1.35, 1.9, out + 0.25], [0.6, 3.6, 0.75], STONE);
    plane.add('part', [side * 1.5, 3.8, out + 0.55], [0.3, 0.6, 1.1], STONE);
  }
  plane.add('part', [0, 3.62, out + 0.25], [2.2, 0.5, 0.7], STONE);
  plane.add('stBox', [0, 4.25, out + 0.8], [3.9, 0.26, 1.7], 0x6f685c);
  plane.add('stBox', [0, 4.45, out + 0.7], [3.3, 0.16, 1.4], 0x7c7568);
  for (let step = 0; step < 3; step++)
    plane.add(
      'stBox',
      [0, 0.05 + step * 0.09 - 0.1, out + 2.9 - step * 0.5],
      [plane.length + 1.9 - step * 0.2, 0.2, 3.2 - step * 0.5],
      0xa59c8a,
    );
}

/** Line of the wall for the curved cornices: vaulted axis, bulge at the column */
function followWall(plane: WallPlane, index: number, out: number, path: PathPoint[]): void {
  const length = plane.length;
  for (let step = 0; step <= STEPS; step++) {
    const along = (step / STEPS - 0.5) * length;
    const toColumn = length / 2 - Math.abs(along);
    const bulge =
      toColumn < 1.25
        ? 0.25 + 0.95 * Math.cos(((toColumn / 1.25) * Math.PI) / 2)
        : out + 0.25 + 0.75 * Math.cos((along / (length - 2.5)) * Math.PI);
    const turn = columnTurn(index + 1) + ((columnTurn(index) - columnTurn(index + 1)) * step) / STEPS;
    const [x, , z] = plane.at(along, 0, Math.max(out + 0.15, bulge));
    path[index * 17 + STEPS - step] = [x, z, Math.sin(turn), Math.cos(turn)];
  }
}

/** Gable with the clock and stone balls above the axis */
function drawGable(plane: WallPlane, clock: Material, out: number): void {
  plane.add('stGable', [0, 20.2, out - 0.1], [1.4, 1.2, 1], STONE);
  const y = 22.5;
  plane.add('stRing', [0, y, out + 0.45], [1.95, 1.95, 1], 0x8f8a80);
  for (const side of [-1, 1]) {
    plane.add('stBall', [side * 1.75, 20.8, out + 0.2], [0.9, 1.1, 0.5], STONE);
    plane.add('stBall', [side * 1.3, 22.9, out + 0.2], [0.5, 0.7, 0.5], STONE);
  }
  plane.add('stBall', [0, 24.9, out + 0.2], [0.55, 0.8, 0.5], STONE);
  plane.quad(clock, [-0.85, 0.85], [y - 0.85, y + 0.85], out + 0.43);
}

/** Six vaulted axes between the seven columns; returns the line of the cornices */
export function drawAxes(site: StationSite, look: StationLook, walls: readonly StationWall[]): PathPoint[] {
  const path: PathPoint[] = [];
  for (let i = 0; i < AXES; i++) {
    const [toX = 0, toZ = 0] = COLUMNS[i] ?? [];
    const [x = 0, z = 0] = COLUMNS[i + 1] ?? [];
    const plane = new WallPlane(site, [x, z, toX, toZ], walls, REVEAL);
    const out = plane.depth(0, 8, 2.6) + 0.03;
    drawWindows(plane, look, out);
    followWall(plane, i, out, path);
    drawGable(plane, look.materials.clockGable, out);
  }
  return path;
}

/** Cornice along the line, with a profile of out and height */
export function sweep(
  site: StationSite,
  line: readonly PathPoint[],
  profile: readonly (readonly [number, number])[],
  material: Material,
): void {
  const at = ([x, z, outX, outZ]: PathPoint, [out, y]: readonly [number, number]): Position => [
    x + outX * out,
    y,
    z + outZ * out,
  ];
  for (let i = 1; i < line.length; i++)
    for (let j = 1; j < profile.length; j++) {
      const [first, second] = [line[i - 1], line[i]];
      const [low, high] = [profile[j - 1], profile[j]];
      if (!first || !second || !low || !high) continue;
      site.quad(material, [at(first, low), at(second, low), at(second, high), at(first, high)], 0.2, 0.2);
    }
}
