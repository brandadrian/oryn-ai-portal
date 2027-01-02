// Rules for the small things on the streets: which tile they belong to and where a bench looks
import type { StreetThing } from '../../content/schemas/street-things';

/** A piece of road from one point to the next, in metres */
export type Segment = readonly [x: number, z: number, toX: number, toZ: number];

/** Things by the key of their tile, so that a tile finds its own without looking at the whole city */
export function thingsByTile(
  things: readonly StreetThing[],
  keyAt: (x: number, z: number) => string,
): Map<string, StreetThing[]> {
  const tiles = new Map<string, StreetThing[]>();
  for (const thing of things) {
    const key = keyAt(...thing.at);
    const tile = tiles.get(key);
    if (tile) tile.push(thing);
    else tiles.set(key, [thing]);
  }
  return tiles;
}

/** Turn towards the nearest road: 0 is south, a quarter turn east. South if there is no road */
export function turnToRoad([x, z]: readonly [number, number], roads: Iterable<Segment>): number {
  let nearest = Infinity;
  let turn = 0;
  for (const [fromX, fromZ, toX, toZ] of roads) {
    const [dx, dz] = [toX - fromX, toZ - fromZ];
    const share = Math.max(0, Math.min(1, ((x - fromX) * dx + (z - fromZ) * dz) / (dx * dx + dz * dz || 1)));
    const [gapX, gapZ] = [fromX + dx * share - x, fromZ + dz * share - z];
    const gap = Math.hypot(gapX, gapZ);
    if (gap < nearest) {
      nearest = gap;
      turn = Math.atan2(gapX, gapZ);
    }
  }
  return turn;
}

/** Gives every bench without a direction one, facing the nearest road */
export const faceRoads = (things: readonly StreetThing[], roads: readonly Segment[]): StreetThing[] =>
  things.map((thing) =>
    thing.kind === 'bench' && thing.turn === undefined
      ? { ...thing, turn: turnToRoad(thing.at, roads) }
      : thing,
  );
