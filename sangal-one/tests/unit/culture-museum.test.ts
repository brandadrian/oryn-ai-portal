import { readFileSync } from 'node:fs';
import { BoxGeometry, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/landmarks.json' with { type: 'json' };
import { landmarks } from '../../src/content/schemas/landmarks';
import type { Solid, TileContent, Trunk } from '../../src/domain/city/tile';
import { isOnStage, type Stage } from '../../src/domain/city/water';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { drawCultureMuseum } from '../../src/world/places/landmarks/culture-museum/culture-museum';
import { SHAFT } from '../../src/world/places/landmarks/culture-museum/museum-look';
import type { Site } from '../../src/world/places/landmarks/site';
import { ColoredFaces } from '../../src/world/places/place-kit/colored-faces';
import { PlaceWall } from '../../src/world/places/place-kit/place-wall';

const { cultureMuseum: museum } = landmarks.parse(content);
const TILE = { file: 't4_-1', cx: 555, cz: -515 };
const TRIANGLES_PER_SHAFT = 56;
const STEP_UP_M = 0.25;
const front = new PlaceWall({ from: { x: 435.1, z: -465.6 }, to: { x: 459.7, z: -435.1 }, base: 0, eave: 1 });

function draw() {
  const file = readFileSync(`public/data/2027/tiles/${TILE.file}.tile`);
  const { houses, trees } = JSON.parse(file.toString('utf8', 4, 4 + file.readUInt32LE(0))) as TileContent;
  const tile = { ...TILE, houses, solids: [] as Solid[], trunks: [] as Trunk[], decks: [] as Stage[] };
  const batch = new CityBatch(new BoxGeometry(), 'test');
  const surface = new MeshStandardMaterial();
  const materials = new Proxy(
    {},
    { get: (_, name) => (name === 'names' ? { draw: () => undefined } : surface) },
  );
  const tools = { kit: { parts: {}, materials: { plain: surface } } };
  const site = { tile, batch, faces: new ColoredFaces(), materials, tools };
  drawCultureMuseum(site as unknown as Site, museum);
  const parts = [...batch.parts.values()].map(({ kind, copies }) => ({ kind, count: copies.length }));
  return { tile, trees, parts };
}

describe('Kulturmuseum', () => {
  const { tile, trees, parts } = draw();
  const heightAt = (along: number, out: number): number | undefined => {
    const [x, , z] = front.at(along, 0, out);
    return tile.decks.find((stage) => isOnStage(stage, x, z))?.height;
  };

  it('can be walked up from the park to the columns in small steps', () => {
    const { terrace, heights } = museum;
    let last = heights.terrace - (heights.floor - heights.terrace);
    for (let out = terrace.depthM - 0.05; out > 1.55; out -= 0.05) {
      const height = heightAt(1, out);
      expect(height, `${out.toFixed(2)} m before the front`).toBeDefined();
      expect((height ?? 0) - last).toBeLessThan(STEP_UP_M);
      expect(height).toBeGreaterThanOrEqual(last);
      last = height ?? 0;
    }
    expect(last).toBeCloseTo(heights.floor);
  });

  it('has a terrace on both sides and solid plinths', () => {
    expect(heightAt(-15, 5)).toBe(museum.heights.terrace);
    expect(heightAt(15, 5)).toBe(museum.heights.terrace);
    expect(heightAt(8, 3)).toBeUndefined();
  });

  it('has no tree on the terrace', () => {
    const onTerrace = trees.filter(([x, z]) => {
      const point = [tile.cx + x / 100, tile.cz + z / 100] as const;
      return tile.decks.some((stage) => isOnStage(stage, ...point));
    });
    expect(onTerrace).toEqual([]);
  });

  it('stays small enough for a phone', () => {
    const triangles = parts.reduce(
      (sum, { kind, count }) => sum + count * (kind === SHAFT ? TRIANGLES_PER_SHAFT : 12),
      0,
    );
    expect(triangles).toBeLessThan(25_000);
  });
});
