// Marktplatz, Bohl, Waaghaus and Karlstor by hand in the measured city, see world/places/old-town/market-square/
import { drawFacade } from '../../../../world/building-kit/facade/facade';
import { forEachTriangle, type Triangle } from '../../../../world/city/measured-triangles';
import { drawBicycle } from '../../../../world/city/furniture/bicycle';
import { drawMarketStall } from '../../../../world/city/furniture/market-stall';
import { drawCafeTable } from '../../../../world/city/furniture/street-furniture';
import {
  createMarketSite,
  type MarketSite,
} from '../../../../world/places/old-town/market-square/market-site';
import {
  drawMarketSquare,
  type MarketSquare,
} from '../../../../world/places/old-town/market-square/market-square';
import { drawPosterStands } from '../../../../world/places/old-town/market-square/poster-stands';
import { wallsBehindFronts } from '../../../../world/places/old-town/market-square/rest-walls';
import { ownerOf, type MeasuredHouse } from '../../../../world/places/old-town/measured-city';
import { content, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

/** Draws the stalls, tables and bicycles together with the furniture of the streets */
export let marketFurniture: () => void;

function isAtSquare([id, , x]: MeasuredHouse): boolean {
  const { ownFacades } = parts.marketHouses;
  return Boolean((ownFacades[`${id}:${Math.round(x)}`] ?? ownFacades[id])?.isAtSquare);
}

/** The other walls of the houses with their own front come from the building kit. */
const drawRestWalls: MarketSquare['drawRestWalls'] = (fronts) => {
  for (const [wall, house] of wallsBehindFronts(measured.houses, fronts, isAtSquare)) {
    const [x, z, toX, toZ, base, eave, ridge, isAtStreet, isRaised] = wall;
    const facade = {
      from: { x, z },
      to: { x: toX, z: toZ },
      base,
      eave,
      ridge,
      isAtStreet: Boolean(isAtStreet),
      isRaised: Boolean(isRaised),
      isBare: true,
      corner: parts.measured.corner.get(wall),
      shopKey: '',
      mayHaveShop: false,
    };
    const style = { ...parts.measured.styleOf(ownerOf(wall, house)), dormers: 0 };
    drawFacade(parts.facades.cityKit, game.batch, facade, style);
  }
};

function wallOf(id: string): ReturnType<MarketSite['city']['wallOf']> {
  const [houseId = id] = id.split(':');
  const wall = parts.marketHouses.ownFacades[id]?.wall ?? parts.houses.HOUSES[houseId]?.wall;
  if (!wall) throw new Error(`House ${id} has no plaster`);
  return wall;
}

/** Triangles of the walls of the houses with their own front */
function wallsAtSquare(): Triangle[] {
  const walls: Triangle[] = [];
  let first = measured.roofs;
  for (const house of measured.houses) {
    const count = house[5];
    if (isAtSquare(house))
      forEachTriangle(measured.shapes, [first, count], (triangle) => {
        walls.push(triangle);
      });
    first += count;
  }
  return walls;
}

function createFurniture(): Parameters<ReturnType<typeof drawMarketSquare>>[0] {
  const { batch } = game;
  const tools = parts.placeTools.placeTools();
  const { produce: goodsMaterial, awning } = parts.shapes;
  return {
    stall: (at, goods, color) => {
      drawMarketStall(batch, tools.addObstacle, { at, goods, color, goodsMaterial, awning });
    },
    terrace: (x, z, color) => {
      drawCafeTable(batch, tools, parts.street.umbrella, { at: [x, z], umbrella: color, isDark: true });
    },
    bicycle: (x, z, turn) => {
      drawBicycle(batch, parts.renderer.cube, [x, z, turn]);
    },
  };
}

export function setup(): void {
  const site = createMarketSite(parts.placeTools.placeTools(), game.batch, parts.renderer.S, {
    tileTints: parts.measured.TILE_TINTS,
    flatRoof: parts.measured.flatRoof,
    clock: parts.shapes.clock,
    wallOf,
    footprints: () => measured,
  });
  const drawLater = drawMarketSquare(site, {
    materials: parts.marketHouses.materials,
    drawRestWalls,
    facades: { houses: content.facades.houses, walls: wallsAtSquare() },
  });
  drawPosterStands(site, content.posters);
  marketFurniture = () => {
    drawLater(createFurniture());
  };
}
