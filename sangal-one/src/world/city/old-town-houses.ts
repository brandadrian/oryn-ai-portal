// The measured houses of the old town: roofs and walls as they were surveyed, facades from the building kit
import type { Material, Object3D } from 'three';
import { createRandomFor } from '../../shared/random';
import {
  houseOfWall,
  type CornerPiece,
  type MeasuredHouse,
  type MeasuredWall,
} from '../../domain/city/old-town-walls';
import type { BuildingKit } from '../building-kit/building-kit';
import type { CityBatch } from '../building-kit/city-batch';
import { drawFacade } from '../building-kit/facade/facade';
import type { HouseStyle } from '../building-kit/house-style';
import { drawChurchWall } from './church-walls';
import { createOldTownStyle, type KnownHouses } from './invented-style';
import { alongWall, forEachTriangle, roofPicture, steepnessOf, type Normal } from './measured-triangles';

/** Houses with their own walls or roof */
export interface HouseFinish {
  wall?: Material;
  roof?: Material;
  /** Roof of a church tower. The walls of such a church are drawn by hand */
  spire?: Material;
  /** The facade is drawn by hand */
  isOwn?: boolean;
  /** The whole house is drawn elsewhere */
  isHandBuilt?: boolean;
}

export interface OldTownRoofs {
  tiles: readonly Material[];
  flat: Material;
  copper: Material;
}

export interface OldTownParts {
  kit: BuildingKit;
  batch: CityBatch;
  /** Clocks are added here */
  scene: Object3D;
  clockFace: Material;
  roofs: OldTownRoofs;
  groundAt: (x: number, z: number) => number;
  known: KnownHouses;
  finishOf: (house: MeasuredHouse) => HouseFinish | undefined;
  fronts: ReadonlyMap<string, MeasuredWall>;
  corners: ReadonlyMap<MeasuredWall, CornerPiece>;
  shapes: Int16Array;
  /** The triangles of all walls follow after this many of roofs */
  roofTriangles: number;
}

/** Cathedral and St. Laurenzen have their own scripts */
const DRAWN_BY_HAND = ['131605938', '131609342'];
/** Waaghaus, a plain house with red shutters */
const WEIGH_HOUSE = { id: '99877754', shutter: 0x8c2b2b };
/** Houses around the abbey have no shops */
const ABBEY = { minX: -75, maxX: 125, minZ: 40, maxZ: 215 };
/** Above this height the roof of a church belongs to its tower */
const TOWER_M = { usual: 34, withHelm: 27 };
const WALL_PICTURE_M = 3;
const LEVEL = 0.2;
const SLOPED = 0.35;

export function drawOldTownHouses(parts: OldTownParts, houses: readonly MeasuredHouse[]): void {
  let roof = 0;
  let wall = parts.roofTriangles;
  for (const house of houses) {
    const [id, , , , roofCount, wallCount] = house;
    if (!DRAWN_BY_HAND.includes(id) && !parts.finishOf(house)?.isHandBuilt)
      drawHouse(parts, house, { roof: [roof, roofCount], wall: [wall, wallCount] });
    roof += roofCount;
    wall += wallCount;
  }
}

type Range = readonly [first: number, count: number];

/** Houses in the square of the abbey have plain walls and no shops, except for those that are described. */
const isAtAbbey = ([id, , x, z]: MeasuredHouse, known: KnownHouses): boolean =>
  x > ABBEY.minX && x < ABBEY.maxX && z > ABBEY.minZ && z < ABBEY.maxZ && !known.describe(id);

function drawHouse(parts: OldTownParts, house: MeasuredHouse, ranges: { roof: Range; wall: Range }): void {
  const { kit, batch, known, shapes } = parts;
  const [id, isChurch] = house;
  const isAbbeyHouse = isAtAbbey(house, known);
  const isWeighHouse = id === WEIGH_HOUSE.id;
  const style = createOldTownStyle(id, isAbbeyHouse || isWeighHouse, kit, known);
  if (isWeighHouse) style.shutter = WEIGH_HOUSE.shutter;
  const finish = parts.finishOf(house) ?? {};
  const hasTiles = drawRoof(parts, house, ranges.roof, finish);
  const wallMaterial = finish.wall ?? (isChurch ? kit.materials.churchWall : style.wall);
  forEachTriangle(shapes, ranges.wall, (triangle, normal) => {
    const uvs = triangle.flatMap((corner) => [
      alongWall(corner, normal) / WALL_PICTURE_M,
      corner[1] / WALL_PICTURE_M,
    ]);
    batch.triangle(wallMaterial, triangle, uvs);
  });
  if (isChurch) {
    if (!finish.spire) drawChurch(parts, house);
    return;
  }
  const mayHaveShop = !isAbbeyHouse && !isWeighHouse;
  if (!finish.isOwn) drawFacades(parts, house, style, { hasTiles, isAbbeyHouse, mayHaveShop });
}

/** Returns whether most of the roof is sloped, so that it has tiles. */
function drawRoof(
  { batch, groundAt, roofs, shapes }: OldTownParts,
  [id, isChurch, x, z]: MeasuredHouse,
  range: Range,
  finish: HouseFinish,
): boolean {
  const choice = Math.floor(createRandomFor(Number(id) + 5)() * roofs.tiles.length);
  const tiles = finish.roof ?? roofs.tiles[choice] ?? roofs.flat;
  const towerUp = finish.spire ? TOWER_M.withHelm : TOWER_M.usual;
  const materialOf = (up: number, normal: Normal): Material => {
    if (isChurch && up - groundAt(x, z) > towerUp) return finish.spire ?? roofs.copper;
    return steepnessOf(normal) < LEVEL ? roofs.flat : tiles;
  };
  let sloped = 0;
  let level = 0;
  forEachTriangle(shapes, range, (triangle, normal) => {
    const material = materialOf(triangle[0][1], normal);
    if (steepnessOf(normal) > SLOPED) sloped++;
    else level++;
    const size = material === tiles ? 2.2 : 3;
    batch.triangle(
      material,
      triangle,
      triangle.flatMap((corner) => roofPicture(corner, normal, size)),
    );
  });
  return sloped > level * 1.5;
}

function drawChurch({ batch, scene, clockFace }: OldTownParts, [, , , , , , walls]: MeasuredHouse): void {
  for (const [x1, z1, x2, z2, base, eave, , , isRaised] of walls) {
    const wall = { from: { x: x1, z: z1 }, to: { x: x2, z: z2 }, base, eave, isRaised: Boolean(isRaised) };
    drawChurchWall(batch, wall, { parent: scene, face: clockFace });
  }
}

function drawFacades(
  { kit, batch, known, fronts, corners }: OldTownParts,
  [houseId, , , , , , walls]: MeasuredHouse,
  ownStyle: HouseStyle,
  { hasTiles, isAbbeyHouse, mayHaveShop }: { hasTiles: boolean; isAbbeyHouse: boolean; mayHaveShop: boolean },
): void {
  for (const wall of walls) {
    const [x1, z1, x2, z2, base, eave, ridge, isAtStreet, isRaised, shopKey, neighbour] = wall;
    const id = houseOfWall(wall, houseId);
    const style = neighbour && !isAbbeyHouse ? createOldTownStyle(neighbour, false, kit, known) : ownStyle;
    const hasOwnShops = known.describe(id) !== undefined || (known.names[id]?.length ?? 0) > 1;
    const facade = {
      from: { x: x1, z: z1 },
      to: { x: x2, z: z2 },
      base,
      eave,
      ridge,
      isAtStreet: Boolean(isAtStreet),
      isRaised: Boolean(isRaised),
      isBare: !neighbour || isAbbeyHouse,
      isMain: fronts.get(id) === wall,
      corner: corners.get(wall),
      hasTiles,
      shopKey: hasOwnShops ? '' : shopKey,
      mayHaveShop,
    };
    drawFacade(kit, batch, facade, style);
  }
}
