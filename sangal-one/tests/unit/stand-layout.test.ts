import { describe, expect, test } from 'vitest';
import { standLayout } from '../../src/domain/people/stand-layout';

// Rows [x, z, facing, right, front, expected x, expected z] were written by the local model and checked by script
const ROWS: [number, number, number, number, number, number, number][] = [
  [0, 0, 0, 1, 1, -1, -1],
  [10, -5, 0, 2.5, -1, 7.5, -4],
  [5, 5, 1.5707963, 1, 0, 5, 4],
  [-10, 10, 1.5707963, 2.5, 2.5, -7.5, 7.5],
  [0, 0, 3.1415927, 1, 2.5, 1, 2.5],
  [20, -20, 3.1415927, -1, -1, 19, -21],
  [5, -5, -1.5707963, 1, 1, 4, -4],
  [-15, 15, -1.5707963, 2.5, -1, -14, 17.5],
  [0, 0, 1, 1, 0, -0.54, -0.841],
  [10, 10, 1, 0, 1, 10.841, 9.46],
  [0, 0, 1, 2.5, 2.5, 0.753, -3.454],
  [-20, 30, 1, -1, 2.5, -17.356, 29.491],
  [0, 0, 2, 1, 0, 0.416, -0.909],
  [5, 5, 2, 0, 1, 5.909, 5.416],
  [0, 0, 2, 2.5, -1, 0.131, -2.689],
  [25, -25, 2, -1, 2.5, 26.857, -23.05],
];

describe('stand layout', () => {
  test.each(ROWS)('stand at (%d, %d) facing %d: point %d right, %d in front', (...row) => {
    const [x, z, facing, right, front, expectedX, expectedZ] = row;
    const point = standLayout({ x, z }, facing).pointAt(right, front);
    expect(point.x).toBeCloseTo(expectedX, 2);
    expect(point.z).toBeCloseTo(expectedZ, 2);
  });

  test('the counter is 1.5 metres in front and her place 2.6 to the right', () => {
    const layout = standLayout({ x: 0, z: 0 }, Math.PI);
    expect(layout.turn).toBeCloseTo(0);
    expect(layout.counter.z).toBeCloseTo(1.5);
    expect(layout.trudiPlace.x).toBeCloseTo(2.6);
    expect(layout.wayOut).toHaveLength(3);
  });
});
