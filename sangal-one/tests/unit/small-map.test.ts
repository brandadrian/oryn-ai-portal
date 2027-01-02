import { describe, expect, test } from 'vitest';
import { drawSmallMap, type SmallMapScene } from '../../src/ui/map/small-map';

type Call = [name: string, ...values: unknown[]];

/** Writes down everything that is drawn. */
function draw(changes: Partial<SmallMapScene> = {}): Call[] {
  const calls: Call[] = [];
  const context = new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...values: unknown[]) =>
          calls.push([String(name), ...values]),
      set: (_target, name, value) => calls.push([String(name), value]) > 0,
    },
  );
  const canvas = { width: 158, height: 158, getContext: () => context } as unknown as HTMLCanvasElement;
  drawSmallMap(canvas, {
    player: { x: 10, z: 20, angle: 1 },
    goal: null,
    car: null,
    drawStreets: () => calls.push(['streets']),
    drawScooters: () => calls.push(['scooters']),
    ...changes,
  });
  return calls;
}

const dotsIn = (calls: Call[]) => calls.filter(([name]) => name === 'arc').map(([, x, z]) => [x, z]);

describe('small map', () => {
  test('keeps the player in the middle and turns the arrow', () => {
    const calls = draw();
    expect(calls).toContainEqual(['translate', 79 - 11, 79 - 22]);
    expect(calls).toContainEqual(['translate', 10, 20]);
    expect(calls).toContainEqual(['rotate', 1]);
    expect(dotsIn(calls)).toEqual([]);
  });

  test('shows a near goal at its place and a far one at the edge', () => {
    expect(dotsIn(draw({ goal: { x: 40, z: 20 } }))).toEqual([[40, 20]]);
    expect(dotsIn(draw({ goal: { x: 10, z: 1020 } }))).toEqual([[10, 82]]);
  });

  test('draws streets, goal, scooters, car and player in this order', () => {
    const calls = draw({ goal: { x: 40, z: 20 }, car: { x: 5, z: 6 } });
    const order = calls.map(([name]) => name).filter((name) => /^(streets|arc|scooters|moveTo)$/.test(name));
    expect(order).toEqual(['streets', 'arc', 'scooters', 'arc', 'moveTo']);
  });
});
