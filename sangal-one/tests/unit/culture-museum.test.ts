import { readFileSync } from 'node:fs';
import { BoxGeometry, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/landmarks.json' with { type: 'json' };
import { landmarks } from '../../src/content/schemas/landmarks';
import type { Solid, TileContent, Trunk } from '../../src/domain/city/tile';
import { isOnStage } from '../../src/domain/city/water';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { drawCultureMuseum } from '../../src/world/places/landmarks/culture-museum/culture-museum';
import { terraceObstacles } from '../../src/world/places/landmarks/culture-museum/terrace-floor';
import { SHAFT } from '../../src/world/places/landmarks/culture-museum/museum-look';
import type { Site } from '../../src/world/places/landmarks/site';
import { ColoredFaces } from '../../src/world/places/place-kit/colored-faces';

const { cultureMuseum: museum } = landmarks.parse(content);
const TILE = { file: 't4_-1', cx: 555, cz: -515 };
const TRIANGLES_PER_SHAFT = 56;

function draw() {
  const file = readFileSync(`public/data/2027/tiles/${TILE.file}.tile`);
  const { houses, trees } = JSON.parse(file.toString('utf8', 4, 4 + file.readUInt32LE(0))) as TileContent;
  const tile = { ...TILE, houses, solids: [] as Solid[], trunks: [] as Trunk[] };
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
  it('has no tree on the terrace', () => {
    const onTerrace = trees.filter(([x, z]) => {
      const point = [tile.cx + x / 100, tile.cz + z / 100] as const;
      return terraceObstacles(museum).stages.some((stage) => isOnStage(stage, ...point));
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
