// SANGAL ONE · Marktplatz, Bohl, Waaghaus und Karlstor von Hand in der vermessenen Stadt
import { parts } from '../../parts.js';
import { drawMarketSquare } from '../../../world/places/old-town/market-square/market-square';
import { createMarketSite } from '../../../world/places/old-town/market-square/market-site';
import { wallsBehindFronts } from '../../../world/places/old-town/market-square/rest-walls';
import { measured } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';

export let marketFurniture;

// Übrige Wände der Häuser mit eigener Front aus dem Baukasten
function drawRestWalls(fronts) {
  const isAtSquare = (h) =>
    (parts.marketHouses.HAND[h[0] + ':' + Math.round(h[2])] || parts.marketHouses.HAND[h[0]])?.platz;
  for (const [w, h] of wallsBehindFronts(measured.houses, fronts, isAtSquare)) {
    const [x, z, u, v, base, eave, ridge, street, raised] = w;
    parts.facades.facade(
      x,
      z,
      u,
      v,
      eave,
      1,
      { ...parts.measured.styleOf(w[10] || h[0]), dormers: 0 },
      { base, ridge, street, raised, bare: true, corner: parts.measured.corner.get(w) },
      '',
      false,
    );
  }
}

export function setup() {
  const site = createMarketSite(parts.placeTools.placeTools(), game.batch, parts.renderer.S, {
    tileTints: parts.measured.TILE_TINTS,
    flatRoof: parts.measured.flatRoof,
    clock: parts.shapes.clock,
    wallOf: (id) => parts.marketHouses.HAND[id]?.wall || parts.houses.HOUSES[id.split(':')[0]].wall,
    footprints: () => measured,
  });
  const drawLater = drawMarketSquare(site, {
    materials: { rubble: parts.marketHouses.rubble, slateRoof: parts.marketHouses.slateRoof },
    drawRestWalls,
  });
  marketFurniture = () =>
    drawLater({
      stall: ([x, z, angle], kind, color) => parts.street.stall(x, z, angle, kind, color),
      terrace: (x, z, color) => parts.street.terrasse(x, z, true, color, true),
      bicycle: (x, z, angle) => parts.street.cycle(x, z, angle),
    });
}
