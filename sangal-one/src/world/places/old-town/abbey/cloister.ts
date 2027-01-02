import type { AbbeyPlace } from '../../../../content/schemas/abbey';
import { frameAt, type AbbeyWork } from './abbey-work';
import type { LocalFrame } from './local-frame';
import { drawArch, drawRays } from './profiles';
import type { Ring } from './sculptor';

const PATINA = 0x6f8f80;
const PALACE_WHITE = 0xf3f2ee;
const PILASTER = 0xbdbcb6;
const WINDOW_FRAME = 0x9ba0a0;
const CARVING = 0xb9a897;
const PALACE_HALF_WIDTH = 5.95;

function drawPalaceWall(work: AbbeyWork, palace: LocalFrame): void {
  const half = PALACE_HALF_WIDTH;
  const { plaster } = work.sculptor.materials;
  palace.polygon(plaster, PALACE_WHITE, [
    [-half, 3.5, 0.3],
    [half, 3.5, 0.3],
    [half, 23.3, 0.3],
    [-half, 23.3, 0.3],
  ]);
  for (const side of [-1, 1])
    palace.polygon(plaster, PALACE_WHITE, [
      [side * half, 3.5, 0.3],
      [side * half, 3.5, -0.6],
      [side * half, 23.3, -0.6],
      [side * half, 23.3, 0.3],
    ]);
  for (const along of [-5.25, -2.05, 2.05, 5.25]) {
    const width = Math.abs(along) > 3 ? 1.35 : 1.05;
    palace.part('part', [along, 13.3, 0.4], [width, 16.5, 0.5], PILASTER);
    palace.part('part', [along, 4.7, 0.5], [width + 0.35, 2.4, 0.8], 0xbdb1a6);
    palace.part('part', [along, 6, 0.5], [width + 0.5, 0.3, 0.9], 0xcfc8be);
    for (const i of [-1, 0, 1])
      work.sculptor.lump(palace, [along + i * width * 0.36, 20.1, 0.65], [0.24, 0.6, 0.22], 0xa9adac);
    palace.part('part', [along, 20.7, 0.45], [width + 0.3, 0.2, 0.7], PILASTER);
    palace.part('part', [along, 21.3, 0.42], [width + 0.1, 1.1, 0.6], PILASTER);
  }
  for (const [up, height, depth] of [
    [21.75, 0.3, 0.5],
    [22.45, 0.5, 0.9],
    [22.95, 0.45, 1.5],
  ] as const)
    palace.part(
      'part',
      [0, up, depth / 2 + 0.1],
      [half * 2 + (depth > 1 ? 3.4 : depth), height, depth],
      PILASTER,
    );
}

function drawPalaceWindows(palace: LocalFrame): void {
  for (const along of [-3.65, 0, 3.65])
    for (const [up, height] of [
      [5.4, 1.7],
      [9.3, 2.1],
      [13.4, 2.2],
      [18, 3.1],
    ] as const) {
      if (!along && up < 9) continue;
      if (up < 6) {
        palace.part('pane', [along, up, 0.34], [1.2, height, 1]);
        palace.part('frame', [along, up, 0.3], [1.2, height, 1], WINDOW_FRAME);
        continue;
      }
      drawArch(palace, 'arch', [along, up, 0.31], [1.35, height], [WINDOW_FRAME, 0xd6dde2]);
      for (const i of [-0.3, 0, 0.3])
        palace.part('trim', [along + i, up, 0.37], [0.05, height * 0.9, 0.04], 0xffffff);
      for (const i of [-0.25, 0.05, 0.3])
        palace.part('trim', [along, up + i * height, 0.37], [1.3, 0.05, 0.04], 0xffffff);
    }
}

/** Neue Pfalz: middle part with giant pilasters and the portal */
function drawNewPalace(work: AbbeyWork, place: AbbeyPlace): void {
  const palace = frameAt(work, place);
  drawPalaceWall(work, palace);
  drawPalaceWindows(palace);
  palace.part('part', [0, 6.2, 0.45], [3.5, 4.9, 0.6], 0xc2b6a8);
  palace.part('arch', [0, 5.7, 0.78], [2.3, 2.05, 1], 0x3a3a3c);
  palace.part('rund', [0, 5.7, 0.7], [2.3, 2.05, 1.2], 0xd9d2c8);
  palace.part('part', [0, 8.7, 0.6], [3.9, 0.25, 1], 0xd9d2c8);
  const { sculptor } = work;
  sculptor.lump(palace, [0, 8.9, 0.95], [0.75, 0.7, 0.3], CARVING);
  for (const side of [-1, 1]) {
    sculptor.lump(palace, [side * 1.35, 9.3, 0.8], [0.35, 0.6, 0.3], CARVING);
    sculptor.lump(palace, [side * 0.9, 10.3, 0.5], [0.3, 0.5, 0.2], CARVING);
  }
  sculptor.lump(palace, [0, 10.8, 0.5], [0.6, 0.35, 0.25], CARVING);
}

function drawArmoryWindow(wing: LocalFrame, along: number, up: number): void {
  wing.part('arch', [along, up, 0.3], [1.2, 1.3, 1], 0xb98a80);
  wing.part('rund', [along, up, 0.24], [1.2, 1.3, 1.2], 0x8d8b82);
  wing.part('trim', [along, up, 0.34], [0.07, 2.3, 0.04], 0x8a3b30);
  wing.part('trim', [along, up + 0.3, 0.34], [1.2, 0.07, 0.04], 0x8a3b30);
  for (let stone = 0; stone < 5; stone++) {
    const angle = ((stone + 0.5) * Math.PI) / 5;
    wing.part(
      'trim',
      [along + 0.86 * Math.cos(angle), up + 0.62 + 0.86 * Math.sin(angle), 0.3],
      [0.34, 0.24, 0.16],
      0x9a978c,
      angle,
    );
  }
}

/** Zeughausflügel: round-arched windows with a ring of wedge stones */
function drawArmoryWing(work: AbbeyWork, place: AbbeyPlace): void {
  const wing = frameAt(work, place);
  const [width, count] = [78.2, 20];
  wing.polygon(work.sculptor.materials.plaster, 0xddd6c2, [
    [-width / 2, 3.3, 0.24],
    [width / 2, 3.3, 0.24],
    [width / 2, 16.8, 0.24],
    [-width / 2, 16.8, 0.24],
  ]);
  for (const [up, height, depth] of [
    [4.1, 1.2, 0.4],
    [7.7, 0.25, 0.45],
    [11.9, 0.25, 0.45],
    [16.5, 0.5, 0.8],
  ] as const)
    wing.part('part', [0, up, depth / 2 + 0.1], [width, height, depth], 0xcbc2aa);
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) * width) / count - width / 2;
    if (i % 9 === 4) {
      wing.part('arch', [along, 5.6, 0.3], [1.9, 1.55, 1], 0x2f2a27);
      wing.part('rund', [along, 5.6, 0.24], [1.9, 1.55, 1], 0xa8a08c);
    } else {
      wing.part('pane', [along, 6.2, 0.28], [1, 1.1, 1]);
      wing.part('frame', [along, 6.2, 0.24], [1, 1.1, 1], 0xa8a08c);
    }
    for (const up of [9.5, 13.8]) drawArmoryWindow(wing, along, up);
  }
}

/** Takes away the measured pointed roof of the stair tower */
function clearTowerRoof({ site }: AbbeyWork, { x, z }: AbbeyPlace): void {
  const { roofTints, flatRoof } = site.tools;
  for (const [material, [positions, uvs]] of site.batch.faces) {
    if (!roofTints.includes(material) && material !== flatRoof) continue;
    for (let i = positions.length - 9; i >= 0; i -= 9) {
      const isOnTower = [0, 3, 6].every(
        (step) =>
          Math.hypot((positions[i + step] ?? 0) - x, (positions[i + step + 2] ?? 0) - z) < 3.1 &&
          (positions[i + step + 1] ?? 0) > 18.3,
      );
      if (!isOnTower) continue;
      positions.splice(i, 9);
      uvs.splice((i / 9) * 6, 6);
    }
  }
}

// prettier-ignore
const HOOD: Ring[] = [[18.55, 2.75], [18.8, 2.75], [18.95, 2.45], [19.6, 2.4], [20.4, 2.05], [21.1, 1.45], [21.6, 0.95], [21.9, 0.85]];
// prettier-ignore
const LANTERN_TOP: Ring[] = [[23.2, 1], [23.5, 0.85], [24, 0.6], [24.4, 0.2], [25.6, 0.05]];

/** Stair tower at the south wing: green hood instead of the pointed roof */
function drawStairTower(work: AbbeyWork, place: AbbeyPlace): void {
  clearTowerRoof(work, place);
  const { sculptor } = work;
  const tower = frameAt(work, place);
  sculptor.rings(tower.at, [0, 0], HOOD, { sides: 16, roundness: 2, color: PATINA });
  sculptor.rings(
    tower.at,
    [0, 0],
    [
      [21.8, 0.62],
      [23.3, 0.62],
    ],
    { sides: 8, roundness: 2, color: 0x3e4a45 },
  );
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    tower.part('part', [0.68 * Math.cos(angle), 22.6, 0.68 * Math.sin(angle)], [0.16, 1.5, 0.16], PATINA);
  }
  sculptor.rings(tower.at, [0, 0], LANTERN_TOP, { sides: 12, roundness: 2, color: PATINA });
  sculptor.ball(tower, [0, 25.5, 0], 0.22);
  drawRays(tower, [0, 26.3, 0], 0.35);
}

export interface CloisterPlaces {
  newPalace: AbbeyPlace;
  armoryWing: AbbeyPlace;
  stairTower: AbbeyPlace;
}

/** Klosterhof: Neue Pfalz, Zeughausflügel and the stair tower */
export function drawCloister(work: AbbeyWork, places: CloisterPlaces): void {
  drawNewPalace(work, places.newPalace);
  drawArmoryWing(work, places.armoryWing);
  drawStairTower(work, places.stairTower);
}
