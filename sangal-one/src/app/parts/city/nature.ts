// Plants and animals of the areas in content/2027/dreiweieren.json (FR-104, FR-106), drawn by world/nature
import type { Object3D } from 'three';
import type { NatureArea } from '../../../content/schemas/dreiweieren';
import { distanceToRing, isInRing, type Ring } from '../../../domain/city/ring';
import { isInWater } from '../../../domain/city/water';
import { createDucks, moveDuck, type Duck, type Pond } from '../../../domain/nature/ducks';
import { createRandomFor, type Random } from '../../../shared/random';
import type { Tree } from '../../../world/city/trees';
import type { TileView } from '../../../world/city/district/tile-view';
import {
  createBushes,
  createDuck,
  createGrass,
  createReeds,
  createTrees,
  GRASS_RADIUS_M,
  type Ground,
} from '../../../world/nature/nature-view';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Plants and animals appear this near to the player */
const ACTIVE_M = 220;
/** New blades grow when the player has walked this far */
const REGROW_M = 5;
const PATCHES = 420;

const isNear = (area: NatureArea, x: number, z: number, more = 0): boolean =>
  Math.hypot(x - area.at[0], z - area.at[1]) < area.radius + more;

/** Rings of the lawns of a tile in metres of the city */
const lawnsOf = ({ areas, cx, cz }: TileView): Ring[] =>
  areas.flatMap(([kind, rings]) =>
    kind === 'grass' || kind === 'garden'
      ? rings.map((ring) =>
          Array.from({ length: ring.length / 2 }, (_, i): [number, number] => [
            cx + (ring[i * 2] ?? 0) / 100,
            cz + (ring[i * 2 + 1] ?? 0) / 100,
          ]),
        )
      : [],
  );

/** Half the width of a path with its edge, no blade grows there */
const PATH_M = 1.8;

/** Whether a point lies on a way near the player */
function pathTest(tiles: readonly TileView[]): (x: number, z: number) => boolean {
  const segments = tiles.flatMap(({ roads, cx, cz }) =>
    roads.flatMap(([, , , , line]) => {
      const points: [number, number][] = [];
      for (let i = 0; i < line.length; i += 2)
        points.push([cx + (line[i] ?? 0) / 100, cz + (line[i + 1] ?? 0) / 100]);
      return points.slice(1).flatMap((to, i) => {
        const from = points[i] ?? to;
        const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
        const reach = GRASS_RADIUS_M + Math.hypot(to[0] - from[0], to[1] - from[1]) / 2;
        return Math.hypot(middle[0] - game.x, middle[1] - game.z) < reach ? [[from, to] as const] : [];
      });
    }),
  );
  return (x, z) =>
    segments.some(([[ax, az], [bx, bz]]) => {
      const [dx, dz] = [bx - ax, bz - az];
      const share = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - ax - share * dx, z - az - share * dz) < PATH_M;
    });
}

const tileAt = (x: number, z: number): TileView | undefined => {
  const tile = parts.districts.districts.tileAt(x, z);
  return tile && 'group' in tile ? tile : undefined;
};

/** Measured trees that get the look of their area, by tile. They are taken out of the usual ones. */
const taken = new Map<string, Tree[][]>();

function takeTrees(tile: TileView, area: NatureArea): void {
  const inArea = tile.trees.filter(([x, z]) => isNear(area, tile.cx + x / 100, tile.cz + z / 100));
  if (!inArea.length) return;
  tile.trees = tile.trees.filter((tree) => !inArea.includes(tree));
  const kinds = area.trees.map((): Tree[] => []);
  inArea.forEach(([east, south, height, radius], i) => {
    const [x, z] = [tile.cx + east / 100, tile.cz + south / 100];
    const tree = { x, z, ground: 0, height: height / 100, radius: radius / 100 };
    kinds[i % kinds.length]?.push(tree);
  });
  taken.set(tile.key, kinds);
}

function plantTrees(tile: TileView, group: Object3D, area: NatureArea): void {
  const random = createRandomFor(tile.i * 31 + tile.j * 7 + 8800);
  taken.get(tile.key)?.forEach((trees, i) => {
    const kind = content.dreiweieren.treeKinds[area.trees[i] ?? ''];
    if (!kind || !trees.length) return;
    const standing = trees.map((tree) => ({ ...tree, ground: game.ground(tree.x, tree.z) }));
    group.add(...createTrees(standing, kind, parts.trees.leafMat, random));
  });
}

/** Patches of several greens on the lawns, also seen on a phone */
function paintPatches(tile: TileView, context: CanvasRenderingContext2D, area: NatureArea): void {
  if (!isNear(area, tile.cx, tile.cz, 150)) return;
  const random = createRandomFor(tile.i * 53 + tile.j * 11 + 900);
  context.save();
  context.beginPath();
  for (const ring of lawnsOf(tile)) {
    for (const [x, z] of ring) context.lineTo(x - tile.cx, z - tile.cz);
    context.closePath();
  }
  context.clip('evenodd');
  for (let i = 0; i < PATCHES; i++) {
    const x = area.at[0] + (random() * 2 - 1) * area.radius - tile.cx;
    const z = area.at[1] + (random() * 2 - 1) * area.radius - tile.cz;
    const size = 1.5 + random() * 6;
    const green = area.meadow.greens[i % area.meadow.greens.length] ?? '#5f8f38';
    const patch = context.createRadialGradient(x, z, 0, x, z, size);
    patch.addColorStop(0, `${green}aa`);
    patch.addColorStop(1, `${green}00`);
    context.fillStyle = patch;
    context.fillRect(x - size, z - size, 2 * size, 2 * size);
  }
  context.restore();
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

/** Bushes, reeds, ducks and blades of one area, created when the player comes near for the first time */
function createLife(area: NatureArea, isSmall: boolean) {
  const [ax, az] = area.at;
  const home = tileAt(ax, az);
  if (!home) return null;
  const random = createRandomFor(4711);
  const { S: scene } = parts.renderer;
  const onGround = ([x, z]: readonly [number, number]): Ground => ({ x, y: game.ground(x, z), z });
  scene.add(createBushes(area.bushes.at.map(onGround), area.bushes.color, random));
  const shores = area.reeds.flatMap(([x, z]) => {
    const tile = tileAt(x, z);
    const shore = tile && parts.water.waterShore(tile, x, z, 40);
    return shore ? [{ x: shore.x, y: shore.level, z: shore.z }] : [];
  });
  if (shores.length) scene.add(createReeds(shores, random));

  const flocks = createFlocks(area, isSmall, random);

  const grass = isSmall ? null : createGrass(area.meadow);
  if (grass) scene.add(grass.group);
  let grown: [number, number] = [Infinity, Infinity];
  const grow = (): void => {
    if (!grass || Math.hypot(game.x - grown[0], game.z - grown[1]) < REGROW_M) return;
    grown = [game.x, game.z];
    grass.group.visible = isNear(area, game.x, game.z, GRASS_RADIUS_M);
    if (!grass.group.visible) return;
    // The circle may reach into the neighbouring tiles
    const around = [-1, 0, 1].flatMap((i) =>
      [-1, 0, 1].map((j) => tileAt(game.x + i * GRASS_RADIUS_M, game.z + j * GRASS_RADIUS_M)),
    );
    const tiles = [...new Set(around.filter((tile) => tile !== undefined))];
    const lawns = tiles.flatMap(lawnsOf);
    const waters = tiles.flatMap((tile) => tile.water ?? []);
    const isOnPath = pathTest(tiles);
    const heightAt = (x: number, z: number): number | null =>
      isNear(area, x, z) &&
      lawns.some((ring) => isInRing(ring, x, z)) &&
      !isOnPath(x, z) &&
      !parts.terrain.footprint(x, z) &&
      !waters.some((water) => isInWater(water, x, z))
        ? game.ground(x, z)
        : null;
    grass.fill(game.x, game.z, heightAt, createRandomFor(Math.round(game.x) * 131 + Math.round(game.z)));
  };

  return (seconds: number): void => {
    grow();
    if (grass) grass.wind.value += seconds;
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
  const { tileHooks, paintHooks, landmark } = parts.districtBuild;
  const isSmall = parts.levels.LEVEL === 'niedrig' || !parts.menuHost.hasKeyboard();
  const living = areas.map((): ((seconds: number) => void) | null => null);

  for (const area of areas) {
    tileHooks.push((tile, phase) => {
      if (!phase && isNear(area, tile.cx, tile.cz, 150)) takeTrees(tile, area);
    });
    paintHooks.push((tile, context, phase) => {
      if (!phase) paintPatches(tile, context, area);
    });
    const [x, z] = area.at;
    const keys = [-1, 0, 1].flatMap((i) =>
      [-1, 0, 1].map((j) => parts.districts.tileKey(x + i * area.radius, z + j * area.radius)),
    );
    for (const key of new Set(keys))
      landmark(key, (tile, group) => {
        plantTrees(tile, group, area);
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
