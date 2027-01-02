import type { DoorPlace } from './portal-door';
import { drawRoughStones, type FreeSpan } from './rough-stones';
import type { StationSite } from './station-site';
import { WallPlane, type StationWall } from './wall-plane';

/** How a whole facade is dressed */
export interface DressLook {
  /** Distance between the window axes */
  axis: number;
  /** Height of the ground floor, only for walls that stand on the ground */
  groundFloor?: number;
  /** Height of one floor */
  floor: number;
  windowWidth: number;
  /** Windows side by side in one axis */
  group?: number;
  stone: number;
  plinth?: number;
  /** Top of the windows instead of the eave */
  top?: number;
  /** Width of round-arched windows in the ground floor */
  arch?: number;
  /** How far the arches stand out of the measured walls */
  archOut?: number;
  /** How far the frames stand in front of the glass */
  reveal?: number;
  /** Rough stones at the foot; between arches they go up to the first cornice */
  hasRoughFoot?: boolean;
  /** Arches with a door, by number from the left */
  doors?: { at: readonly number[]; draw: (plane: WallPlane, place: DoorPlace) => void };
}

interface Layout {
  plane: WallPlane;
  wall: StationWall;
  look: DressLook;
  bottom: number;
  groundFloor: number;
  step: number;
  /** Fixed distance from the plane, or measured when undefined */
  out: number | undefined;
}

function drawGroundArch(
  { plane, look, bottom, groundFloor, step, out }: Layout,
  along: number,
  arch: number,
  hasDoor: boolean,
): void {
  const archOut =
    out ??
    Math.max(
      ...[-0.5, 0, 0.5].flatMap((side) =>
        [0.15, 0.5, 0.85].map((share) => plane.depth(along + side * arch, bottom + groundFloor * share, 1)),
      ),
    ) + (look.archOut ?? 0.03);
  plane.arch(
    { along, y: bottom + groundFloor * 0.5, width: Math.min(step * 0.66, arch), height: groundFloor * 0.74 },
    look.stone,
    archOut,
  );
  if (hasDoor)
    look.doors?.draw(plane, {
      along,
      bottom: bottom + groundFloor * 0.135,
      width: Math.min(step * 0.66, arch) * 0.8,
      height: groundFloor * 0.5,
      out: archOut + 0.1,
    });
  plane.site.later(() => {
    const keystone =
      (out ??
        Math.max(
          plane.depth(along, bottom + groundFloor * 0.2, 3),
          plane.depth(along, bottom + groundFloor * 0.5, 3),
          plane.depth(along, bottom + groundFloor * 0.85, 3),
        )) +
      plane.reveal / 2 +
      0.02;
    plane.add(
      'part',
      [along, bottom + groundFloor * 0.93, keystone],
      [0.5, 0.7, 0.35 + plane.reveal],
      look.stone,
    );
  });
}

function drawGroundFloor(layout: Layout, along: number, number: number): void {
  const { plane, look, bottom, groundFloor, step, out } = layout;
  if (look.arch) drawGroundArch(layout, along, look.arch, !!look.doors?.at.includes(number));
  else
    plane.window(
      { along, y: bottom + groundFloor * 0.52, width: Math.min(step * 0.7, 2.4), height: groundFloor * 0.56 },
      look.stone,
      { bars: 3, rows: 3, out },
    );
}

function drawUpperFloors(layout: Layout, along: number, [floors, floorHeight]: [number, number]): void {
  const { plane, look, bottom, groundFloor, step, out } = layout;
  for (let i = 0; i < floors; i++) {
    const y = bottom + groundFloor + (i + 0.5) * floorHeight + 0.1;
    const group = look.group ?? 1;
    const width = Math.min(look.windowWidth, (step * 0.8) / group - 0.16);
    for (let index = 0; index < group; index++)
      plane.window(
        { along: along + (index - (group - 1) / 2) * (width + 0.2), y, width, height: floorHeight * 0.56 },
        look.stone,
        {
          bars: 1,
          rows: 2,
          out,
        },
      );
  }
}

function drawCornices(
  { plane, wall, look, bottom, groundFloor }: Layout,
  top: number,
  isMeasured: boolean,
): void {
  let reach = 0;
  if (isMeasured)
    for (let share = -0.45; share < 0.5; share += 0.1)
      reach = Math.max(reach, plane.depth(share * wall.length, bottom + groundFloor));
  if (groundFloor)
    plane.add('part', [0, bottom + groundFloor, 0.12 + reach], [wall.length, 0.34, 0.3], look.stone);
  if (wall.base < 1)
    plane.add('part', [0, bottom + 0.4, 0.06 + reach], [wall.length, 1.1, 0.18], look.plinth ?? look.stone);
  plane.add('part', [0, top - 0.2, 0.35 + reach], [wall.length + 0.3, 0.42, 0.9], look.stone);
}

/** Height of the rough stones below windows without arches */
const LOW_FOOT_M = 1;
const RING = { width: 1.33, height: 2.2 / 1.88 };

/** The arches of the ground floor with their rings, which the rough stones leave free */
function archSpans({ look, bottom, groundFloor, step }: Layout, alongs: readonly number[]): FreeSpan[] {
  const width = Math.min(step * 0.66, look.arch ?? 0) * RING.width;
  const height = groundFloor * 0.74 * RING.height;
  const middle = bottom + groundFloor * 0.5;
  return alongs.map((along) => ({
    along,
    half: width / 2,
    bottom: middle - height / 2,
    top: middle + height / 2,
    arch: (height * 0.65) / 2.2,
  }));
}

function drawFoot(layout: Layout, alongs: readonly number[]): void {
  const { plane, look, bottom, groundFloor, out } = layout;
  const color = look.plinth ?? look.stone;
  if (look.arch)
    drawRoughStones(
      plane,
      { bottom, top: bottom + groundFloor - 0.2, rows: 11, color, out },
      archSpans(layout, alongs),
    );
  else drawRoughStones(plane, { bottom, top: bottom + LOW_FOOT_M, rows: 2, color, out: out && 0.06 });
}

/** Whole facade: ground floor with arched or square windows, groups of windows above */
export function dressWall(
  site: StationSite,
  wall: StationWall,
  look: DressLook,
  solid?: readonly StationWall[],
): WallPlane {
  const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ], solid, look.reveal);
  if (wall.length < 2.2) return plane;
  const bottom = wall.base;
  const top = look.top ?? wall.eave;
  const axes = Math.max(1, Math.round((wall.length - 0.8) / look.axis));
  const step = (wall.length - 0.6) / axes;
  const groundFloor = wall.base < 1 && look.groundFloor ? look.groundFloor : 0;
  const floors = Math.max(1, Math.round((top - bottom - groundFloor - 0.6) / look.floor));
  const floorHeight = (top - bottom - groundFloor - 0.6) / floors;
  const layout: Layout = { plane, wall, look, bottom, groundFloor, step, out: solid ? undefined : 0.03 };
  const alongs = Array.from({ length: axes }, (_, axis) => (axis + 0.5) * step - wall.length / 2 + 0.3);
  alongs.forEach((along, j) => {
    if (groundFloor) drawGroundFloor(layout, along, j);
    drawUpperFloors(layout, along, [floors, floorHeight]);
  });
  if (groundFloor && look.hasRoughFoot) drawFoot(layout, alongs);
  drawCornices(layout, top, !!solid);
  return plane;
}
