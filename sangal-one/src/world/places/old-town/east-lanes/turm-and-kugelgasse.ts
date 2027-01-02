import type { Context, Fill } from '../../../rendering/canvas-texture';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import type { OldTownSite } from '../old-town-site';
import type { Gables } from './gables';
import { HouseWall } from './house-wall';
import { drawArcade } from './wall-parts';

function paintCoatOfArms(context: Context, fill: Fill): void {
  fill(0, 0, 192, 256, '#f1f0ec');
  const blob = (x: number, y: number, [radiusX, radiusY]: readonly [number, number], color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, 7);
    context.fill();
  };
  for (let index = 0; index < 22; index++) {
    const turn = (index * Math.PI) / 11;
    blob(96 + 66 * Math.cos(turn), 134 + 92 * Math.sin(turn), [17, 14], index % 2 ? '#a9aba0' : '#8f9187');
  }
  blob(96, 138, [48, 70], '#b9bbb0');
  blob(96, 138, [38, 58], '#a3a599');
  fill(74, 104, 12, 68, '#dcdcd2');
  blob(100, 122, [20, 18], '#dcdcd2');
  blob(100, 154, [22, 18], '#dcdcd2');
  blob(100, 122, [10, 9], '#a3a599');
  blob(100, 154, [12, 9], '#a3a599');
  blob(96, 34, [26, 18], '#9a9c91');
  blob(60, 22, [16, 9], '#a9aba0');
  blob(132, 22, [16, 9], '#a9aba0');
}

/** Turmgasse: coat of arms in relief and a portal */
export function drawTurmgasse(site: OldTownSite): void {
  const wall = new HouseWall(site, '3966668572', -5, -10);
  const relief = -wall.length / 2 + 1.5;
  wall.picture(
    createPlacedSurface(paintTexture(192, 256, paintCoatOfArms), 0xf1f0ec),
    [relief - 1.1, relief + 1.1],
    wall.groundFloor + wall.floorHeight * 1.75,
    2.9,
    0.05,
  );
  const portal = wall.length * 0.12;
  wall.add('ring', [portal, 1.5, 0.05], [1.9, 1.5, 1.4], 0xa3a596);
  wall.add('part', [portal, 1.15, 0.1], [1.7, 2.3, 0.14], 0x6b4226);
  wall.add('arch', [portal, 1.5, 0.18], [1.7, 1.45, 1], 0xa87850);
  wall.add('kugel', [portal, 3.15, 0.2], [1.5, 0.8, 0.35], 0xa3a596);
}

/** Colours of the carrying figures: head, hair, body of the middle one, body, legs and arms */
const CARRIERS = {
  swan: { head: 0xc49070, hair: 0x3a2a20, middle: 0xb07a55, body: 0xb07a55, legs: 0x3f5a54, arms: 0xb07a55 },
  globe: { head: 0xc08a64, hair: 0x5a3a24, middle: 0xb07a55, body: 0x7d3d34, legs: 0x8a5a34, arms: 0xb5835e },
} as const;

type Ball = (
  at: readonly [number, number, number],
  size: readonly [number, number, number],
  color: number,
) => void;

function drawCarriers(
  wall: HouseWall,
  [centre, foot, orielWidth]: readonly [number, number, number],
  isSwan: boolean,
  ball: Ball,
): void {
  const colors = isSwan ? CARRIERS.swan : CARRIERS.globe;
  for (const side of isSwan ? [-1, 1] : [-1, 0, 1]) {
    const along = centre + side * (orielWidth / 2 - 0.28);
    ball([along, foot - 0.14, 0.78], [0.26, 0.26, 0.26], colors.head);
    ball([along, foot - 0.03, 0.76], [0.3, 0.14, 0.3], colors.hair);
    ball([along, foot - 0.36, 0.62], [0.36, 0.36, 0.36], side ? colors.body : colors.middle);
    ball([along, foot - 0.56, 0.42], [0.34, 0.3, 0.4], colors.legs);
    for (const arm of [-1, 1])
      wall.add('part', [along + arm * 0.17, foot - 0.16, 0.64], [0.09, 0.36, 0.1], colors.arms);
  }
}

function drawSwan(wall: HouseWall, middle: number, bottom: number, ball: Ball): void {
  ball([middle, bottom - 0.3, 0.66], [0.34, 0.46, 0.4], 0xe9e2cc);
  ball([middle, bottom - 0.08, 0.86], [0.14, 0.26, 0.16], 0xe9e2cc);
  for (const side of [-1, 1])
    for (let feather = 0; feather < 4; feather++)
      wall.add(
        'part',
        [middle + side * (0.28 + feather * 0.14), bottom - 0.12 - feather * 0.045, 0.74],
        [0.46 - feather * 0.05, 0.09, 0.05],
        0xe3d9be,
        side * (0.16 + feather * 0.05),
      );
}

/** Carrying figures under an oriel: the golden globe zur Kugel or the swan with open wings */
function drawFigures(site: OldTownSite, [id, x, z]: readonly [string, number, number], isSwan = false): void {
  const wall = new HouseWall(site, id, x, z);
  const oriel = site.houses.get(id)?.oriel;
  if (!oriel) throw new Error(`House ${id} has no oriel`);
  const middle = oriel.at * wall.length;
  const bottom = wall.groundFloor + 0.5;
  const ball: Ball = (at, size, color) => {
    wall.add('kugel', at, size, color);
  };
  drawCarriers(wall, [middle, bottom, oriel.width], isSwan, ball);
  if (isSwan) {
    drawSwan(wall, middle, bottom, ball);
    return;
  }
  const rise = ((2 * wall.floorHeight - 0.6) / 2) * 0.34;
  ball([middle, bottom + rise * 0.55, 1.12], [0.72, 0.72, 0.4], 0xd9ae4a);
  ball([middle - 0.1, bottom + rise * 0.6, 1.25], [0.3, 0.24, 0.2], 0x4f7a9a);
  ball([middle + 0.15, bottom + rise * 0.4, 1.25], [0.2, 0.16, 0.2], 0x4f7a9a);
}

/** San Lorenzo: brick arches, a green band, arched windows with bars */
function drawSanLorenzo(site: OldTownSite): void {
  for (const [x, z] of [
    [38, -82],
    [45, -89],
  ] as const) {
    const wall = new HouseWall(site, '404540505', x, z);
    const count = Math.floor((wall.length - 0.5) / 2.6);
    const step = wall.length / count;
    drawArcade(wall, count, 0xa5523a, 1.9, 0xd6d5cf);
    wall.add('part', [0, wall.groundFloor + 0.45, 0.06], [wall.length, 0.7, 0.14], 0x9db08f);
    for (let column = 0; column < count; column++)
      for (let floor = 0; floor < wall.floors; floor++) {
        const along = (column + 0.5) * step - wall.length / 2;
        const y = wall.groundFloor + 0.15 + wall.floorHeight * (floor + 0.5);
        wall.add('part', [along, y - 0.45, 0.16], [1.5, 0.05, 0.05], 0x24282c);
        for (let bar = 0; bar < 8; bar++)
          wall.add('trim', [along + (bar / 7 - 0.5) * 1.44, y - 0.75, 0.16], [0.03, 0.6, 0.03], 0x24282c);
        if (floor === wall.floors - 1) wall.add('ring', [along, y, 0.02], [1.55, 1.28, 1], 0xd6d5cf);
      }
  }
}

/** Kugelgasse: figures under the oriels, San Lorenzo, number 19 with coat of arms, arched door and red gable */
export function drawKugelgasse(site: OldTownSite, gables: Gables): void {
  drawFigures(site, ['404547790', 30, -84]);
  drawFigures(site, ['404547810', 29, -72], true);
  drawSanLorenzo(site);
  drawArcade(new HouseWall(site, '4045478151', 38, 7), 3, 0xa39d90, 1.8);
  drawArcade(new HouseWall(site, '404547789', 12, -13), 7, 0xb5b0a3, 2.2);
  const wall = new HouseWall(site, '404547815', 42, 17);
  wall.picture(
    site.tools.kit.motifs.get('wappen', '#3a3a38', '#d9a63a'),
    [-0.5, 0.5],
    wall.groundFloor + 0.15,
    1,
    0.14,
  );
  wall.add('part', [0, wall.groundFloor + 0.65, 0.02], [1.25, 1.25, 0.1], 0x8e8b80);
  wall.add('ring', [0, 1.45, 0.05], [1.5, 1.4, 1.6], 0x8e8b80);
  wall.add('arch', [0, 1.45, 0.14], [1.46, 1.4, 1], 0xa0503f);
  gables.draw(wall, { along: 0, width: 2.8, height: 1.9, color: 0x7c2f2b, beam: 0x6a2624, windows: 2 });
}
