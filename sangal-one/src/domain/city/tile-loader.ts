import type { Point } from '../../shared/geometry';
import type { DistrictMap } from './district-map';
import { isLoaded, type CityTile, type TilePlace } from './tile';

/** Distances in metres */
export interface ViewRange {
  load: number;
  drop: number;
  /** Trees up to here are obstacles */
  solid: number;
}

export interface TileWork<Tile> {
  fetchTile: (place: TilePlace) => Promise<ArrayBuffer>;
  /** Reads the file and draws the tile */
  build: (place: TilePlace, file: ArrayBuffer) => void;
  /** Shows more or less of a tile, depending on the distance */
  detail: (tile: Tile, distance: number) => void;
  drop: (tile: Tile) => void;
  now: () => number;
  warn: (message: string) => void;
}

const MOST_AT_ONCE = 4;
const PAUSE_AFTER_ERROR_MS = 4000;

/** Loads the tiles around the player and forgets those that are far away. */
export class TileLoader<Tile extends CityTile> {
  readonly #districts: DistrictMap<Tile>;
  readonly #range: ViewRange;
  readonly #work: TileWork<Tile>;

  constructor(districts: DistrictMap<Tile>, range: ViewRange, work: TileWork<Tile>) {
    this.#districts = districts;
    this.#range = range;
    this.#work = work;
  }

  load(key: string): Promise<unknown> {
    const { tiles, known } = this.#districts;
    const former = tiles.get(key);
    if (former) return former.ready ?? Promise.resolve(former);
    if (!known.has(key)) return Promise.resolve(null);
    const place: TilePlace = this.#districts.placeOf(key);
    tiles.set(key, place);
    place.ready = this.#fetch(place);
    return place.ready;
  }

  loadAround(x: number, z: number, reach: number): Promise<unknown[]> {
    return Promise.all(this.#districts.keysAround(x, z, reach).map((key) => this.load(key)));
  }

  /** Starts a few more tiles around a place, the nearest first. */
  loadMore({ x, z }: Point): void {
    const { tiles, retryAt } = this.#districts;
    if (this.#work.now() < retryAt) return;
    let busy = [...tiles.values()].filter((tile) => !isLoaded(tile)).length;
    for (const key of this.#districts.keysAround(x, z, this.#range.load)) {
      if (busy >= MOST_AT_ONCE) break;
      if (tiles.has(key)) continue;
      void this.load(key);
      busy++;
    }
  }

  /** Updates all loaded tiles and returns the keys of those whose trees are obstacles, each followed by a space. */
  update({ x, z }: Point, destination: Point | null): string {
    const districts = this.#districts;
    let near = '';
    for (const tile of [...districts.tiles.values()]) {
      if (!isLoaded<Tile>(tile)) continue;
      const distance = districts.distanceTo(tile, x, z);
      if (distance > this.#range.drop && !this.#isAt(tile, destination)) {
        this.#work.drop(tile);
        districts.tiles.delete(tile.key);
        continue;
      }
      if (distance < this.#range.solid) near += `${tile.key} `;
      this.#work.detail(tile, distance);
    }
    return near;
  }

  /** Tiles where the player is about to land have to stay. */
  #isAt(tile: Tile, destination: Point | null): boolean {
    return (
      destination !== null &&
      this.#districts.distanceTo(tile, destination.x, destination.z) < this.#range.load
    );
  }

  async #fetch(place: TilePlace): Promise<TilePlace | null> {
    const { tiles } = this.#districts;
    try {
      const file = await this.#work.fetchTile(place);
      if (tiles.get(place.key) !== place) return null;
      this.#work.build(place, file);
      this.#districts.hasChanged = true;
      return place;
    } catch (error) {
      tiles.delete(place.key);
      this.#districts.retryAt = this.#work.now() + PAUSE_AFTER_ERROR_MS;
      this.#work.warn(`Tile ${place.key}: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }
}
