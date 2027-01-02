import type { Districts } from '../place-kit/district-tile';
import { createRandomFor } from '../../../shared/random';

export type Line = readonly (readonly [x: number, z: number])[];
export const TILES = ['1,3', '2,3', '2,4'];

/** Distance from a point to the course of the stream */
function distanceTo(line: Line, x: number, z: number): number {
  let best = 1e9;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1] ?? [0, 0];
    const [bx, bz] = line[i] ?? [0, 0];
    const share = Math.max(
      0,
      Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)),
    );
    best = Math.min(best, Math.hypot(ax + (bx - ax) * share - x, az + (bz - az) * share - z));
  }
  return best;
}

/** Painted ground: rock, gravel and leaves instead of a blue line and meadow */
export function paintStreamGround(districts: Districts, line: Line): void {
  districts.onGround((tile, context, phase) => {
    if (phase || !TILES.includes(tile.key)) return;
    tile.streams = tile.streams.filter(([, points]) => {
      for (let i = 0; i < points.length; i += 2)
        if (distanceTo(line, tile.cx + (points[i] ?? 0) / 100, tile.cz + (points[i + 1] ?? 0) / 100) > 7)
          return true;
      return false;
    });
    const random = createRandomFor(tile.i * 5 + tile.j * 23);
    context.save();
    for (let i = 0; i < 2600; i++) {
      const x = random() * 200 - 100;
      const z = random() * 200 - 100;
      const distance = distanceTo(line, tile.cx + x, tile.cz + z);
      if (distance > 17 || tile.cz + z < 274) continue;
      const size = 1 + random() * 3.4;
      const tones =
        distance < 5
          ? ['#77705f', '#655f50', '#898170', '#5c6144']
          : ['#7c6a4a', '#5f6b3c', '#6d5f45', '#77794a'];
      context.fillStyle = (tones[Math.floor(random() * 4)] ?? '') + (distance < 11 ? '99' : '55');
      context.beginPath();
      context.ellipse(x, z, size, size * 0.6, random() * 3, 0, 7);
      context.fill();
    }
    context.strokeStyle = '#5f5c4e';
    context.lineWidth = 3.6;
    context.lineJoin = context.lineCap = 'round';
    context.beginPath();
    for (const [x, z] of line) context.lineTo(x - tile.cx, z - tile.cz);
    context.stroke();
    context.restore();
  });
}
