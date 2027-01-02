import type { StationLook } from './station-look';
import type { WallPlane } from './wall-plane';

/** Place of a door on its wall, `bottom` is the height of the threshold */
export interface DoorPlace {
  along: number;
  bottom: number;
  width: number;
  height: number;
  out: number;
}

const OAK = 0x6b3a1d;
const OAK_LIGHT = 0x8a5228;
const BRASS = 0xc79a45;
const IRON = 0x24282a;
const LAMP_GLASS = 0xfff1cf;
const STEP = 0x8d8576;
/** Share of the height for the two leaves, above them is the window */
const LEAVES = 0.82;
const FRAME_M = 0.12;

/** Window above the leaves with its bars */
function drawFanlight(plane: WallPlane, { along, bottom, width, height, out }: DoorPlace): void {
  const low = bottom + height * LEAVES + FRAME_M / 2;
  const high = bottom + height;
  plane.add('pane', [along, (low + high) / 2, out + 0.02], [width, high - low, 1], 0xe9e2c8);
  plane.site.later(() => {
    for (let bar = 1; bar < 5; bar++)
      plane.add(
        'trim',
        [along + (bar / 5 - 0.5) * width, (low + high) / 2, out + 0.05],
        [0.045, high - low, 0.05],
        OAK,
      );
  });
}

/** Mouldings around the glass, batten in the middle, handles and plates against kicks */
function drawLeafDetails(plane: WallPlane, { along, bottom, width, height, out }: DoorPlace): void {
  const leaf = height * LEAVES;
  const half = width / 2;
  plane.add('trim', [along, bottom + leaf / 2, out + 0.06], [0.1, leaf, 0.07], OAK_LIGHT);
  for (const side of [-1, 1]) {
    const middle = along + (side * half) / 2;
    plane.add(
      'stRing',
      [middle, bottom + leaf * 0.672, out + 0.02],
      [half * 0.58, leaf * 0.47, 0.5],
      OAK_LIGHT,
    );
    plane.add('trim', [middle, bottom + leaf * 0.345, out + 0.05], [half * 0.84, 0.06, 0.06], OAK_LIGHT);
    plane.add('trim', [middle, bottom + 0.12, out + 0.03], [half * 0.86, 0.2, 0.04], BRASS);
    plane.add('stCyl', [along + side * 0.14, bottom + leaf * 0.42, out + 0.13], [0.045, 0.5, 0.045], BRASS);
    for (const end of [-0.2, 0.2])
      plane.add(
        'trim',
        [along + side * 0.14, bottom + leaf * 0.42 + end, out + 0.13],
        [0.03, 0.03, 0.12],
        BRASS,
      );
  }
}

/** Two leaves of oak with oval glass, a window above them, frame and threshold of stone */
export function drawPortalDoor(plane: WallPlane, { materials }: StationLook, door: DoorPlace): void {
  const { along, bottom, width, height, out } = door;
  const leaf = height * LEAVES;
  plane.quad(materials.oak, [along - width / 2, along + width / 2], [bottom, bottom + leaf], out);
  drawFanlight(plane, door);
  plane.site.later(() => {
    drawLeafDetails(plane, door);
    for (const side of [-1, 1])
      plane.add(
        'trim',
        [along + (side * (width + FRAME_M)) / 2, bottom + height / 2, out + 0.12],
        [FRAME_M, height + FRAME_M, 0.2],
        OAK,
      );
    for (const level of [leaf, height])
      plane.add('trim', [along, bottom + level, out + 0.12], [width + FRAME_M, FRAME_M, 0.2], OAK);
    plane.add('trim', [along, bottom - 0.03, out + 0.34], [width + 0.3, 0.08, 0.4], STEP);
  });
}

/** Lantern on an arm of iron, `y` is the middle of its glass */
export function drawWallLantern(plane: WallPlane, [along, y, out]: [number, number, number]): void {
  const middle = out + 0.34;
  plane.add('stBox', [along, y, middle], [0.2, 0.36, 0.2], LAMP_GLASS);
  plane.site.later(() => {
    plane.add('trim', [along, y + 0.1, out + 0.04], [0.14, 0.5, 0.04], IRON);
    plane.add('trim', [along, y + 0.42, middle], [0.04, 0.04, 0.34], IRON);
    plane.add('trim', [along, y + 0.33, middle + 0.02], [0.04, 0.16, 0.04], IRON);
    plane.add('stPyr', [along, y + 0.24, middle], [0.3, 0.13, 0.3], IRON);
    plane.add('stBox', [along, y - 0.2, middle], [0.24, 0.05, 0.24], IRON);
    for (const [side, edge] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const)
      plane.add('stBox', [along + side * 0.1, y, middle + edge * 0.1], [0.025, 0.38, 0.025], IRON);
  });
}
