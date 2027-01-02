// Measured houses and streets of the old town, see domain/city/ and world/city/
import type { MeshStandardMaterial } from 'three';
import {
  findCorners,
  findFronts,
  type CornerPiece,
  type Line,
  type MeasuredWall,
} from '../../../domain/city/old-town-walls';
import type { HouseStyle } from '../../../world/building-kit/house-style';
import { createOldTownStyle, type KnownHouses } from '../../../world/city/invented-style';
import { drawOldTownHouses, type OldTownParts } from '../../../world/city/old-town-houses';
import {
  createKerb,
  createSetts,
  drawAbbeyPaving,
  drawSetts,
  drawStreets,
} from '../../../world/city/old-town-streets';
import { drawRoundOriel, ROUND_ORIEL_HOUSE } from '../../../world/city/round-oriel';
import { createPlacedSurface } from '../../../world/rendering/materials';
import { content, data, measured } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Roof tiles in four colours, and flat roofs */
export let TILE_TINTS: MeshStandardMaterial[];
export let flatRoof: MeshStandardMaterial;
/** Walls that together make up a round corner */
export let corner: ReadonlyMap<MeasuredWall, CornerPiece>;

const known: KnownHouses = {
  describe: (id) => parts.houses.HOUSES[id],
  get names() {
    return measured.names;
  },
};
export const styleOf = (id: string): HouseStyle =>
  createOldTownStyle(id, false, parts.facades.cityKit, known);

const ROOF_TINTS = [0xdf9c7a, 0xc98a6a, 0xb77c62, 0xd2a184];
const PLINTH_COLOR = 0xaaa79f;

const plaster = (grain: number, color: number, hasJoints = false): MeshStandardMaterial =>
  createPlacedSurface(parts.facades.cityKit.plasters.get(grain, hasJoints), color);

function paintKnownHouses(): void {
  for (const house of Object.values(parts.houses.HOUSES)) {
    house.isOwn = true;
    // The pictures of plaster take turns, so one is taken even for houses that already have their brick
    const wall = plaster(16, house.color);
    house.wall ??= wall;
    house.base = plaster(20, house.baseColor ?? PLINTH_COLOR, true);
  }
}

/** Middle line of a street as single pieces */
const linesOf = (street: string): Line[] =>
  data
    .filter(([, , , , name]) => name === street)
    .flatMap(([, points]) =>
      points.slice(1).map(([toX, toZ], i): Line => {
        const [x, z] = points[i] ?? [toX, toZ];
        return [x, z, toX, toZ];
      }),
    );

function createHouseTools(
  fronts: OldTownParts['fronts'],
  corners: OldTownParts['corners'],
  copper: MeshStandardMaterial,
): OldTownParts {
  const { ownFacades } = parts.marketHouses;
  return {
    kit: parts.facades.cityKit,
    batch: game.batch,
    scene: parts.renderer.S,
    clockFace: parts.shapes.clock,
    roofs: { tiles: TILE_TINTS, flat: flatRoof, copper },
    groundAt: game.ground,
    known,
    // Two houses with the same number are told apart by their place
    finishOf: ([id, , x]) => ownFacades[`${id}:${Math.round(x)}`] ?? ownFacades[id],
    fronts,
    corners,
    shapes: measured.shapes,
    roofTriangles: measured.roofs,
  };
}

export function setup(): void {
  const { S: scene, rand: random, roof, grass, street, abbeyPaving } = parts.renderer;
  const { HOUSES } = parts.houses;
  const shoppingStreet = content.oldTownFurniture.shoppingStreet;
  TILE_TINTS = ROOF_TINTS.map((color) => createPlacedSurface(roof.map, color));
  flatRoof = plaster(30, 0x8f8d86);
  const copper = plaster(18, 0x6f9a8b);
  paintKnownHouses();
  const fronts = findFronts(measured.houses, HOUSES, linesOf(shoppingStreet.name));
  corner = findCorners(measured.houses);
  drawOldTownHouses(createHouseTools(fronts, corner, copper), measured.houses);
  parts.shapes.roads.push(...drawStreets(game.batch, data, { grass, street, kerb: createKerb() }));
  drawAbbeyPaving(game.batch, abbeyPaving);
  drawSetts(game.batch, createSetts(random), shoppingStreet.line);
  const front = fronts.get(ROUND_ORIEL_HOUSE);
  const wall = HOUSES[ROUND_ORIEL_HOUSE]?.wall;
  if (front && wall) drawRoundOriel(scene, game.batch, front, wall);
}
