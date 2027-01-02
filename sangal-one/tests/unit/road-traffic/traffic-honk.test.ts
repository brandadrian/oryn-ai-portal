// A vehicle drives up a straight street to somebody who stands there (FR-121)
import { describe, expect, test } from 'vitest';
import roadVehiclesJson from '../../../src/content/2027/road-vehicles.json';
import { schemas } from '../../../src/content/schemas';
import { driveTraffic } from '../../../src/domain/traffic/drive-traffic';
import { createSegment } from '../../../src/domain/traffic/segment';
import type { TrafficVehicle, TrafficWorld } from '../../../src/domain/traffic/traffic-world';
import { createVehicleTypes } from '../../../src/domain/traffic/vehicle';

const STEP = 0.05;
const types = createVehicleTypes(schemas['road-vehicles'].parse(roadVehiclesJson).types);

/** Seconds at which the car honks, counted from when it stands, with the player 30 m ahead on foot or in a car */
function honksAt(inCar: boolean): number[] {
  const type = types.klein;
  if (!type) throw new Error('no car');
  const street = createSegment(
    Array.from({ length: 101 }, (_, i) => [0, -i] as [number, number]),
    { lane: true, lim: 9 },
  );
  const ai = { path: [street], s: 3, stuck: 0, wait: 0, hold: [], from: 0, to: 0, at: 0, honk: 0, back: 0 };
  const car = {
    x: 0,
    z: -3,
    a: 0,
    v: 0,
    type,
    ai: { ...ai, rub: 0, cruise: 1 },
  } as unknown as TrafficVehicle;
  const ride = { x: 0, z: -33, a: Math.PI / 2, v: 0, type, ai: null } as unknown as TrafficVehicle;
  let time = 0;
  let standing: number | null = null;
  const honks: number[] = [];
  const world = {
    player: { x: 0, z: -33, drive: inCar, ride: inCar ? ride : null },
    fleet: inCar ? [car, ride] : [car],
    random: () => 0.5,
    // A narrow street: no room to drive around
    gapAt: () => 0,
    isSeen: () => true,
    nearPeople: () => [],
    railAhead: () => false,
    clearPeople: () => true,
    honk: () => honks.push(Number((time - (standing ?? time)).toFixed(1))),
  } as unknown as TrafficWorld;
  for (; time < 20; time += STEP) {
    driveTraffic(car, STEP, world);
    if (standing === null && time > 1 && car.v < 0.3) standing = time;
  }
  return honks;
}

describe('honking at the player (FR-121)', () => {
  test.each([
    ['on foot', false],
    ['in their car', true],
  ])('%s: after 2 s, then every 4 to 6 s', (_, inCar) => {
    const [first, second] = honksAt(inCar);
    expect(first).toBeGreaterThanOrEqual(1.9);
    expect(first).toBeLessThanOrEqual(2.2);
    expect((second ?? 0) - (first ?? 0)).toBeCloseTo(5, 0);
  });
});
