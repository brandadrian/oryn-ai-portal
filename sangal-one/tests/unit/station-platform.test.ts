import { readFileSync } from 'node:fs';
import { BoxGeometry, MeshStandardMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/station.json' with { type: 'json' };
import { station } from '../../src/content/schemas/station';
import { DistrictMap, type DistrictIndex } from '../../src/domain/city/district-map';
import { heightInTile, readTileFile, type CityTile } from '../../src/domain/city/tile';
import { createStrip, LevelMap } from '../../src/domain/levels/level-map';
import { slabHeight, slabStrips } from '../../src/domain/levels/platform-slab';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { slabsOf } from '../../src/world/places/station/platform-slab-view';
import { drawPlatformThings } from '../../src/world/places/station/platform-things';
import type { StationLook } from '../../src/world/places/station/station-look';
import { StationSite, type StationTile } from '../../src/world/places/station/station-site';
import { TrackGrid } from '../../src/world/places/station/track-grid';
import { waitingGroups } from '../../src/world/places/station/waiting-groups';

const place = station.parse(content);
const grid = new TrackGrid(place.axes, place.openings);
const slabs = place.platforms.flatMap(slabsOf);
const [main] = slabs;
if (!main) throw new Error('Platform 1 is not raised');
const TILES = 'public/data/2027/tiles/';

/** Height of the real ground of the city */
function createGround(): (along: number, across: number) => number {
  const index = JSON.parse(readFileSync(`${TILES}index.json`, 'utf8')) as DistrictIndex;
  const map = new DistrictMap(index, new Int16Array(1e6));
  const tiles = new Map<string, CityTile>();
  const load = (key: string): CityTile => {
    const file = readFileSync(`${TILES}t${key.replace(',', '_')}.tile`);
    const bytes = new Uint8Array(file).buffer;
    const tile = readTileFile(map.placeOf(key), bytes, map, () => 0);
    tiles.set(key, tile);
    return tile;
  };
  return (along, across) => {
    const [x, z] = grid.spot(along, across);
    const key = map.keyAt(x, z);
    return heightInTile(tiles.get(key) ?? load(key), map, x, z);
  };
}

describe('the raised platform', () => {
  const groundAt = createGround();
  const levels = new LevelMap();
  for (const { from, to, ...strip } of slabs.flatMap(slabStrips)) {
    const point = ([along, across]: readonly [number, number]) => {
      const [x, z] = grid.spot(along, across);
      return { x, z };
    };
    levels.addStrip(createStrip({ ...strip, from: point(from), to: point(to) }));
  }

  it('lies above the ground everywhere and at least 30 cm above the track', () => {
    for (const slab of slabs) {
      const [first, last] = [slab.profile[0]?.[0] ?? 0, slab.profile.at(-1)?.[0] ?? 0];
      for (let along = first + 0.5; along < last; along += 1)
        for (let across = slab.foot; across < slab.edge; across += 0.4) {
          const above = (slabHeight(slab, along, across) ?? -9) - groundAt(along, across);
          expect(above).toBeGreaterThan(-0.005);
          if (across > slab.edge - 0.3) expect(above).toBeGreaterThan(0.3);
        }
    }
  });

  it('is walked on exactly where it is drawn, from the building to the edge', () => {
    for (const along of [-183, -101.3, -52, -8.4, 24]) {
      let feet = groundAt(along, 23);
      for (let across = 23; across < main.edge - 0.05; across += 0.3) {
        const [x, z] = grid.spot(along, across);
        const ground = groundAt(along, across);
        const { height } = levels.findSurface({ x, z }, feet, ground);
        const drawn = slabHeight(main, along, across) ?? ground;
        expect(Math.abs((height ?? -9) - drawn)).toBeLessThan(0.05);
        expect(Math.abs((height ?? -9) - feet)).toBeLessThan(0.2);
        feet = height ?? feet;
      }
    }
  });

  it('leaves the stairs to the underpass open', () => {
    for (const [from, to] of [
      [-136, -129],
      [-20, 3],
    ] as const)
      for (let along = from; along < to; along += 0.5)
        for (const across of [22.6, 25.1]) expect(slabHeight(main, along, across)).toBeNull();
  });
});

describe('the people who wait', () => {
  const [group] = waitingGroups(place, grid);
  if (!group) throw new Error('Nobody waits');

  it.each([group.pc, group.phone])('are as many as planned and keep apart: %i', (count) => {
    const people = group.people(count);
    expect(people).toHaveLength(count);
    people.forEach((person, i) => {
      for (const other of people.slice(i + 1))
        expect(Math.hypot(person.x - other.x, person.z - other.z)).toBeGreaterThan(0.6);
    });
  });

  it('stay behind the white lines and look out from the building when they sit', () => {
    for (const { x, z, sits, angle } of group.people(group.pc)) {
      const [along, across] = grid.trackSpot(x, z);
      // The white ribs begin 1 m from the edge
      expect(across).toBeLessThan(main.edge - 1);
      expect(slabHeight(main, along, across)).not.toBeNull();
      const [aheadAlong, aheadAcross] = grid.trackSpot(x + Math.sin(angle), z + Math.cos(angle));
      if (!sits) continue;
      expect(aheadAcross - across).toBeCloseTo(1, 2);
      expect(aheadAlong).toBeCloseTo(along, 1);
    }
  });
});

it('the signs on the things of the platform are not mirrored', () => {
  const platformSigns = new MeshStandardMaterial();
  const batch = new CityBatch(new BoxGeometry(), 'things');
  const tile = { x0: -600, z0: 0, trunks: [] } as unknown as StationTile;
  const site = new StationSite({ tile, grid, batch }, createRandomFor(1), () => 0);
  drawPlatformThings(site, { materials: { platformSigns }, place } as unknown as StationLook);
  // Boxes lie behind the faces: the nearest one tells where the back is
  const boxes: Vector3[] = [];
  const drawBox = site.part.bind(site);
  site.part = (kind, at, size, turn, color) => {
    boxes.push(new Vector3(...at));
    drawBox(kind, at, size, turn, color);
  };
  for (const draw of site.details) draw();
  const [positions, uvs] = batch.trianglesOf(platformSigns);
  const faces = Array.from({ length: positions.length / 18 }, (_, face) => face);
  expect(faces.length).toBeGreaterThan(10);
  for (const face of faces) {
    const corner = (i: number): Vector3 => new Vector3().fromArray(positions, face * 18 + i * 3);
    const [left, right, top] = [corner(0), corner(1), corner(2)] as const;
    const [pictureLeft = 1, , pictureRight = 0] = uvs.slice(face * 12);
    expect(pictureRight).toBeGreaterThan(pictureLeft);
    expect(top.y).toBeGreaterThan(right.y);
    const middle = left.clone().add(top).multiplyScalar(0.5);
    const back = boxes.reduce((best, at) => (at.distanceTo(middle) < best.distanceTo(middle) ? at : best));
    // Somebody in front of it sees the picture run to the right
    const front = right.sub(left).cross(new Vector3(0, 1, 0));
    expect(front.dot(middle.sub(back))).toBeGreaterThan(0);
  }
});
