import { describe, expect, it, vi } from 'vitest';
import { DistrictMap, type DistrictIndex } from '../../src/domain/city/district-map';
import { partsOnGround } from '../../src/domain/city/ground-lines';
import { nameOfPlace } from '../../src/domain/city/street-name';
import { readTileFile, type CityTile, type TileContent } from '../../src/domain/city/tile';
import { TileLoader, type TileWork } from '../../src/domain/city/tile-loader';

/** Four tiles of 200 m with three heights per side, far away from the old town */
const INDEX: DistrictIndex = {
  tile: 200,
  step: 100,
  n: 3,
  origin: [1000, 1000],
  area: [700, 1700, 700, 1700],
  far: [100, 1, 1],
  places: [['Nord', 'suburb', 1100, 900]],
  tiles: [
    [0, 0, 5],
    [1, 0, 2],
    [0, 1, 0],
  ],
};

const CONTENT: TileContent = {
  houses: [
    { id: '1', s: 'town', r: 0, w: 0, p: [], f: [[-1000, -1000, 1000, -1000, 1000, 1000, -1000, 1000]] },
  ],
  over: [],
  roads: [
    ['Hauptstrasse', 'primary', 0, 0, [-10000, 3000, 10000, 3000]],
    ['', 'service', 0, 0, [-10000, 0, 10000, 0]],
  ],
  rails: [],
  streams: [],
  areas: [],
  trees: [[5000, 5000, 1000, 300]],
};

/** A tile file: length of the text, the text, the heights in centimetres and the triangles. */
function createTileFile(heights: readonly number[], content = CONTENT): ArrayBuffer {
  let text = JSON.stringify(content);
  // The numbers after the text have to begin at an even place
  if (text.length % 2) text += ' ';
  const numbers = Int16Array.from(heights);
  const file = new Uint8Array(4 + text.length + numbers.byteLength);
  new DataView(file.buffer).setUint32(0, text.length, true);
  file.set(new TextEncoder().encode(text), 4);
  file.set(new Uint8Array(numbers.buffer), 4 + text.length);
  return file.buffer;
}

const HEIGHTS = [0, 100, 200, 0, 100, 200, 0, 100, 200];
const createMap = () => new DistrictMap(INDEX, new Int16Array(1));
function addTile(districts: DistrictMap, key = '0,0'): CityTile {
  const tile = readTileFile(districts.placeOf(key), createTileFile(HEIGHTS), districts, () => 0);
  districts.tiles.set(key, tile);
  return tile;
}

describe('districts', () => {
  it('reads heights, obstacles and trees from a tile file', () => {
    const districts = createMap();
    const tile = addTile(districts);
    expect(districts.heightAt(1050, 1100)).toBeCloseTo(0.5);
    expect(districts.isSolid(1105, 1095)).toBe(true);
    expect(districts.isSolid(1120, 1100)).toBe(false);
    expect(tile.trunks[0]?.slice(0, 2)).toEqual([1150, 1150]);
  });

  it('blocks everything that is not loaded', () => {
    const districts = createMap();
    expect(districts.isSolid(1100, 1100)).toBe(true);
    expect(districts.heightAt(1100, 1100)).toBeNull();
    expect(districts.isOutside(1100, 1100)).toBe(true);
    addTile(districts);
    expect(districts.isOutside(1100, 1100)).toBe(false);
  });

  it('finds the tiles around a place, the nearest first', () => {
    expect(createMap().keysAround(1190, 1100, 95)).toEqual(['0,0', '1,0']);
    expect(createMap().keysAround(1100, 1190, 15)).toEqual(['0,0', '0,1']);
  });

  it('names the street, and far from all streets the quarter', () => {
    const districts = createMap();
    addTile(districts);
    expect(nameOfPlace(districts, 1100, 1128)).toBe('Hauptstrasse');
    expect(nameOfPlace(districts, 1100, 1010)).toBe('Nord');
    expect(nameOfPlace(districts, 1300, 1300)).toBe('');
  });

  it('paints only the parts of a bridge that lie on the ground', () => {
    const place = createMap().placeOf('0,0');
    const parts = partsOnGround([-1000, 0, 1000, 0], place, (x) => (Math.abs(x - 1100) < 3 ? 5 : 0));
    expect(parts).toHaveLength(2);
    expect(parts[0]?.slice(0, 2)).toEqual([-1000, 0]);
    expect(parts[1]?.slice(-2)).toEqual([1000, 0]);
  });
});

describe('tile loader', () => {
  function createLoader(changes: Partial<TileWork<CityTile>> = {}) {
    const districts = createMap();
    const work: TileWork<CityTile> = {
      fetchTile: () => Promise.resolve(createTileFile(HEIGHTS)),
      build: (place, file) => void readTileFile(place, file, districts, () => 0),
      detail: vi.fn(),
      drop: vi.fn(),
      now: () => 1000,
      warn: vi.fn(),
      ...changes,
    };
    return { districts, work, loader: new TileLoader(districts, { load: 150, drop: 300, solid: 60 }, work) };
  }

  it('loads what is near and drops what is far away', async () => {
    const { districts, work, loader } = createLoader();
    await loader.loadAround(1100, 1100, 90);
    expect([...districts.tiles.keys()]).toEqual(['0,0']);
    expect(loader.update({ x: 1100, z: 1100 }, null)).toBe('0,0 ');
    expect(work.detail).toHaveBeenCalledOnce();
    expect(loader.update({ x: 1900, z: 1100 }, null)).toBe('');
    expect(work.drop).toHaveBeenCalledOnce();
    expect(districts.tiles.size).toBe(0);
  });

  it('keeps the tiles where the player is about to land', async () => {
    const { districts, loader } = createLoader();
    await loader.loadAround(1100, 1100, 90);
    loader.update({ x: 1900, z: 1100 }, { x: 1100, z: 1100 });
    expect(districts.tiles.size).toBe(1);
  });

  it('waits after an error before it tries again', async () => {
    const fetchTile = vi.fn(() => Promise.reject(new Error('404')));
    const { districts, work, loader } = createLoader({ fetchTile });
    await loader.load('0,0');
    expect(districts.tiles.size).toBe(0);
    expect(work.warn).toHaveBeenCalledWith('Tile 0,0: 404');
    loader.loadMore({ x: 1100, z: 1100 });
    expect(fetchTile).toHaveBeenCalledOnce();
  });
});
