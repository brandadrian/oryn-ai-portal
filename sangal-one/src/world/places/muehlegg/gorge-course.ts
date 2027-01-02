import type { Position } from '../../../shared/geometry';
import type { DistrictTile } from '../place-kit/district-tile';
import type { Line } from './stream-ground';

/** Point of the stream with the direction across, the height of the water and of the banks */
export interface Sample {
  x: number;
  z: number;
  nx: number;
  nz: number;
  y: number;
  top: number;
}

export type Height = (x: number, z: number) => number;

const HALF_TILE_M = 100;

export const isInTile = (tile: DistrictTile, x: number, z: number): boolean =>
  Math.abs(x - tile.cx) <= HALF_TILE_M && Math.abs(z - tile.cz) <= HALF_TILE_M;

/** About one point per metre of the stream inside the tile */
function samplesInTile(tile: DistrictTile, line: Line): Sample[] {
  const samples: Sample[] = [];
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1] ?? [0, 0];
    const [bx, bz] = line[i] ?? [0, 0];
    const length = Math.hypot(bx - ax, bz - az);
    const count = Math.max(1, Math.round(length));
    for (let step = 0; step < count; step++) {
      const x = ax + ((bx - ax) * step) / count;
      const z = az + ((bz - az) * step) / count;
      if (isInTile(tile, x, z))
        samples.push({ x, z, nx: -(bz - az) / length, nz: (bx - ax) / length, y: 0, top: 0 });
    }
  }
  return samples;
}

function smoothDirections(samples: Sample[]): void {
  samples.forEach((sample, i) => {
    const before = samples[Math.max(0, i - 1)] ?? sample;
    const after = samples[Math.min(samples.length - 1, i + 1)] ?? sample;
    const dx = after.x - before.x;
    const dz = after.z - before.z;
    const length = Math.hypot(dx, dz) || 1;
    sample.nx = -dz / length;
    sample.nz = dx / length;
  });
}

/** The water only ever runs down */
function setHeights(samples: Sample[], height: Height): void {
  let low = 1e9;
  for (const sample of samples) {
    const across = (off: number): number => height(sample.x + sample.nx * off, sample.z + sample.nz * off);
    low = Math.min(low, Math.min(...[-1.2, -0.6, 0, 0.6, 1.2].map(across)) + 0.22);
    sample.y = low;
    sample.top = Math.max(...[-0.9, 0, 0.9].map(across)) + 0.1;
  }
}

export function courseInTile(tile: DistrictTile, line: Line, height: Height): Sample[] {
  const samples = samplesInTile(tile, line);
  if (samples.length < 3) return [];
  smoothDirections(samples);
  setHeights(samples, height);
  return samples;
}

/** Point beside a sample */
export const beside = (sample: Pick<Sample, 'x' | 'z' | 'nx' | 'nz'>, off: number, y: number): Position => [
  sample.x + sample.nx * off,
  y,
  sample.z + sample.nz * off,
];
