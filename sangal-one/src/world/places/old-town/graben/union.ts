import type { MeshStandardMaterial } from 'three';
import { createPlacedSurface } from '../../../rendering/materials';
import type { SurveyedWall } from '../east-tools';
import type { Plane } from './plane';
import { drawUnionSouth, drawUnionWest } from './suedbar';
import { drawUnionWall, UNION_METAL, type ShopAt } from './union-facade';
import { planeOf, wallsOf, type GrabenWork } from './work';

const isNear = (value: number, target: number): boolean => Math.abs(value - target) < 1.5;

/** Which window a shop of the west side shows */
const westWindow =
  (work: GrabenWork): ShopAt =>
  (plane, along) => {
    const z = plane.at3(along, 0)[2];
    if (z > -107.5) return 3;
    return work.content.unionShops.find((shop) => Math.abs(shop.z - z) < 2.6)?.window ?? 5;
  };

function drawUnionHouse(work: GrabenWork, wall: SurveyedWall, stone: MeshStandardMaterial): void {
  const [x, z, endX, endZ, base, eave] = wall;
  const isWest = isNear((x + endX) / 2, -189.3) && isNear((z + endZ) / 2, -122.8);
  const isSouth = isNear(x, -178.42);
  const west = westWindow(work);
  const shop: ShopAt = (plane, along) => (isWest ? west(plane, along) : isSouth ? 3 : 5);
  const plane = drawUnionWall(work, wall, stone, eave > 19 && base < 2 ? shop : null);
  if (isWest) drawUnionWest(work, plane, work.content.unionShops);
  if (isSouth) drawUnionSouth(work, plane);
}

/** Upper part of the annex on the higher ground */
function drawAnnexTop(plane: Plane, stone: MeshStandardMaterial): void {
  const { length, base, eave } = plane;
  plane.quad(stone, [-length / 2, length / 2], [base, eave], 0.03);
  if (length <= 4) return;
  const count = Math.round(length / 1.95);
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) * length) / count - length / 2;
    plane.part([along, 14.2 + 1.42, 0.05], [1.42, 1.72, 1], 0xdbe2e6, 'pane');
    plane.part([along, 14.2 + 1.42, 0.05], [1.42, 1.72, 1], UNION_METAL, 'frameFar');
  }
}

/** Annex at Marktplatz with the flower market */
function drawFlowerMarket(work: GrabenWork, wall: SurveyedWall, stone: MeshStandardMaterial): void {
  const isNorth = isNear(wall[1], -157.3);
  const measured = planeOf(work, wall);
  if (measured.eave > 19 && measured.base > 10) {
    drawAnnexTop(measured, stone);
    return;
  }
  const plane = drawUnionWall(work, wall, stone, isNorth ? () => 4 : null);
  if (!isNorth) return;
  const along = plane.length / 2 - 4.6;
  plane.part([along, 4.75, 1.5], [6.4, 0.6, 0.12], 0x23392e);
  plane.text('BLUMENMARKT', [along, 4.76, 1.58], 0.4, '#f2ead2', { font: 'bold $ Georgia', spacing: 4 });
  const window = work.site.tools.kit.materials.shopWindows[3];
  if (window) plane.quad(window, [along - 3, along + 3], [0.5, 4], 0.16, [1.9, 1]);
}

/** Union, Oberer Graben 3, and the annex with the flower market */
export function drawUnion(work: GrabenWork): void {
  const stone = createPlacedSurface(work.site.tools.kit.plasters.get(18, true), 0xf0e9d8);
  const { union, flowerMarket } = work.content.houses;
  for (const wall of wallsOf(work, union)) drawUnionHouse(work, wall, stone);
  for (const wall of wallsOf(work, flowerMarket)) drawFlowerMarket(work, wall, stone);
}
