import { isInOutline } from '../../shared/geometry';
import { isInOldTown } from './old-town-area';
import { distanceToTile, heightInTile, isLoaded, type CityTile, type TileGrid, type TilePlace } from './tile';

/** Content of tiles/index.json */
export interface DistrictIndex {
  /** Size of a tile in metres, distance and number of its heights */
  tile: number;
  step: number;
  n: number;
  /** North-west corner of tile 0,0 */
  origin: readonly [x: number, z: number];
  /** West, east, north and south edge of everything that was measured */
  area: readonly [number, number, number, number];
  /** Step, columns and rows of the coarse ground for the horizon */
  far: readonly [step: number, columns: number, rows: number];
  places: readonly (readonly [name: string, kind: string, x: number, z: number])[];
  /** Column, row and number of houses */
  tiles: readonly (readonly [i: number, j: number, houses: number])[];
}

/** Nobody comes closer to the edge of the measured area. */
const EDGE_M = 150;

/** Which tiles exist, which are loaded, and what is true at a place in them. */
export class DistrictMap<Tile extends CityTile = CityTile> implements TileGrid {
  readonly origin: DistrictIndex['origin'];
  /** Size of a tile in metres */
  readonly tile: number;
  readonly step: number;
  readonly pointsPerSide: number;
  readonly area: DistrictIndex['area'];
  readonly places: DistrictIndex['places'];
  readonly farGrid: DistrictIndex['far'];
  /** Coarse heights for the horizon in decimetres */
  readonly far: Int16Array;
  readonly tiles = new Map<string, TilePlace | Tile>();
  /** Keys of all tiles that can be loaded, with the number of their houses */
  readonly known: ReadonlyMap<string, number>;
  /** Keys of the tiles whose trees are obstacles now, null before they are collected for the first time */
  near: string | null = null;
  hasChanged = false;
  /** After an error nothing is loaded until this time */
  retryAt = 0;

  constructor(index: DistrictIndex, far: Int16Array) {
    this.origin = index.origin;
    this.tile = index.tile;
    this.step = index.step;
    this.pointsPerSide = index.n;
    this.area = index.area;
    this.places = index.places;
    this.farGrid = index.far;
    this.far = far;
    this.known = new Map(index.tiles.map(([i, j, houses]) => [`${i},${j}`, houses]));
  }

  keyAt(x: number, z: number): string {
    const [column, row] = this.#cellAt(x, z);
    return `${column},${row}`;
  }

  tileAt(x: number, z: number): Tile | undefined {
    const tile = this.tiles.get(this.keyAt(x, z));
    return isLoaded<Tile>(tile) ? tile : undefined;
  }

  placeOf(key: string): TilePlace {
    const [i = 0, j = 0] = key.split(',').map(Number);
    const [x0, z0] = [this.origin[0] + i * this.tile, this.origin[1] + j * this.tile];
    return { key, i, j, x0, z0, cx: x0 + this.tile / 2, cz: z0 + this.tile / 2 };
  }

  distanceTo(tile: Pick<TilePlace, 'cx' | 'cz'>, x: number, z: number): number {
    return distanceToTile(tile, this.tile, x, z);
  }

  /** Keys of all tiles within a distance, the nearest first. */
  keysAround(x: number, z: number, reach: number): string[] {
    const [west, north] = this.#cellAt(x - reach, z - reach);
    const [east, south] = this.#cellAt(x + reach, z + reach);
    const found: [distance: number, key: string][] = [];
    for (let i = west; i <= east; i++)
      for (let j = north; j <= south; j++) {
        const middle = {
          cx: this.origin[0] + (i + 0.5) * this.tile,
          cz: this.origin[1] + (j + 0.5) * this.tile,
        };
        const distance = this.distanceTo(middle, x, z);
        const key = `${i},${j}`;
        if (distance <= reach && this.known.has(key)) found.push([distance, key]);
      }
    return found.sort(([first], [second]) => first - second).map(([, key]) => key);
  }

  /** Height of the ground, null in the old town and where nothing is loaded. */
  heightAt(x: number, z: number): number | null {
    if (isInOldTown(x, z)) return null;
    const tile = this.tileAt(x, z);
    return tile ? heightInTile(tile, this, x, z) : null;
  }

  /** Houses and water. Where nothing is loaded, nobody can go. */
  isSolid(x: number, z: number): boolean {
    const tile = this.tileAt(x, z);
    if (!tile) return true;
    return tile.solids.some(
      ([minX, maxX, minZ, maxZ, outline]) =>
        x > minX && x < maxX && z > minZ && z < maxZ && isInOutline(outline, x, z),
    );
  }

  isOutside(x: number, z: number): boolean {
    const [west, east, north, south] = this.area;
    const isAtEdge = x < west + EDGE_M || x > east - EDGE_M || z < north + EDGE_M || z > south - EDGE_M;
    return isAtEdge || (!isInOldTown(x, z) && !this.tileAt(x, z));
  }

  #cellAt(x: number, z: number): [column: number, row: number] {
    return [Math.floor((x - this.origin[0]) / this.tile), Math.floor((z - this.origin[1]) / this.tile)];
  }
}
