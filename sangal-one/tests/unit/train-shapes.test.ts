import { expect, test } from 'vitest';
import { drawCar } from '../../src/world/vehicles/train-car';
import type { BodyBuilder } from '../../src/world/vehicles/train-model';
import { createTrainSigns, drawOpenDoor } from '../../src/world/vehicles/train-signs';

const entries: unknown[][] = [];
const builder = (id: number): BodyBuilder => {
  const record =
    (name: string) =>
    (...args: unknown[]): void => {
      entries.push([id, name, ...args]);
    };
  return {
    side: record('side'),
    flat: record('flat'),
    block: record('block'),
    pair: record('pair'),
    wheels: record('wheels'),
    done: () => ({}),
  };
};

/** Hash of all drawing calls, taken from the running code before the conversion */
const hashOf = (values: unknown): number => {
  const text = JSON.stringify(values);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619) >>> 0;
  return hash;
};

test('every part of the train is drawn with the same calls as before', () => {
  entries.length = 0;
  for (const detailed of [true, false])
    for (const part of [0, 1, 2])
      for (const tail of [false, true])
        for (const yellow of [false, true])
          drawCar({ part, tail, yellow, detailed, lamp: 0xfff6dc }, builder(0), builder(1));
  expect(entries).toHaveLength(2260);
  expect(hashOf(entries)).toBe(HASH_CARS);
});

test('open doors and lettering have the same faces as before', () => {
  entries.length = 0;
  for (const part of [0, 2]) for (const side of [1, -1]) drawOpenDoor(part, side, builder(0), 0xd9dddd);
  expect(hashOf(entries)).toBe(HASH_DOORS);
  const signs = [0, 1, 2].flatMap((part) =>
    [false, true].map((yellow) => {
      const geometry = createTrainSigns(part, yellow);
      return [
        [...(geometry.getAttribute('position').array as Float32Array)],
        [...(geometry.getAttribute('uv').array as Float32Array)],
      ];
    }),
  );
  expect(hashOf(signs)).toBe(HASH_SIGNS);
});

const HASH_CARS = 2587159267;
const HASH_DOORS = 1407028911;
const HASH_SIGNS = 962923924;
