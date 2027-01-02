import type { Point } from '../../shared/geometry';

/** The game opens when everything up to here is built */
export const NEAR_M = 150;

export interface TileWorld {
  /** Tiles that exist within this distance of the place */
  keysAround: (place: Point, reach: number) => readonly string[];
  /** Is the tile loaded and built? */
  isBuilt: (key: string) => boolean;
  /** Resolves when the tile is built, or when loading it has failed */
  load: (key: string) => Promise<unknown>;
}

export const areBuilt = (world: TileWorld, keys: readonly string[]): boolean =>
  keys.every((key) => world.isBuilt(key));

/** Loads the tiles that are missing and tells after each one how many are built. False if one of them failed. */
export async function buildTiles(
  world: TileWorld,
  keys: readonly string[],
  onProgress: (built: number) => void,
): Promise<boolean> {
  const report = () => {
    onProgress(keys.filter((key) => world.isBuilt(key)).length);
  };
  report();
  await Promise.all(keys.map((key) => world.load(key).then(report)));
  return areBuilt(world, keys);
}
