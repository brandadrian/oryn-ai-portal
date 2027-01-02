import { createLetters, type MarketSite } from './market-site';
import { MarketFace, type FaceLine } from './market-face';

const FRAME = 0xe8e6de;
const STONE = 0xd6c6a4;
const DARK_STONE = 0xc9b288;
const SASH = 0x6b4a3a;
const GLASS = (column: number): string => (column % 3 ? 'curtain' : 'pane');

/** Front with a hall of piers: corners of the wall, windows per row and piers */
const PIER_FRONTS: [FaceLine, number, number][] = [
  [[-83.6, -161.71, -106.36, -148.75], 12, 5],
  [[-75.22, -146.93, -83.6, -161.72], 8, 4],
];

function drawUpperWindows(face: MarketFace, count: number): void {
  for (const up of [8.3, 11.4, 14.7]) {
    for (let j = 0; j < count; j++) {
      const along = ((j - (count - 1) / 2) * (face.length - 2.4)) / count;
      face.part([along, up, 0.03], [1.15, 2, 1], FRAME, 0, GLASS(j));
      face.part([along, up, 0.02], [1.15, 2, 1], DARK_STONE, 0, 'frameFar');
      face.part([along, up, 0.06], [1.15, 0.07, 0.05], SASH);
      for (const side of [-1, 1]) face.part([along + side * 0.58, up, 0.06], [0.08, 2, 0.08], SASH);
    }
    face.part([0, up - 1.1, 0.08], [face.length - 2, 0.14, 0.18], STONE);
  }
}

function drawPierHall(face: MarketFace, piers: number): void {
  const { shopWindows } = face.site.tools.kit.materials;
  const { length } = face;
  for (let j = 0; j <= piers; j++) {
    const along = (j * (length - 0.9)) / piers - (length - 0.9) / 2;
    face.part([along, 2.7, 0.95], [0.9, 5.4, 0.8], STONE);
    const [x, , z] = face.at(along, 0, 0.95);
    face.site.tools.addObstacle({ x, z }, 0.5);
  }
  face.part([0, 6.05, 0.7], [length + 0.9, 1.5, 1.5], STONE);
  face.part([0, 6.86, 0.7], [length + 1, 0.12, 1.62], 0xb9a884);
  face.part([0, 2.7, 0.04], [length, 5.4, 0.08], 0xb9a57c);
  const glass = shopWindows[0];
  for (let j = 0; j < piers; j++) {
    const along = ((j + 0.5) * (length - 0.9)) / piers - (length - 0.9) / 2;
    for (const side of [-1, 1]) {
      face.part([along + side * 1.05, 2.45, 0.1], [1.5, 3.5, 0.06], 0x7a4a2c);
      const middle = along + side * 1.05;
      if (glass) face.quad(glass, [middle - 0.65, middle + 0.65], [0.85, 4.1], 0.15, [0.5, 1]);
    }
  }
}

function drawEaves(face: MarketFace, count: number): void {
  const { length } = face;
  face.part([0, 20.25, 0.5], [length + 1.6, 0.24, 2], 0x8a7a62);
  face.part([0, 20.43, 0.5], [length + 1.8, 0.1, 2.2], 0x4d4740);
  for (let j = 0; j < count; j++)
    face.part([((j + 0.5) * length) / count - length / 2, 20, 0.5], [0.16, 0.28, 1.1], DARK_STONE);
}

function drawName(face: MarketFace): void {
  face.quad(createLetters('acrevis Bank', '#c2322e', 'bold 84px Arial'), [-2.6, 2.6], [5.45, 6.75], 1.47);
  const half = Math.min(7, face.length * 0.4);
  face.quad(
    createLetters('ST. GALLISCHE   CREDITANSTALT', '#8c7650', 'bold 54px Georgia', 1024),
    [-half, half],
    [16.9, 18.65],
    0.05,
  );
  face.lump(face.site.bodies.cylinder, [0, 17.75, 0.06], [1.5, 0.14, 1.5], 0xc4ad82, [0, Math.PI / 2]);
}

/** Plain side wing with windows on five floors */
function drawSideWing(site: MarketSite): void {
  const face = new MarketFace(site, [-98.12, -134.12, -75.22, -146.93], -2, 'bank');
  const count = 11;
  for (const up of [2.4, 5, 8.3, 11.4, 14.7])
    for (let j = 0; j < count; j++) {
      const along = ((j - (count - 1) / 2) * (face.length - 2)) / count;
      const height = up < 6 ? 1.7 : 2;
      face.part([along, up, 0.15], [1.15, height, 1], FRAME, 0, GLASS(j));
      face.part([along, up, 0.14], [1.15, height, 1], DARK_STONE, 0, 'frameFar');
      face.part([along, up, 0.18], [1.15, 0.07, 0.05], SASH);
      for (const side of [-1, 1]) face.part([along + side * 0.58, up, 0.18], [0.08, height, 0.08], SASH);
    }
  face.part([0, 20.25, 0.5], [face.length + 1.6, 0.24, 2], 0x8a7a62);
  face.part([0, 20.43, 0.5], [face.length + 1.8, 0.1, 2.2], 0x4d4740);
  face.part([0, 6.6, 0.12], [face.length, 0.3, 0.24], STONE);
  face.part([0, 0.3, 0.1], [face.length, 0.7, 0.2], 0xa99c84);
}

/** Bank at the market square: sandstone, hall of piers and a flat roof that reaches far out */
export function drawBank(site: MarketSite): void {
  for (const [line, count, piers] of PIER_FRONTS) {
    const face = new MarketFace(site, line, -1.9, 'bank');
    drawUpperWindows(face, count);
    drawEaves(face, count);
    drawPierHall(face, piers);
    drawName(face);
  }
  drawSideWing(site);
}
