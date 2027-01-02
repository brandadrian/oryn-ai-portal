import { expect, test } from 'vitest';
import rail from '../../src/content/2027/rail.json';
import type { RailContent } from '../../src/content/schemas/rail';
import {
  boardingRefusal,
  doorsAreOpen,
  isLastStop,
  isTrainComing,
  platformSide,
  tripIdentity,
} from '../../src/domain/transit/rail-rules';
import { unpackTrack } from '../../src/domain/transit/track';

const { service } = rail as unknown as RailContent;

test('every second trip is the long line and the units rotate', () => {
  expect(tripIdentity(service, 0, 0)).toMatchObject({ ref: 'S21', destination: 'Trogen', unit: 0 });
  expect(tripIdentity(service, 1, 1)).toMatchObject({ ref: 'S22', destination: 'Teufen AR', unit: 8 });
  expect(tripIdentity(service, 1, 2).destination).toBe('Appenzell');
  // Trips before the first one count backwards around the cycle
  expect(tripIdentity(service, 0, -1)).toEqual(tripIdentity(service, 0, 21));
});

test('platforms lie on the right unless the content says otherwise', () => {
  expect(platformSide(service, 'Marktplatz', 0)).toBe(1);
  expect(platformSide(service, 'Riethüsli', 0)).toBe(-1);
  expect(platformSide(service, 'Riethüsli', 1)).toBe(1);
  expect(platformSide(service, undefined, 0)).toBe(1);
});

test('the player can only get on a standing train that does not end here', () => {
  expect(boardingRefusal(service, { speed: 5, direction: 0, stopName: undefined })).toBe('moving');
  expect(boardingRefusal(service, { speed: 0, direction: 0, stopName: 'Notkersegg' })).toBe('lastStop');
  expect(boardingRefusal(service, { speed: 0, direction: 1, stopName: 'Notkersegg' })).toBeNull();
  expect(isLastStop(service, 1, 'Lustmühle')).toBe(true);
});

test('the doors open shortly after arrival and close before departure', () => {
  expect(doorsAreOpen({ atStop: true, rest: 16, stand: 18 })).toBe(true);
  expect(doorsAreOpen({ atStop: true, rest: 17.5, stand: 18 })).toBe(false);
  expect(doorsAreOpen({ atStop: true, rest: 2, stand: 18 })).toBe(false);
  expect(doorsAreOpen({ atStop: false, rest: 10, stand: 18 })).toBe(false);
});

test('a train coming to the crossing stops cars that still stand before it', () => {
  const track = unpackTrack([0, 0, 0, 10000, 0, 0], [[0, 1]]);
  const cellAt = (_direction: number, x: number, z: number) => (Math.abs(z) < 2 ? Math.round(x) : undefined);
  const train = { direction: 0, at: 20, speed: 10, isHalting: false, rest: 0 };
  const car = { x: 40, z: 6, heading: 0, halfLength: 2 };
  // Crossing at 40 m, the train is at 20 m and reaches 20 + 45 m
  expect(isTrainComing([train], [track], cellAt, { x: 40, z: 0 }, car)).toBe(true);
  expect(
    isTrainComing(
      [{ ...train, at: 0, speed: 0, isHalting: true, rest: 10 }],
      [track],
      cellAt,
      { x: 40, z: 0 },
      car,
    ),
  ).toBe(false);
  // A car on the track in front of the train is not stopped, the train has to brake
  expect(isTrainComing([train], [track], cellAt, { x: 40, z: 0 }, { ...car, x: 30, z: 0 })).toBe(false);
  expect(isTrainComing([], [track], cellAt, { x: 40, z: 0 }, car)).toBe(false);
});
