// SANGAL ONE · Measured houses and streets of the old town. Former names for domain/city/ and world/city/
import { parts } from '../parts';
import { findCorners, findFronts } from '../../../domain/city/old-town-walls';
import { clipToOldTown } from '../../../domain/city/old-town-area';
import { createOldTownStyle } from '../../../world/city/invented-style';
import { forEachTriangle } from '../../../world/city/measured-triangles';
import { drawOldTownHouses } from '../../../world/city/old-town-houses';
import { createSetts, drawAbbeyPaving, drawSetts, drawStreets } from '../../../world/city/old-town-streets';
import { drawRoundOriel, ROUND_ORIEL_HOUSE } from '../../../world/city/round-oriel';
import { content, data, measured } from '../core/loaded-data';
import { game } from '../core/state';

export let TILE_TINTS, flatRoof, corner;
export const clipCore = clipToOldTown;
export const shapeTris = (from, count, each) => forEachTriangle(measured.shapes, [from, count], each);

const known = {
  describe: (id) => parts.houses.HOUSES[id] && parts.facades.readFormerLook(parts.houses.HOUSES[id]),
  get names() {
    return measured.names;
  },
};
export const styleOf = (id, isPlain) => createOldTownStyle(id, !!isPlain, parts.facades.cityKit, known);

const ROOF_TINTS = [0xdf9c7a, 0xc98a6a, 0xb77c62, 0xd2a184];
const PLINTH_COLOR = 0xaaa79f;

function paintKnownHouses() {
  for (const house of Object.values(parts.houses.HOUSES)) {
    house.own = true;
    house.wall = parts.facades.placed(parts.facades.plasterTex(16), house.color);
    house.base = parts.facades.placed(parts.facades.plasterTex(20, true), house.baseColor || PLINTH_COLOR);
  }
}

// Middle line of a street as single pieces
const linesOf = (street) =>
  data
    .filter((line) => line[4] === street)
    .flatMap(([, points]) => points.slice(1).map((end, i) => [...points[i], ...end]));

export function setup() {
  const shoppingStreet = content.oldTownFurniture.shoppingStreet;
  TILE_TINTS = ROOF_TINTS.map((color) => parts.facades.placed(parts.renderer.roof.map, color));
  flatRoof = parts.facades.placed(parts.facades.plasterTex(30), 0x8f8d86);
  const copper = parts.facades.placed(parts.facades.plasterTex(18), 0x6f9a8b);
  paintKnownHouses();
  const fronts = findFronts(measured.houses, parts.houses.HOUSES, linesOf(shoppingStreet.name));
  corner = findCorners(measured.houses);
  const houseTools = {
    kit: parts.facades.cityKit,
    batch: game.batch,
    scene: parts.renderer.S,
    clockFace: parts.shapes.clock,
    roofs: { tiles: TILE_TINTS, flat: flatRoof, copper },
    groundAt: game.ground,
    known,
    // Two houses with the same number are told apart by their place
    finishOf: ([id, , x]) => parts.marketHouses.HAND[`${id}:${Math.round(x)}`] || parts.marketHouses.HAND[id],
    fronts,
    corners: corner,
    shapes: measured.shapes,
    roofTriangles: measured.roofs,
  };
  drawOldTownHouses(houseTools, measured.houses);
  parts.shapes.roads.push(
    ...drawStreets(game.batch, data, { grass: parts.renderer.grass, street: parts.renderer.street }),
  );
  drawAbbeyPaving(game.batch, parts.renderer.abbeyPaving);
  drawSetts(game.batch, createSetts(parts.renderer.rand), shoppingStreet.line);
  const front = fronts.get(ROUND_ORIEL_HOUSE);
  if (front) drawRoundOriel(parts.renderer.S, game.batch, front, parts.houses.HOUSES[ROUND_ORIEL_HOUSE].wall);
}
