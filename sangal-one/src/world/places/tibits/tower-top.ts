import type { HouseDrawing } from './house-drawing';
import { Mason, type WallSpot } from '../../building-kit/masonry/mason';
import { RoundSurface, type Circle, type Span } from '../../building-kit/masonry/wall-surface';

/** Here the tower leaves the line of the fronts and becomes a free drum */
export const TOWER_RING = 14.75;
const CORNICE: Span = [17.05, 17.5];
const ATTIC_TOP = 18.6;
const DOME_FOOT = ATTIC_TOP + 0.1;
/** The attic and the dome stand back behind the cornice */
const SET_BACK_M = 0.35;
const DOME = { rise: 2.5, rows: 5, seamEvery: 3 };
const OVAL = { up: 16.05, across: 0.62, height: 0.42, sides: 20, wreath: 0.2 };
const OVAL_ANGLES = [-49, 0, 49].map((degrees) => (degrees * Math.PI) / 180);
const SLITS = { count: 7, pitch: 0.36, width: 0.15, up: [17.85, 18.35] as Span };
const DARK = 0x24282a;

/** Oval window with a raised wreath of stone */
function drawOval({ materials }: HouseDrawing, mason: Mason, middle: number): void {
  const at = (side: number, grow: number, out: number): WallSpot => {
    const angle = (side / OVAL.sides) * Math.PI * 2;
    return [
      middle + Math.cos(angle) * (OVAL.across + grow),
      OVAL.up + Math.sin(angle) * (OVAL.height + grow),
      out,
    ];
  };
  const centre: WallSpot = [middle, OVAL.up, 0.03];
  const glass = mason.with(materials.hallGlass);
  for (let side = 0; side < OVAL.sides; side++) {
    const next = side + 1;
    glass.quad([centre, at(side, 0, 0.03), at(next, 0, 0.03), centre]);
    const ridge = OVAL.wreath / 2;
    mason.quad([at(side, 0, 0.02), at(next, 0, 0.02), at(next, ridge, 0.15), at(side, ridge, 0.15)]);
    mason.quad([
      at(side, ridge, 0.15),
      at(next, ridge, 0.15),
      at(next, OVAL.wreath, 0),
      at(side, OVAL.wreath, 0),
    ]);
  }
}

/** Row of small dark slits in the attic above each window */
function drawSlits({ near, materials }: HouseDrawing, attic: Mason, middle: number): void {
  const detail = attic.with(materials.stone, near);
  const [bottom, top] = SLITS.up;
  for (let i = 0; i < SLITS.count; i++) {
    const along = middle + (i - (SLITS.count - 1) / 2) * SLITS.pitch;
    detail.part('trim', [along, (bottom + top) / 2, 0.02], [SLITS.width, top - bottom, 0.1], DARK);
  }
}

/** Flat metal dome with raised seams and a pointed finial */
function drawDome(
  { materials, main, near, colors }: HouseDrawing,
  surface: RoundSurface,
  radius: number,
): void {
  const dome = new Mason(main, surface, materials.metal);
  const seams = dome.with(materials.metal, near);
  // Part of a large ball: its radius follows from the width and the height of the dome
  const ball = (radius ** 2 + DOME.rise ** 2) / (2 * DOME.rise);
  const ringAt = (row: number): [out: number, up: number] => {
    const width = radius * (1 - row / DOME.rows);
    return [width - radius, DOME_FOOT + DOME.rise - ball + Math.sqrt(ball ** 2 - width ** 2)];
  };
  const bends = surface.bendsOf(surface.ends);
  for (let row = 0; row < DOME.rows; row++) {
    const [[out, up], [nextOut, nextUp]] = [ringAt(row), ringAt(row + 1)];
    for (const [index, right] of bends.slice(1).entries()) {
      const left = bends[index] ?? right;
      dome.quad([
        [left, up, out],
        [right, up, out],
        [right, nextUp, nextOut],
        [left, nextUp, nextOut],
      ]);
      if (index % DOME.seamEvery === 0)
        seams.quad([
          [left, up, out],
          [left, up + 0.07, out + 0.05],
          [left, nextUp + 0.07, nextOut],
          [left, nextUp, nextOut],
        ]);
    }
  }
  const top = DOME_FOOT + DOME.rise;
  const [x, y, z] = surface.at(0, top, -radius);
  for (const [width, height] of [
    [0.34, 0.5],
    [0.16, 1],
    [0.06, 1.5],
  ] as const)
    // Boxes have no back, and the top is seen from all sides
    for (const turn of [0, Math.PI])
      main.part('part', [x, y + height / 2, z], [width, height, width], turn, colors.metal);
}

/** Drum above the roof: ring, three oval windows, cornice, attic with slits and the dome */
export function drawTowerTop(house: HouseDrawing, circle: Circle): void {
  const { foot } = house.content;
  const whole = { ...circle, sweep: Math.PI * 2 };
  const drum = new Mason(house.main, new RoundSurface(whole, foot), house.materials.stone);
  const along = drum.surface.ends;
  drum.face(along, [TOWER_RING, CORNICE[0]], 0);
  drum.block({ along, up: [TOWER_RING, TOWER_RING + 0.22], out: [0, 0.22] });
  drum.block({ along, up: [CORNICE[0] - 0.16, CORNICE[0]], out: [0, 0.2] });
  drum.block({ along, up: CORNICE, out: [-SET_BACK_M, 0.5] });
  const radius = circle.radius - SET_BACK_M;
  const atticSurface = new RoundSurface({ ...whole, radius }, foot);
  const attic = new Mason(house.main, atticSurface, house.materials.stone);
  attic.face(atticSurface.ends, [CORNICE[1], ATTIC_TOP], 0);
  attic.block({ along: atticSurface.ends, up: [ATTIC_TOP - 0.05, ATTIC_TOP + 0.1], out: [-0.2, 0.12] });
  for (const angle of OVAL_ANGLES) {
    drawOval(house, drum, angle * circle.radius);
    drawSlits(house, attic, angle * radius);
  }
  drawDome(house, atticSurface, radius);
}
