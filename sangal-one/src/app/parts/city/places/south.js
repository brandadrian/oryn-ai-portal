// SANGAL ONE · Der Süden. Drawn by world/places/south/, content in content/2027/south.json
import { parts } from '../../parts';
import { content } from '../../core/loaded-data';
import { game } from '../../core/state';
import { South } from '../../../../world/places/south/south';
import { HandPlace, drawBeam } from '../../../../world/places/south/hand-place';
import { addSolid } from '../../../../world/places/south/south-tile';
import { drawMeasuredShape } from '../../../../world/places/south/measured-shape';
import { drawBoardwalk } from '../../../../world/places/south/boardwalk';

/** Helpers in their former form, for muehlegg.js */
export const SOUTH = {};

const water = {
  shoreNear: (...args) => parts.water.waterShore(...args),
  isInside: (...args) => parts.water.waterInside(...args),
  addDeck: (tile, [x, z], [halfLength, halfWidth], turn, y) =>
    parts.water.waterDeck(tile, x, z, halfLength, halfWidth, turn, y),
};

function formerPlace(x, z, turn) {
  const place = new HandPlace(game.batch, x, z, turn);
  const at = (u, y, w) => place.at(u, y, w);
  const quad = (m, a, b, c, d, ku = 1, kv = 1) => place.quad(m, [a, b, c, d], ku, kv);
  return {
    x,
    z,
    r: turn,
    W: at,
    box: (u, y, w, lu, h, lw, color, tilt = 0, extra = 0) =>
      place.box([u, y, w], [lu, h, lw], color, tilt, extra),
    kit: (kind, u, y, w, a, b, color = 0xffffff, extra = 0, d = 1) =>
      place.part(kind, [u, y, w], [a, b, d], color, extra),
    beam: (a, b, h, d, color) => place.beam(a, b, [h, d], color),
    quad,
    tri: (m, a, b, c, uvs) => place.triangle(m, [a, b, c], uvs),
    wall: (m, u0, y0, u1, y1, w, k = 2) => place.wall(m, [u0, u1], [y0, y1], w, k),
    side: (m, u, y0, y1, w0, w1, k = 2) => place.side(m, u, [y0, y1], [w0, w1], k),
    solid: (tile, u0, u1, w0, w1) => place.solid(tile, [u0, u1], [w0, w1]),
  };
}

function shareHelpers(south) {
  const { materials, labels } = south;
  Object.assign(SOUTH, {
    place: formerPlace,
    beam: (a, b, h, d, color) => drawBeam(game.batch, a, b, [h, d], color),
    solid: addSolid,
    measuredShape: (tile, id, pick, metres, fix) =>
      drawMeasuredShape(game.batch, tile, { id, pick, metres, fix }),
    label: (text, ground, ink, look) => labels.get(text, ground, ink, look),
    clearLabel: (text, ink, look) => labels.getClear(text, ink, look),
    boardwalk: (tile, a, b, y, width, options = {}) =>
      drawBoardwalk(
        { tools: parts.placeTools.placeTools(), batch: game.batch, tile, water, materials, labels },
        [a, b],
        y,
        width,
        !!options.blocks,
      ),
    M: materials,
    boards: south.boards,
    flatTiles: south.flatTiles,
  });
}

export function setup() {
  const tools = parts.placeTools.placeTools();
  const south = new South(
    tools,
    { water, quarterHouses: parts.districtBuild.QUARTER_HOUSES, randomFor: (id) => parts.facades.dice(id) },
    content.south,
  );
  south.changeHouses();
  shareHelpers(south);
  parts.districtBuild.tileHooks.unshift((tile, phase) => {
    if (!phase) south.changeTile(tile);
  });
  parts.districtBuild.paintHooks.push((tile, context, phase) => {
    if (!phase) south.paintGround(tile, context);
  });
  for (const key of south.bathingTiles)
    parts.districtBuild.landmark(key, (tile, group, batch) =>
      south.drawPonds(parts.placeTools.placeTools(), batch, tile),
    );
  parts.districtBuild.tileHooks.push((tile, phase) => {
    if (phase == 0) south.dressTile(tile);
  });
  parts.districtBuild.landmark(South.CHURCH_TILE, (tile, group, batch) => {
    tile.handGroup = group;
    south.drawChurchHill(parts.placeTools.placeTools(), batch, tile, group);
  });
  parts.districtBuild.landmark(South.STATION_TILE, (tile, group, batch) => {
    tile.handGroup = group;
    south.drawUpperStation(parts.placeTools.placeTools(), batch, tile);
  });
}
