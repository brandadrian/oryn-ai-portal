import { readFileSync } from 'node:fs';
import { BoxGeometry, Group, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/landmarks.json' with { type: 'json' };
import { landmarks } from '../../src/content/schemas/landmarks';
import { isOnStage } from '../../src/domain/city/water';
import type { Solid, TileContent } from '../../src/domain/city/tile';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { arenaObstacles, ArenaStand, drawArena } from '../../src/world/places/landmarks/arena';
import { lampsPerTile } from '../../src/world/places/landmarks/lamps';
import { drawRoofFields } from '../../src/world/places/landmarks/roof-fields';
import type { Site } from '../../src/world/places/landmarks/site';
import { ColoredFaces } from '../../src/world/places/place-kit/colored-faces';
import { tileKeyAt } from '../../src/world/places/place-kit/place-surface';

const { arena, roofs, lamps, houseLooks } = landmarks.parse(content);
const SAND = { x: 509.6, z: -768 };
const TRIANGLES_PER_BOX = 12;

function housesOfArena() {
  const file = readFileSync(
    `public/data/2027/tiles/t${tileKeyAt(arena.at.x, arena.at.z).replace(',', '_')}.tile`,
  );
  return (JSON.parse(file.toString('utf8', 4, 4 + file.readUInt32LE(0))) as TileContent).houses;
}

function draw(paint: (site: Site) => void) {
  const houses = housesOfArena();
  const solids = houses.flatMap(({ id, f }) =>
    f.map((): Solid => [0, 0, 0, 0, id === arena.house ? [1] : []]),
  );
  const before = solids.length;
  const tile: { houses: typeof houses; solids: Solid[] } = { houses, solids };
  const batch = new CityBatch(new BoxGeometry(), 'test');
  const faces = new ColoredFaces();
  const materials = {
    concrete: new MeshStandardMaterial(),
    slabs: new MeshStandardMaterial(),
    plaster: new MeshStandardMaterial(),
  };
  paint({ tile, batch, faces, materials } as unknown as Site);
  const meshes = faces.addTo(new Group(), false);
  const boxes = [...batch.parts.values()].reduce((sum, { copies }) => sum + copies.length, 0);
  const triangles = meshes.reduce(
    (sum, { geometry }) => sum + geometry.getAttribute('position').count / 3,
    0,
  );
  return {
    tile,
    meshes,
    triangles: triangles + boxes * TRIANGLES_PER_BOX,
    before,
  };
}

describe('Arena of the Olma', () => {
  const { tile, triangles, before } = draw((site) => {
    drawArena(site, arena);
  });
  const heightAt = (x: number, z: number) =>
    arenaObstacles(arena).stages.find((stage) => isOnStage(stage, x, z))?.height;

  it('is open: the closed block is neither drawn nor an obstacle', () => {
    expect(houseLooks.find(({ house }) => house === arena.house)?.hide).toBe(true);
    expect(tile.solids.some(([, , , , outline]) => outline.length === 1)).toBe(false);
    expect(before - tile.solids.length).toBeGreaterThan(0);
  });

  it('has rows that can be climbed from the sand to the rim in small steps', () => {
    expect(heightAt(SAND.x, SAND.z)).toBeUndefined();
    arena.inner.slice(1, -2).forEach(([x, z], i) => {
      const [nextX, nextZ] = arena.inner[i + 2] ?? [x, z];
      const [outX, outZ] = arena.outer[i + 1] ?? [x, z];
      const [nextOutX, nextOutZ] = arena.outer[i + 2] ?? [x, z];
      let height = arena.sandY;
      for (let share = 0.01; share < 0.99; share += 0.01) {
        const along = (from: number, to: number) => from + (to - from) * share;
        const here = heightAt(
          (along(x, outX) + along(nextX, nextOutX)) / 2,
          (along(z, outZ) + along(nextZ, nextOutZ)) / 2,
        );
        expect(here).toBeDefined();
        expect(Math.abs((here ?? 0) - height)).toBeLessThan(0.45);
        height = here ?? 0;
      }
      expect(height).toBeCloseTo(arena.rimY);
    });
  });

  it('has as many corners at the rim as at the sand and rising rows', () => {
    expect(arena.outer).toHaveLength(arena.inner.length);
    const stand = new ArenaStand(arena);
    expect(stand.heightOf(0)).toBeGreaterThan(arena.sandY);
    expect(stand.heightOf(stand.rows - 1)).toBeCloseTo(arena.rimY);
  });

  it('stays small enough for a phone', () => {
    expect(triangles).toBeLessThan(2000);
  });
});

describe('roofs and lamps of the Olma', () => {
  it('has fields that face the sky', () => {
    for (const roof of roofs)
      for (const { geometry } of draw((site) => {
        drawRoofFields(site, roof);
      }).meshes) {
        const normals = geometry.getAttribute('normal');
        for (let i = 0; i < normals.count; i++) expect(normals.getY(i)).toBeGreaterThan(0.9);
      }
  });

  it('draws each lamp on the tile where it stands', () => {
    const tiles = lampsPerTile(lamps);
    expect(tiles.flat()).toHaveLength(lamps.length);
    for (const near of tiles) expect(new Set(near.map(({ x, z }) => tileKeyAt(x, z))).size).toBe(1);
  });
});
