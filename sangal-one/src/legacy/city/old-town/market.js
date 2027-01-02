// SANGAL ONE · Marktplatz, Bohl, Waaghaus und Karlstor von Hand in der vermessenen Stadt
import { drawMarketSquare } from '../../../world/places/old-town/market-square/market-square';
import { createMarketSite } from '../../../world/places/old-town/market-square/market-site';
import { wallsBehindFronts } from '../../../world/places/old-town/market-square/rest-walls';
import { measured } from '../../core/loaded-data.js';
import { clock } from '../../core/parts.js';
import { S } from '../../core/renderer.js';
import { game } from '../../core/state.js';
import { facade } from '../facades.js';
import { TILE_TINTS, corner, flatRoof, styleOf } from '../measured.js';
import { placeTools } from '../place-tools.js';
import { cycle, stall, terrasse } from '../street.js';
import { HOUSES } from './houses.js';
import { HAND, rubble, slateRoof } from './market-houses.js';

export let marketFurniture;

// Übrige Wände der Häuser mit eigener Front aus dem Baukasten
function drawRestWalls(fronts) {
  const isAtSquare = (h) => (HAND[h[0] + ':' + Math.round(h[2])] || HAND[h[0]])?.platz;
  for (const [w, h] of wallsBehindFronts(measured.houses, fronts, isAtSquare)) {
    const [x, z, u, v, base, eave, ridge, street, raised] = w;
    facade(
      x,
      z,
      u,
      v,
      eave,
      1,
      { ...styleOf(w[10] || h[0]), dormers: 0 },
      { base, ridge, street, raised, bare: true, corner: corner.get(w) },
      '',
      false,
    );
  }
}

export function setup() {
  const site = createMarketSite(placeTools(), game.batch, S, {
    tileTints: TILE_TINTS,
    flatRoof,
    clock,
    wallOf: (id) => HAND[id]?.wall || HOUSES[id.split(':')[0]].wall,
    footprints: () => measured,
  });
  const drawLater = drawMarketSquare(site, { materials: { rubble, slateRoof }, drawRestWalls });
  marketFurniture = () =>
    drawLater({
      stall: ([x, z, angle], kind, color) => stall(x, z, angle, kind, color),
      terrace: (x, z, color) => terrasse(x, z, true, color, true),
      bicycle: (x, z, angle) => cycle(x, z, angle),
    });
}
