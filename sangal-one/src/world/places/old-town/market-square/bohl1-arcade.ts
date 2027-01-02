import type { Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import { MarketFace } from './market-face';
import { carve, type MarketSite } from './market-site';
import { drawSign, type PhotoKit } from './photo-kit';

const ARCADE = { base: -3.05, line: [-48.34, -222.52, -30.16, -223.47] } as const;

/** Removes the wall of the measured city behind the arcade */
function openWall(site: MarketSite, wall: Material): void {
  const isInside = ([x, y, z]: Position): boolean =>
    x > -48.7 && x < -29.9 && z > -226.1 - 0.05 * (x + 40) && z < -222.3 && y < 3.7;
  carve(site.batch, wall, (corners) => {
    const heights = corners.map((corner) => corner[1]);
    return corners.every(isInside) && Math.max(...heights) - Math.min(...heights) > 1;
  });
}

/** Wall, ceiling and back wall of the arcade */
function drawShell(face: MarketFace, wall: Material): void {
  const { batch, tools } = face.site;
  const half = face.length / 2;
  for (const side of [1, -1]) {
    const end = (side * face.length) / 2;
    batch.quad(
      wall,
      [face.at(end, 3.2, 0), face.at(end, 3.2, -2.7), face.at(end, 6.55, -2.7), face.at(end, 6.55, 0)],
      0.9,
      1.1,
    );
  }
  batch.quad(
    wall,
    [face.at(-half, 3.2, 0), face.at(half, 3.2, 0), face.at(half, 6.55, 0), face.at(-half, 6.55, 0)],
    6,
    1.1,
  );
  batch.quad(
    tools.kit.materials.whiteWall,
    [face.at(-half, 3.2, 0), face.at(half, 3.2, 0), face.at(half, 3.2, -2.7), face.at(-half, 3.2, -2.7)],
    4,
    1,
  );
  batch.quad(
    wall,
    [
      face.at(-half, 0, -2.66),
      face.at(half, 0, -2.66),
      face.at(half, 3.2, -2.66),
      face.at(-half, 3.2, -2.66),
    ],
    6,
    1,
  );
}

function drawGlassBand(face: MarketFace): void {
  face.part([0, 3.75, 0.06], [face.length + 0.1, 1.1, 0.14], 0xb3b1a8);
  face.part([0, 6.42, 0.1], [face.length + 0.3, 0.5, 0.3], 0x606468);
  for (let j = 0; j < 6; j++) {
    const along = (j - 2.5) * 2.95;
    face.part([along, 5.25, 0.04], [2.6, 1.75, 1], 0xe6e0d0, 0, 'pane');
    for (let i = 1; i < 4; i++)
      face.part([along + (i / 4 - 0.5) * 2.6, 5.25, 0.07], [0.05, 1.75, 0.05], 0x6a6e72, 0, 'trim');
  }
  for (let j = 0; j < 7; j++) face.part([(j - 3) * 2.95, 5.25, 0.1], [0.28, 1.9, 0.2], 0x73777b);
}

function drawPillarsAndShops(face: MarketFace): void {
  const { shopWindows } = face.site.tools.kit.materials;
  for (const along of [-8.6, -4.4, 1.2, 5, 8.6]) {
    face.part([along, 1.6, -0.42], [0.8, 3.2, 0.8], 0xa19f97);
    const [x, , z] = face.at(along, 0, -0.42);
    face.site.tools.addObstacle({ x, z }, 0.5);
  }
  for (const [along, width, look] of [
    [-6.4, 3.6, 3],
    [-1.9, 3.4, 3],
    [3.2, 3.2, 3],
    [7, 2.6, 3],
  ] as const) {
    const glass = shopWindows[look];
    if (glass) face.quad(glass, [along - width / 2, along + width / 2], [0.1, 2.6], -2.6, [width / 3, 1]);
    for (let i = 0; i < 4; i++)
      face.part([along + (i / 3 - 0.5) * width, 1.35, -2.58], [0.08, 2.5, 0.1], 0xe7e6e0);
    face.part([along, 2.68, -2.56], [width + 0.2, 0.14, 0.14], 0x3b3f42);
  }
}

/** Clears the footprints so that the player can walk through */
function clearFloor(face: MarketFace): void {
  const { area, foot } = face.site.city.footprints();
  for (let along = -face.length / 2 + 0.2; along < face.length / 2 - 0.2; along += 0.1)
    for (let out = -2.3; out < 0.6; out += 0.1) {
      const [x, , z] = face.at(along, 0, out);
      const i = Math.floor((x - (area[0] ?? 0)) * 4);
      const j = Math.floor((z - (area[2] ?? 0)) * 4);
      foot.grid[j * foot.w + i] = 0;
    }
}

/** Arcade to walk through: pillars, glass band above and the back wall with the restaurants */
export function drawBohl1Arcade(kit: PhotoKit): void {
  const { site } = kit;
  const face = new MarketFace(site, [...ARCADE.line], ARCADE.base, 'hecht');
  const wall = site.city.wallOf('311107335');
  openWall(site, wall);
  drawShell(face, wall);
  drawGlassBand(face);
  drawPillarsAndShops(face);
  const board = '#3a2420';
  drawSign(kit, face, { text: 'STEAKHOUSE  AL CAPONE', color: '#f2ead8', board }, [3.4, 2.95, -2.5], 0.5);
  drawSign(kit, face, { text: 'RESTAURANT', color: '#f2ead8', board }, [-4.2, 2.95, -2.5], 0.5);
  clearFloor(face);
}
