import { BoxGeometry, MeshStandardMaterial } from 'three';
import { expect, it } from 'vitest';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import type { StationLook } from '../../src/world/places/station/station-look';
import { StationSite, type StationTile } from '../../src/world/places/station/station-site';
import { drawRails, drawTrackBed, type RailPiece } from '../../src/world/places/station/track-bed';
import { TrackGrid } from '../../src/world/places/station/track-grid';

const grid = new TrackGrid({ origin: [0, 0], along: [1, 0] }, []);
const platformGround = new MeshStandardMaterial();
const look = { materials: { platformGround } } as unknown as StationLook;
const piece: RailPiece = { from: [10, 50], to: [40, 50], length: 30, start: 6 };
/** Ground that falls across the track and has a hollow in the middle of the piece */
const groundAt = (x: number, z: number): number => 0.2 * (z - 50) - (x > 20 && x < 30 ? 0.3 : 0);

function createSite(x0 = 0): { site: StationSite; batch: CityBatch } {
  const batch = new CityBatch(new BoxGeometry(), 'tracks');
  const tile = { x0, z0: 0, trunks: [] } as unknown as StationTile;
  return { batch, site: new StationSite({ tile, grid, batch }, createRandomFor(1), groundAt) };
}

it('the ballast lies just above the ground and below the top of the rails', () => {
  const { site, batch } = createSite();
  drawTrackBed(site, look, piece, 0);
  drawRails(site, piece);
  const [positions] = batch.trianglesOf(platformGround);
  expect(positions.length).toBeGreaterThan(0);
  for (let i = 0; i < positions.length; i += 3) {
    const [x = 0, y = 0, z = 0] = positions.slice(i, i + 3);
    expect(y - groundAt(x, z)).toBeCloseTo(0.05, 4);
  }
  for (const [from, to] of site.rods)
    for (const [x, y, z] of [from, to]) expect(y - groundAt(x, z)).toBeCloseTo(0.11, 4);
  const gauge = site.rods.map(([[, , z]]) => Math.abs(z - 50));
  for (const half of gauge) expect(half).toBeCloseTo(0.74, 5);
});

it('the sleepers go on without a jump from piece to piece', () => {
  const { site, batch } = createSite();
  drawTrackBed(site, look, piece, 0);
  const [positions, uvs] = batch.trianglesOf(platformGround);
  for (let i = 0; i < uvs.length / 2; i++)
    expect((uvs[i * 2] ?? 0) * 4).toBeCloseTo(6 + (positions[i * 3] ?? 0) - 10, 3);
});

it('only the tile below it draws a track', () => {
  const { site, batch } = createSite(200);
  drawTrackBed(site, look, piece, 0);
  expect(batch.trianglesOf(platformGround)[0]).toHaveLength(0);
});
