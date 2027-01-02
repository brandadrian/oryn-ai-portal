// Plants and animals of the areas in content/2027/dreiweieren.json (FR-104, FR-106, FR-110), drawn by world/nature
import type { Object3D } from 'three';
import type { NatureArea, TreeKind } from '../../../content/schemas/dreiweieren';
import { distanceToRing } from '../../../domain/city/ring';
import { isInWater, type Shore } from '../../../domain/city/water';
import { createDucks, moveDuck, type Duck, type Pond } from '../../../domain/nature/ducks';
import { createRandomFor, type Random } from '../../../shared/random';
import type { TileView } from '../../../world/city/district/tile-view';
import { createDuck, createLilies, createReeds } from '../../../world/nature/nature-view';
import { createBark } from '../../../world/city/bark';
import {
  createShorePlants,
  createShoreTrees,
  type ShorePlants,
  type ShoreTree,
} from '../../../world/nature/shore-trees';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Plants and animals appear this near to the player */
const ACTIVE_M = 220;
/** From the middle of a tile to its corner */
const NEIGHBOUR_M = 142;

const isNear = (area: NatureArea, x: number, z: number, more = 0): boolean =>
  Math.hypot(x - area.at[0], z - area.at[1]) < area.radius + more;

const tileAt = (x: number, z: number): TileView | undefined => {
  const tile = parts.districts.districts.tileAt(x, z);
  return tile && 'group' in tile ? tile : undefined;
};

/** Trees below this height get the look of the small ones */
const SMALL_TREE_M = 9;
/** Between two bushes of a thicket */
const THICKET_STEP_M = 1.5;
/** Between two clumps of reed */
const REED_STEP_M = 1.3;
/** Cards with leaves of one tree */
const LEAVES = { full: 420, small: 210 };

/** Plants of each tile. The measured trees among them are taken out of the usual ones. */
const taken = new Map<string, ShoreTree[]>();

const kindOf = (name: string): TreeKind => {
  const kind = content.dreiweieren.treeKinds[name];
  if (!kind) throw new Error(`Unknown kind of tree: ${name}`);
  return kind;
};

const shoreDistance = ({ water = [] }: TileView, x: number, z: number): number =>
  Math.min(Infinity, ...water.map(({ outer }) => distanceToRing(outer, x, z)));

function takeTrees(tile: TileView, area: NatureArea): void {
  const { shoreReach } = content.dreiweieren;
  const own = taken.get(tile.key) ?? [];
  tile.trees = tile.trees.filter(([east, south, heightCm, radiusCm]) => {
    const [x, z] = [tile.cx + east / 100, tile.cz + south / 100];
    if (!isNear(area, x, z) || shoreDistance(tile, x, z) > shoreReach) return true;
    const height = heightCm / 100;
    // The place decides, so that a tree has the same look at every start
    const name = area.trees[Math.abs(Math.round(x * 7 + z * 13)) % area.trees.length] ?? area.smallTree;
    const kind = kindOf(height < SMALL_TREE_M ? area.smallTree : name);
    own.push({ x, z, ground: 0, height, radius: radiusCm / 100, kind });
    return false;
  });
  taken.set(tile.key, own);
}

type Place = readonly [x: number, z: number];

/** Places on the shore of a tile near the line between two places, about `step` metres apart */
function alongShore(tile: TileView, from: Place, to: Place, step: number, random: Random): Shore[] {
  const half = parts.districts.districts.tile / 2;
  const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / step);
  return Array.from({ length: count }, (_, i) => {
    const share = (i + random()) / count;
    const [x, z] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
    const isOwn = Math.abs(x - tile.cx) <= half && Math.abs(z - tile.cz) <= half;
    return isOwn ? parts.water.waterShore(tile, x, z, 12) : null;
  }).filter((shore) => shore !== null);
}

/** Bushes that follow the shore. Each tile plants those at its own part of the shore */
function growThickets(tile: TileView, area: NatureArea, random: Random): ShoreTree[] {
  const kind = kindOf('shrub');
  return area.thickets.flatMap(({ from, to, height: [lowest, highest] }) =>
    alongShore(tile, from, to, THICKET_STEP_M, random).flatMap((shore) => {
      const height = lowest + random() ** 1.6 * (highest - lowest);
      const back = 0.7 + random() * 1.8;
      const at = { x: shore.x - shore.nx * back, z: shore.z - shore.nz * back };
      if (parts.terrain.footprint(at.x, at.z)) return [];
      return [{ ...at, ground: 0, height, radius: height * 0.5, kind }];
    }),
  );
}

function plantShore(tile: TileView, group: Object3D, area: NatureArea, plants: ShorePlants): void {
  const random = createRandomFor(tile.i * 31 + tile.j * 7 + 8800);
  const trees = [...(taken.get(tile.key) ?? []), ...growThickets(tile, area, random)];
  const standing = trees.map((tree) => ({ ...tree, ground: game.ground(tree.x, tree.z) }));
  taken.delete(tile.key);
  if (standing.length) group.add(...createShoreTrees(standing, plants, random));
  const reeds = area.reeds.flatMap(({ from, to }) =>
    alongShore(tile, from, to, REED_STEP_M, random).map(({ x, z, nx, nz, level }) => ({
      x: x + nx * 0.35,
      y: level,
      z: z + nz * 0.35,
    })),
  );
  if (reeds.length) group.add(createReeds(reeds, random));
  const lilies = area.lilies.flatMap(({ at, radius, count }) => {
    const water = tile.water?.find((deep) => isInWater(deep, ...at));
    if (!water) return [];
    const spots = Array.from({ length: count }, () => {
      const [angle, distance] = [random() * 7, Math.sqrt(random()) * radius];
      return { x: at[0] + Math.cos(angle) * distance, y: water.level, z: at[1] + Math.sin(angle) * distance };
    });
    return spots.filter(({ x, z }) => isInWater(water, x, z));
  });
  if (lilies.length) group.add(createLilies(lilies, random));
}

/** The ducks of an area, half of them on a phone */
function createFlocks(area: NatureArea, isSmall: boolean, random: Random) {
  return area.animals.flatMap(({ at, radius, count }) => {
    const water = tileAt(...at)?.water?.find((deep) => isInWater(deep, ...at));
    if (!water) return [];
    const isOpen = (x: number, z: number): boolean =>
      isInWater(water, x, z) && distanceToRing(water.outer, x, z) > 0.8 && !parts.water.isOnDeck(x, z);
    const pond: Pond = { x: at[0], z: at[1], radius, isWater: isOpen };
    const ducks: Duck[] = createDucks(isSmall ? Math.ceil(count / 2) : count, pond, random);
    const views = ducks.map(() => {
      const view = createDuck();
      parts.renderer.S.add(view);
      return view;
    });
    return [{ pond, level: water.level, ducks, views }];
  });
}

/** Ducks of one area, created when the player comes near for the first time */
function createLife(area: NatureArea, isSmall: boolean) {
  const [ax, az] = area.at;
  const home = tileAt(ax, az);
  if (!home) return null;
  const random = createRandomFor(4711);

  const flocks = createFlocks(area, isSmall, random);

  return (seconds: number): void => {
    for (const { pond, level, ducks, views } of flocks)
      ducks.forEach((duck, i) => {
        moveDuck(duck, pond, game, seconds, random);
        const view = views[i];
        view?.position.set(duck.x, level, duck.z);
        if (view) view.rotation.y = duck.heading;
        if (view) view.visible = duck.diving === 0;
      });
  };
}

export function setup(): void {
  const { areas } = content.dreiweieren;
  const { tileHooks, landmark } = parts.districtBuild;
  const isSmall = parts.levels.LEVEL === 'niedrig' || !parts.menuHost.hasKeyboard();
  const living = areas.map((): ((seconds: number) => void) | null => null);

  let plants: ShorePlants | undefined;
  const plantsOnce = (): ShorePlants =>
    (plants ??= createShorePlants(
      { leaves: parts.trees.leafMat, bark: createBark(parts.trees.leafClear, 0xffffff) },
      isSmall ? LEAVES.small : LEAVES.full,
      createRandomFor(4712),
    ));

  for (const area of areas) {
    tileHooks.push((tile, phase) => {
      if (!phase && isNear(area, tile.cx, tile.cz, NEIGHBOUR_M)) takeTrees(tile, area);
    });
    const [x, z] = area.at;
    const keys = [-1, 0, 1].flatMap((i) =>
      [-1, 0, 1].map((j) => parts.districts.tileKey(x + i * area.radius, z + j * area.radius)),
    );
    for (const key of new Set(keys))
      landmark(key, (tile, group) => {
        plantShore(tile, group, area, plantsOnce());
      });
  }

  // Runs with the player, once per picture
  const before = game.heroStep;
  game.heroStep = (seconds) => {
    before(seconds);
    areas.forEach((area, i) => {
      if (!isNear(area, game.x, game.z, ACTIVE_M)) return;
      living[i] ??= createLife(area, isSmall);
      living[i]?.(seconds);
    });
  };
}
