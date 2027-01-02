// SANGAL ONE · Measured houses and streets of the old town. Former names for domain/city/ and world/city/
import { findCorners, findFronts } from '../../domain/city/old-town-walls';
import { clipToOldTown } from '../../domain/city/old-town-area';
import { createOldTownStyle } from '../../world/city/invented-style';
import { forEachTriangle } from '../../world/city/measured-triangles';
import { drawOldTownHouses } from '../../world/city/old-town-houses';
import { createSetts, drawAbbeyPaving, drawSetts, drawStreets } from '../../world/city/old-town-streets';
import { drawRoundOriel, ROUND_ORIEL_HOUSE } from '../../world/city/round-oriel';
import { content, data, measured } from '../core/loaded-data.js';
import { clock, roads } from '../core/parts.js';
import { S, abbeyPaving, grass, rand, roof, street } from '../core/renderer.js';
import { game } from '../core/state.js';
import { cityKit, placed, plasterTex, readFormerLook } from './facades.js';
import { HAND } from './old-town/market-houses.js';
import { HOUSES } from './old-town/houses.js';

export let TILE_TINTS, flatRoof, corner;
export const clipCore = clipToOldTown;
export const shapeTris = (from, count, each) => forEachTriangle(measured.shapes, [from, count], each);

const known = {
  describe: (id) => HOUSES[id] && readFormerLook(HOUSES[id]),
  get names() {
    return measured.names;
  },
};
export const styleOf = (id, isPlain) => createOldTownStyle(id, !!isPlain, cityKit, known);

const ROOF_TINTS = [0xdf9c7a, 0xc98a6a, 0xb77c62, 0xd2a184];
const PLINTH_COLOR = 0xaaa79f;

function paintKnownHouses() {
  for (const house of Object.values(HOUSES)) {
    house.own = true;
    house.wall = placed(plasterTex(16), house.color);
    house.base = placed(plasterTex(20, true), house.baseColor || PLINTH_COLOR);
  }
}

// Middle line of a street as single pieces
const linesOf = (street) =>
  data
    .filter((line) => line[4] === street)
    .flatMap(([, points]) => points.slice(1).map((end, i) => [...points[i], ...end]));

export function setup() {
  const shoppingStreet = content.oldTownFurniture.shoppingStreet;
  TILE_TINTS = ROOF_TINTS.map((color) => placed(roof.map, color));
  flatRoof = placed(plasterTex(30), 0x8f8d86);
  const copper = placed(plasterTex(18), 0x6f9a8b);
  paintKnownHouses();
  const fronts = findFronts(measured.houses, HOUSES, linesOf(shoppingStreet.name));
  corner = findCorners(measured.houses);
  const parts = {
    kit: cityKit,
    batch: game.batch,
    scene: S,
    clockFace: clock,
    roofs: { tiles: TILE_TINTS, flat: flatRoof, copper },
    groundAt: game.ground,
    known,
    // Two houses with the same number are told apart by their place
    finishOf: ([id, , x]) => HAND[`${id}:${Math.round(x)}`] || HAND[id],
    fronts,
    corners: corner,
    shapes: measured.shapes,
    roofTriangles: measured.roofs,
  };
  drawOldTownHouses(parts, measured.houses);
  roads.push(...drawStreets(game.batch, data, { grass, street }));
  drawAbbeyPaving(game.batch, abbeyPaving);
  drawSetts(game.batch, createSetts(rand), shoppingStreet.line);
  const front = fronts.get(ROUND_ORIEL_HOUSE);
  if (front) drawRoundOriel(S, game.batch, front, HOUSES[ROUND_ORIEL_HOUSE].wall);
}
