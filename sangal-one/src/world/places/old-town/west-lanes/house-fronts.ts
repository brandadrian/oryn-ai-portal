import type { WallFrame, WallPlace } from '../../../building-kit/wall-frame';
import { frameOn } from '../old-town-site';
import { findWall, findWallOrFail, type WestSite } from './west-site';

const GOLD = 0xe0a92e;
const STONE = 0x737e86;

/** Window with frames on both sides, as the corner towers have them */
function drawWindow(
  frame: WallFrame,
  place: WallPlace,
  [width, height]: readonly [number, number],
  stone = 0xa9a89f,
): void {
  const size = [width, height, 1] as const;
  frame.part('pane', place, size);
  frame.part('frame', place, size, stone);
  frame.part('sash', place, size, 0xa59d84);
  frame.part('frameFar', place, size, stone);
}

/** Stepped gable of Bankgasse 9 with tiled steps and three small roofs */
export function drawSteppedGable(site: WestSite): void {
  const [wall] = findWallOrFail(site, '131849442', -91.8, 146.2);
  const frame = frameOn(site.batch, wall);
  const shift = 1.3;
  const width = 12;
  const eave = 12.2;
  const add = ([along, y, out]: WallPlace, size: readonly [number, number, number], color: number) => {
    frame.part('part', [along + shift, y, out], size, color);
  };
  for (let step = 0; step < 7; step++) {
    const stepWidth = width * (1 - step / 7) - 0.4;
    const y = eave + step;
    add([0, y + 0.5, 0.12], [stepWidth, 1, 0.5], 0xf4f2ec);
    for (const side of [-1, 1])
      add([side * (stepWidth / 2 - 0.42), y + 1.06, 0.2], [0.95, 0.16, 0.72], 0xb4583a);
  }
  for (const [y, roofWidth] of [
    [7.1, width],
    [eave - 0.2, width],
    [eave + 3, 6.4],
  ] as const)
    for (let row = 0; row < 3; row++)
      add([0, y + 0.2 - row * 0.16, 0.45 + row * 0.28], [roofWidth + 0.3, 0.17, 0.5], 0xb4583a);
  for (const column of [-1, 0, 1]) drawWindow(frame, [column * 2.1 + shift, eave + 1.6, 0.14], [1.1, 1.5]);
  drawWindow(frame, [shift, eave + 4.6, 0.14], [0.8, 1.1]);
}

/** Zum Pelikan: golden bird on the roof of the oriel and two carrying figures */
export function drawPelikan(site: WestSite): void {
  const [wall] = findWallOrFail(site, '396666842', -72, 46);
  const frame = frameOn(site.batch, wall);
  const { length, height } = frame;
  const middle = -0.02 * length;
  const groundFloor = Math.min(4.3, height * 0.4);
  const floors = Math.max(1, Math.round((height - groundFloor) / 3.15));
  const floorHeight = (height - groundFloor - 0.35) / floors;
  const top = groundFloor + floorHeight * 2 + 0.8;
  const add = (
    [along, y, out]: WallPlace,
    size: readonly [number, number, number],
    color: number,
    tilt?: number,
  ) => {
    frame.part('part', [middle + along, y, out], size, color, tilt);
  };
  add([0, top + 0.25, 0.55], [0.5, 0.14, 0.4], GOLD);
  add([0, top + 0.62, 0.55], [0.3, 0.62, 0.3], GOLD);
  for (const side of [-1, 1])
    for (let feather = 0; feather < 3; feather++)
      add(
        [side * (0.34 + feather * 0.16), top + 0.72 + feather * 0.13, 0.5],
        [0.3, 0.5 - feather * 0.07, 0.1],
        GOLD,
        -side * 0.5,
      );
  add([0.05, top + 1.04, 0.62], [0.14, 0.34, 0.14], GOLD);
  add([0.14, top + 1.16, 0.74], [0.24, 0.08, 0.08], GOLD);
  for (const side of [-1, 1]) {
    const along = side * 1.05;
    add([along, groundFloor - 0.25, 0.55], [0.34, 0.5, 0.5], STONE);
    add([along, groundFloor - 0.75, 0.42], [0.3, 0.66, 0.36], STONE);
    add([along, groundFloor - 0.33, 0.68], [0.2, 0.24, 0.22], 0x87929a);
    add([along + side * 0.16, groundFloor - 0.42, 0.55], [0.12, 0.6, 0.14], STONE, side * 0.5);
    add([along, groundFloor - 1.3, 0.3], [0.24, 0.6, 0.26], STONE);
    add([along, groundFloor - 1.7, 0.24], [0.3, 0.24, 0.3], STONE);
  }
}

/** Chocolaterie: glass front in the low annex, which then has no other shop front */
export function drawChocolaterie(site: WestSite): void {
  const glass = site.tools.kit.materials.shopWindows[2];
  if (!glass) throw new Error('The kit has no third kind of shop window');
  for (const [x, z] of [
    [-77, 126.1],
    [-77.6, 129.9],
    [-78.3, 131.5],
    [-78.5, 135.3],
  ] as const) {
    const found = findWall(site, '131849443', x, z);
    if (!found) continue;
    const [wall] = found;
    const frame = frameOn(site.batch, wall);
    const { length } = frame;
    const bays = Math.max(1, Math.round(length / 1.7));
    const step = length / bays;
    wall[7] = 0;
    wall[9] = '';
    frame.face(glass, [-length / 2, length / 2], [0.35, 2.55], 0.16, [length / 3, 1]);
    for (let bay = 0; bay <= bays; bay++)
      frame.part('part', [bay * step - length / 2, 1.4, 0.2], [0.09, 2.4, 0.12], 0x2f2b28);
    frame.part('part', [0, 2.95, 0.3], [length + 0.1, 0.75, 0.6], 0xdcd8cc);
    frame.part('part', [0, 0.2, 0.18], [length, 0.35, 0.14], 0x8a877e);
    if (length > 5) {
      const sign = site.tools.kit.signs.get('Chocolaterie Kölbener', '#dcd8cc', '#4a2a1a');
      const width = Math.min(4.4, length * 0.8);
      frame.face(sign, [-width / 2, width / 2], [2.68, 3.22], 0.62);
    }
  }
}
