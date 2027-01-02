import type { MeshStandardMaterial } from 'three';
import type { StationContent } from '../../../content/schemas/station';
import type { PlasterPictures } from '../../building-kit/facade-materials';
import type { PlaceTools } from '../../building-kit/place-tools';
import { paintTexture, type Context } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { BinaryClock } from './binary-clock';
import { createGlassMaterials, type GlassMaterials } from './glass-pictures';
import { createPlatformMaterials, type PlatformMaterials } from './platform-pictures';
import { createRollingStock, type Stock, type StockKind } from './rolling-stock';
import { createLetters, createSignMaterials, type SignMaterials } from './sign-pictures';
import { addStationParts } from './station-parts';
import { createStoneMaterials, type StoneMaterials } from './stone-pictures';

function paintDoorLeaf(context: Context, left: number): void {
  context.strokeStyle = '#4f2a15';
  context.lineWidth = 5;
  context.strokeRect(left + 16, 18, 98, 222);
  context.strokeRect(left + 16, 256, 98, 104);
  context.fillStyle = '#1f2a30';
  context.beginPath();
  context.ellipse(left + 65, 126, 30, 74, 0, 0, 7);
  context.fill();
  context.strokeStyle = '#a8682f';
  context.lineWidth = 6;
  context.stroke();
  context.strokeStyle = '#14181a';
  context.lineWidth = 3;
  for (let bar = -1; bar < 2; bar++) {
    context.beginPath();
    context.moveTo(left + 65 + bar * 14, 60);
    context.quadraticCurveTo(left + 65 - bar * 16, 126, left + 65 + bar * 14, 192);
    context.stroke();
  }
}

/** Oak doors of the portals, two leaves with an oval window */
const createOak = (random: () => number): MeshStandardMaterial =>
  createSurface(
    paintTexture(256, 384, (context, fill) => {
      fill(0, 0, 256, 384, '#7a4322');
      for (let i = 0; i < 90; i++)
        fill(random() * 256, 0, 1 + random() * 2, 384, random() < 0.5 ? '#5e311855' : '#9a5a3055');
      for (const left of [0, 128]) {
        fill(left, 0, 5, 384, '#3d2112');
        paintDoorLeaf(context, left);
        fill(left + 56, 300, 18, 16, '#b98a3c');
      }
    }),
  );

export interface StationMaterials extends StoneMaterials, GlassMaterials, SignMaterials, PlatformMaterials {
  binaryClock: BinaryClock;
  stock: Record<StockKind, Stock>;
  oak: MeshStandardMaterial;
  whitePlaster: MeshStandardMaterial;
  concrete: MeshStandardMaterial;
  /** Letters of the grid houses by the number of the house: sign above the shops and name at the top */
  gridLetters: Map<string, { sign: MeshStandardMaterial; top: MeshStandardMaterial }>;
  /** Signs of the pier houses by the number of the house */
  pierSigns: Map<string, MeshStandardMaterial>;
  plain: MeshStandardMaterial;
  /** Plaster pictures of the city, painted when first used */
  plasters: PlasterPictures;
  shopWindows: readonly MeshStandardMaterial[];
}

/** All pictures of the station, painted once. The order keeps the order of the random numbers of the city. */
export function createStationMaterials(tools: PlaceTools, place: StationContent): StationMaterials {
  const { random, kit } = tools;
  addStationParts(kit.parts, tools.shapes.cube, kit.materials.plain);
  const stone = createStoneMaterials(random, kit.plasters);
  const glass = createGlassMaterials(random);
  const signs = createSignMaterials(random, place.labels);
  const binaryClock = new BinaryClock();
  const stock = createRollingStock();
  const oak = createOak(random);
  const whitePlaster = createSurface(kit.plasters.get(14), 0xe3ded0);
  const concrete = createSurface(kit.plasters.get(30), 0x9b9284);
  const gridLetters = new Map(
    place.gridHouses.map(({ id, sign, top }) => [id, { sign: createLetters(sign), top: createLetters(top) }]),
  );
  const pierSigns = new Map(
    place.pierHouses.flatMap(({ id, sign }) => (sign ? [[id, createLetters(sign)] as const] : [])),
  );
  const { plain, shopWindows } = kit.materials;
  return {
    ...stone,
    ...glass,
    ...signs,
    ...createPlatformMaterials(place.labels),
    binaryClock,
    stock,
    oak,
    whitePlaster,
    concrete,
    gridLetters,
    pierSigns,
    plain,
    plasters: kit.plasters,
    shopWindows,
  };
}
