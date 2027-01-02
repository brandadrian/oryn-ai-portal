import { expect, test } from 'vitest';
import { paintSoftShadow } from '../../src/world/people/passer-shapes';

test('the soft shadow is dark in the middle and fades out to the edge of its picture', () => {
  const stops: [number, string][] = [];
  const fading = { addColorStop: (at: number, color: string) => stops.push([at, color]) };
  const filled: unknown[][] = [];
  const context = { createRadialGradient: () => fading } as unknown as CanvasRenderingContext2D;
  paintSoftShadow(context, (...area) => filled.push(area));
  expect(stops).toEqual([
    [0, '#140e0bc5'],
    [1, '#120b0900'],
  ]);
  expect(filled).toEqual([[0, 0, 64, 64, fading]]);
});
