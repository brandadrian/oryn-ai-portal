import { readFileSync } from 'node:fs';
import { BoxGeometry, Group, MeshStandardMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/landmarks.json' with { type: 'json' };
import { landmarks } from '../../src/content/schemas/landmarks';
import type { TileContent } from '../../src/domain/city/tile';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { drawExhibitionHall } from '../../src/world/places/landmarks/exhibition-hall';
import { plantYoungTrees } from '../../src/world/places/landmarks/grounds';
import type { Site } from '../../src/world/places/landmarks/site';
import { ColoredFaces } from '../../src/world/places/place-kit/colored-faces';
import { tileKeyAt } from '../../src/world/places/place-kit/place-surface';

const { exhibitionHall: hall, youngTrees } = landmarks.parse(content);
const TRIANGLES_PER_BOX = 12;
const HALF_TILE_M = 100;

function readTile() {
  const key = tileKeyAt(hall.at.x, hall.at.z);
  const file = readFileSync(`public/data/2027/tiles/t${key.replace(',', '_')}.tile`);
  const { houses } = JSON.parse(file.toString('utf8', 4, 4 + file.readUInt32LE(0))) as TileContent;
  const [column = 0, row = 0] = key.split(',').map(Number);
  return { houses, cx: -345 + column * 200 + HALF_TILE_M, cz: -415 + row * 200 + HALF_TILE_M };
}

function draw() {
  const batch = new CityBatch(new BoxGeometry(), 'test');
  const faces = new ColoredFaces();
  const surface = new MeshStandardMaterial();
  const materials = new Proxy(
    {},
    { get: (_, name) => (name === 'names' ? { draw: () => undefined } : surface) },
  );
  drawExhibitionHall({ tile: readTile(), batch, faces, materials } as unknown as Site, hall);
  const group = new Group();
  const [mesh] = faces.addTo(group, false);
  const boxes = [...batch.parts.values()].flatMap(({ copies }) => copies.map(([pose]) => pose));
  return { boxes, triangles: (mesh?.geometry.getAttribute('position').count ?? 0) / 3 };
}

describe('St.Galler Kantonalbank Halle', () => {
  const { boxes, triangles } = draw();

  it('stands on piers all around', () => {
    const piers = boxes.filter((pose) => {
      const size = new Vector3().setFromMatrixScale(pose);
      return Math.abs(size.x - hall.pierM) < 0.01 && Math.abs(size.y - hall.baseM) < 0.01;
    });
    const aroundM = 2 * 154.6 + 95 + 83.4 + 11.6;
    expect(piers.length).toBeGreaterThan(aroundM / hall.bayM - 3);
    expect(piers.length).toBeLessThan(aroundM / hall.bayM + 10);
  });

  it('stays small enough for a phone', () => {
    expect(boxes.length * TRIANGLES_PER_BOX + triangles).toBeLessThan(6000);
  });
});

describe('young trees', () => {
  it('stand in exactly one tile each', () => {
    const keys = new Set(youngTrees.map(({ x, z }) => tileKeyAt(x, z)));
    const planted = [...keys].map((key) => {
      const [column = 0, row = 0] = key.split(',').map(Number);
      const middle = { cx: -345 + column * 200 + HALF_TILE_M, cz: -415 + row * 200 + HALF_TILE_M };
      const tile = { ...middle, trees: [], trunks: [] };
      plantYoungTrees(tile, youngTrees);
      return tile.trees.length;
    });
    expect(planted.reduce((sum, count) => sum + count, 0)).toBe(youngTrees.length);
  });
});
