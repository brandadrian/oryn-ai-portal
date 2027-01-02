import { expect, test } from 'vitest';
import buses from '../../src/content/2027/buses.json';
import type { BusesContent } from '../../src/content/schemas/buses';
import {
  describeRide,
  exitSpots,
  pullTails,
  type RideState,
  type TailPart,
} from '../../src/domain/transit/bus-riding';
import {
  createBusLines,
  exitToFollow,
  fittingLines,
  nextLineStop,
  spotOnLine,
} from '../../src/domain/transit/bus-route';

const content: BusesContent = buses;
const lines = createBusLines(content);

/** Numbers of the running code before the conversion, in thousandths */
const fingerprint = (): { stops: number; probes: number } => {
  const MODULUS = 1000000007;
  let hash = 7;
  const mix = (value: number): void => {
    hash = (hash * 31 + Math.round(value * 1000)) % MODULUS;
  };
  for (const line of lines) {
    mix(line.x.length);
    mix(line.at.at(-1) ?? 0);
    for (const stop of line.stops) mix(stop.at);
  }
  const stops = hash;
  for (const line of lines)
    for (const share of [0.1, 0.5, 0.9])
      for (const heading of [null, 0, 2, -2]) {
        const index = Math.floor(line.x.length * share);
        const spot = spotOnLine(line, { x: (line.x[index] ?? 0) + 3, z: (line.z[index] ?? 0) - 4, heading });
        mix(spot.gap);
        mix(spot.at);
      }
  return { stops, probes: hash };
};

test('lines and stops are placed as before', () => {
  expect(lines).toHaveLength(38);
  expect(fingerprint()).toEqual({ stops: 369729214, probes: 878007398 });
});

test('a bus only drives along a line in the direction of the line', () => {
  const line = { x: [0, 100], z: [0, 0], at: [0, 100] };
  // Direction east is a quarter turn, it follows the segment
  expect(spotOnLine(line, { x: 40, z: 5, heading: Math.PI / 2 }).gap).toBe(5);
  expect(spotOnLine(line, { x: 40, z: 5, heading: -Math.PI / 2 }).gap).toBe(1e9);
  expect(spotOnLine(line, { x: 40, z: 5 }, { from: 200, reach: 10 }).gap).toBe(1e9);
});

test('a city bus may run a city line when no line of its kind passes', () => {
  const line = lines[0];
  if (!line) throw new Error('no line');
  const index = 10;
  const place = { x: line.x[index] ?? 0, z: line.z[index] ?? 0, heading: 0 };
  const onLine = fittingLines(lines, content.kinds, 'gelenk', { ...place, heading: headingAt(index) });
  expect(onLine.length).toBeGreaterThan(0);
  expect(onLine.every(({ spot }) => spot.gap < 9)).toBe(true);
  expect(fittingLines(lines, content.kinds, 'post', { x: 0, z: 90000, heading: 0 })).toEqual([]);
  function headingAt(at: number): number {
    return Math.atan2(
      (line?.x[at + 1] ?? 0) - (line?.x[at] ?? 0),
      -((line?.z[at + 1] ?? 0) - (line?.z[at] ?? 0)),
    );
  }
});

test('the next stop is not the one just served and lies ahead of the bus', () => {
  const line = lines[0];
  if (!line) throw new Error('no line');
  const [first, second] = line.stops;
  if (!first || !second) throw new Error('no stops');
  expect(nextLineStop(line, { at: 0, served: null }, 6)).toBe(line.stops.find((stop) => stop.at > -3));
  expect(nextLineStop(line, { at: first.at, served: first }, 6)).toBe(second);
  expect(nextLineStop(line, { at: 1e6, served: null }, 6)).toBeUndefined();
});

test('at a crossing the bus follows the exit that keeps it on its line', () => {
  const line = lines[0];
  if (!line) throw new Error('no line');
  const from = 20;
  const along = { x: line.x.slice(from, from + 5), z: line.z.slice(from, from + 5), n: 5 };
  const away = { x: [5000, 5010, 5020], z: [5000, 5000, 5000], n: 3 };
  expect(exitToFollow(line, line.at[from] ?? 0, [away, along])).toBe(along);
  expect(exitToFollow(line, 0, [])).toBeNull();
});

test('the tail of an articulated bus follows the part in front through the hitch', () => {
  const front = { x: 0, z: 0, a: 0, v: 5, halfLength: 5 };
  const tail: TailPart = {
    x: 0,
    z: 0,
    a: 0,
    v: 0,
    halfLength: 4,
    hitchX: 1e9,
    hitchZ: 0,
    axleX: 0,
    axleZ: 0,
    axle: 3,
  };
  pullTails(front, [tail]);
  // Far hitch: the tail starts straight behind the front part
  expect(tail.a).toBe(0);
  expect(tail.z).toBeCloseTo(5.65 + 4.65, 6);
  expect(tail.v).toBe(5);
  front.a = 1.5;
  front.x = 2;
  pullTails(front, [tail]);
  expect(Math.abs(tail.a - front.a)).toBeLessThanOrEqual(0.95 + 1e-9);
});

test('a passenger steps out at the front door first, then where there is room', () => {
  const spots = exitSpots(6, 1.25);
  expect(spots[0]).toEqual([4.45, 2]);
  expect(spots).toHaveLength(9);
});

test('the display tells what is next', () => {
  const line = lines[0];
  const stop = line?.stops[1];
  if (!line || !stop) throw new Error('no line');
  const ride: RideState = { line, ref: '1', destination: 'Winkeln', wait: 0, served: null, astray: false };
  const texts = content.texts;
  const look = (state: typeof ride, asksToGetOff = false, nextStop = stop) =>
    describeRide(state, { name: 'Bus', asksToGetOff, nextStop }, texts);
  expect(look(ride).next).toBe('Nächster Halt: ' + stop.name);
  expect(look({ ...ride, wait: 3, served: stop }).next).toBe('Haltestelle ' + stop.name);
  expect(look({ ...ride, astray: true }).next).toBe('Umleitung');
  expect(look(ride, true).next).toBe('Hält zum Aussteigen');
  expect(describeRide(ride, { name: 'Bus', asksToGetOff: false, nextStop: undefined }, texts).next).toBe(
    'Endstation',
  );
  expect(describeRide(null, { name: 'Bus', asksToGetOff: false, nextStop: undefined }, texts)).toEqual({
    tag: '',
    goal: 'Bus',
    next: 'Dienstfahrt, kein Halt',
  });
});
