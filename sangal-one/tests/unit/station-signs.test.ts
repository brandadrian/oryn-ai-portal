import { BoxGeometry, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/station.json' with { type: 'json' };
import { station } from '../../src/content/schemas/station';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { drawHangingSigns } from '../../src/world/places/station/platform-furniture';
import type { StationLook } from '../../src/world/places/station/station-look';
import { StationSite, type StationTile } from '../../src/world/places/station/station-site';
import { TrackGrid } from '../../src/world/places/station/track-grid';
import { drawTrackSigns } from '../../src/world/places/station/track-signs';

const place = station.parse(content);
const grid = new TrackGrid(place.axes, place.openings);
const TILE_M = 200;
const SIGNS = ['trackNumbers', 'departures', 'stationName', 'clockWhite'] as const;
type Sign = (typeof SIGNS)[number];

interface Face {
  middle: number[];
  /** Direction in which the picture runs from left to right */
  reading: [number, number];
  /** Part of the picture on the left, for the track numbers */
  left: number;
}

function draw(): Record<Sign, Face[]> {
  const materials = Object.fromEntries(SIGNS.map((name) => [name, new MeshStandardMaterial()]));
  const batch = new CityBatch(new BoxGeometry(), 'signs');
  const tile = { x0: -TILE_M * 3, z0: 0 } as StationTile;
  const site = new StationSite({ tile, grid, batch }, createRandomFor(1), () => 0);
  const look = { materials, place } as unknown as StationLook;
  drawTrackSigns(site, look);
  drawHangingSigns(site, look);
  const facesOf = (name: Sign): Face[] => {
    const material = materials[name];
    if (!material) throw new Error(`No material for ${name}`);
    const [positions = [], uvs = []] = batch.faces.get(material) ?? [];
    return Array.from({ length: positions.length / 18 }, (_, face) => {
      // The first two corners of a face are the lower ones, left and right on the picture
      const at = face * 18;
      const corner = (i: number): number[] => positions.slice(at + i * 3, at + i * 3 + 3);
      const [left, right, top] = [corner(0), corner(1), corner(2)] as const;
      const sign = (uvs[face * 12 + 2] ?? 0) > (uvs[face * 12] ?? 0) ? 1 : -1;
      return {
        middle: left.map((value, i) => (value + (top[i] ?? 0)) / 2),
        reading: [((right[0] ?? 0) - (left[0] ?? 0)) * sign, ((right[2] ?? 0) - (left[2] ?? 0)) * sign],
        left: uvs[face * 12] ?? 0,
      };
    });
  };
  return Object.fromEntries(SIGNS.map((name) => [name, facesOf(name)])) as Record<Sign, Face[]>;
}

/** The face on the back of the same board */
const backOf = (face: Face, faces: readonly Face[]): Face | undefined =>
  faces.find(
    (other) =>
      other !== face && Math.hypot(...other.middle.map((value, i) => value - (face.middle[i] ?? 0))) < 0.3,
  );

describe('the signs on the platforms', () => {
  const drawn = draw();

  it.each(SIGNS)('can be read from both sides: %s', (name) => {
    const faces = drawn[name];
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) {
      const back = backOf(face, faces);
      if (!back) throw new Error('A board has no back');
      const [outX, outZ] = [
        (face.middle[0] ?? 0) - (back.middle[0] ?? 0),
        (face.middle[2] ?? 0) - (back.middle[2] ?? 0),
      ];
      // Somebody who stands before the board sees the text run to the right: up × out
      expect(face.reading[0] * outZ - face.reading[1] * outX).toBeGreaterThan(0);
    }
  });

  it('show the number of a track on the side of this track', () => {
    for (const { middle, left } of drawn.trackNumbers) {
      const [, across] = grid.trackSpot(middle[0] ?? 0, middle[2] ?? 0);
      const track = Math.round(left * 8) + 1;
      // Platforms 2/3, 4/5 and 6/7 have their middle here, the lower number is nearer to the building
      const platform = [42.6, 57.6, 72.4].find((row) => Math.abs(row - across) < 0.6);
      if (platform) expect(track % 2 === 0).toBe(across < platform);
    }
  });
});
