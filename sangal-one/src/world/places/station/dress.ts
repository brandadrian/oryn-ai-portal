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
  plane.site.later(() => {
    const keystone =
      (out ??
        Math.max(
          plane.depth(along, bottom + groundFloor * 0.2, 3),
          plane.depth(along, bottom + groundFloor * 0.5, 3),
          plane.depth(along, bottom + groundFloor * 0.85, 3),
        )) + 0.02;
    plane.add('part', [along, bottom + groundFloor * 0.93, keystone], [0.5, 0.7, 0.35], look.stone);
  });
}

function drawGroundFloor(layout: Layout, along: number): void {
  const { plane, look, bottom, groundFloor, step, out } = layout;
  if (look.arch) drawGroundArch(layout, along, look.arch);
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

/** Whole facade: ground floor with arched or square windows, groups of windows above */
export function dressWall(
  site: StationSite,
  wall: StationWall,
  look: DressLook,
  solid?: readonly StationWall[],
): WallPlane {
  const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ], solid);
  if (wall.length < 2.2) return plane;
  const bottom = wall.base;
  const top = look.top ?? wall.eave;
  const axes = Math.max(1, Math.round((wall.length - 0.8) / look.axis));
  const step = (wall.length - 0.6) / axes;
  const groundFloor = wall.base < 1 && look.groundFloor ? look.groundFloor : 0;
  const floors = Math.max(1, Math.round((top - bottom - groundFloor - 0.6) / look.floor));
  const floorHeight = (top - bottom - groundFloor - 0.6) / floors;
  const layout: Layout = { plane, wall, look, bottom, groundFloor, step, out: solid ? undefined : 0.03 };
  for (let j = 0; j < axes; j++) {
    const along = (j + 0.5) * step - wall.length / 2 + 0.3;
    if (groundFloor) drawGroundFloor(layout, along);
    drawUpperFloors(layout, along, [floors, floorHeight]);
  }
  drawCornices(layout, top, !!solid);
  return plane;
}
