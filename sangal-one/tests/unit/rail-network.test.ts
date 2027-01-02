import { expect, test } from 'vitest';
import rail from '../../src/content/2027/rail.json';
import type { RailContent } from '../../src/content/schemas/rail';
import { createRailNetwork } from '../../src/domain/transit/rail-network';
import { tripState, type TripState } from '../../src/domain/transit/timetable';
import { trackAlong, trackBeside, trackSpot, unpackTrack } from '../../src/domain/transit/track';

/** Numbers taken from the running code before it was converted, the ground is a made-up surface. */
const fingerprint = (values: ArrayBufferView): number => {
  let hash = 2166136261;
  const bytes = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
  return hash;
};
const surroundings = {
  isInTown: (x: number, z: number) => x >= -345 && x <= 225 && z >= -415 && z <= 254,
  groundAt: (x: number, z: number) => Math.sin(x / 37) + Math.cos(z / 53) * 2,
};
const network = createRailNetwork(rail as unknown as RailContent, surroundings);

test('the tracks have the same points as before', () => {
  const [east, west] = network.tracks;
  expect([east?.count, west?.count]).toEqual([7527, 7529]);
  expect(
    network.tracks.map((track) => [fingerprint(track.x), fingerprint(track.y), fingerprint(track.z)]),
  ).toEqual([
    [1500665188, 2404565626, 202841234],
    [4093954506, 1494161373, 3117705452],
  ]);
  expect(network.tracks.map((track) => fingerprint(track.kind))).toEqual([3635091969, 2738017670]);
});

test('single track sections and twin points are found', () => {
  expect(fingerprint(network.pair.twin)).toBe(2851406649);
  expect(network.sections).toEqual([
    [
      [560, 1713],
      [5807, 6960],
    ],
    [
      [1847, 3301],
      [4220, 5673],
    ],
    [
      [3699, 3848],
      [3674, 3823],
    ],
    [
      [5904, 7192],
      [334, 1622],
    ],
    [
      [7352, 7526],
      [0, 174],
    ],
  ]);
  expect(network.cells.map((cell) => cell.size)).toEqual([8780, 8792]);
});

test('the timetable repeats every 404.5 seconds and both directions start apart', () => {
  const { schedule } = network;
  expect(schedule.period).toBeCloseTo(404.5339050292969, 9);
  expect(schedule.start[1]).toBeCloseTo(152.66854858398438, 9);
  expect(schedule.plans.map((plan) => plan.total)).toEqual([1029.6338982123914, 1032.0262328701467]);
  expect(schedule.plans.map((plan) => fingerprint(plan.speed))).toEqual([1102312441, 2616342803]);
  expect(schedule.plans.map((plan) => fingerprint(plan.arrive))).toEqual([2672233641, 990706291]);
  expect(schedule.plans[0]?.halts.map((halt) => [halt.stop.name, halt.at]).slice(0, 3)).toEqual([
    ['Lustmühle', 491],
    ['Riethüsli', 2210],
    ['Güterbahnhof', 3402],
  ]);
});

test('a train waits at a stop and then accelerates', () => {
  const plan = network.schedule.plans[1];
  const state: TripState = { at: 0, speed: 0, halt: null, rest: 0 };
  if (!plan) throw new Error('no plan');
  tripState(plan, 555.5, state);
  expect(state.halt?.stop.name).toBe('St. Gallen');
  expect(state.speed).toBe(0);
  expect(state.rest).toBeCloseTo(11.96295166015625, 9);
  tripState(plan, 100, state);
  expect(state.halt).toBeNull();
  expect(state.speed).toBeGreaterThan(0);
});

test('only places next to a track count as on the rails', () => {
  const [east] = network.tracks;
  if (!east) throw new Error('no track');
  const middle = 3000;
  expect(network.isOnRails(east.x[middle] ?? 0, east.z[middle] ?? 0)).toBe(true);
  expect(network.isOnRails(east.x[middle] ?? 0, (east.z[middle] ?? 0) + 4000)).toBe(false);
});

test('places along the track lie on the track and beside it', () => {
  const [east] = network.tracks;
  if (!east) throw new Error('no track');
  const [x, , z] = trackSpot(east, 100.5);
  expect(Math.hypot(x - (east.x[100] ?? 0), z - (east.z[100] ?? 0))).toBeLessThan(1);
  const [dx, dz] = trackAlong(east, 100);
  expect(Math.hypot(dx, dz)).toBeCloseTo(1, 6);
  const [sideX, , sideZ] = trackBeside(east, 100, 2);
  expect(Math.hypot(sideX - (east.x[100] ?? 0), sideZ - (east.z[100] ?? 0))).toBeCloseTo(2, 5);
});

test('a track made of steps ends where the steps lead', () => {
  const track = unpackTrack([0, 0, 0, 1000, 0, 0, 1000, 0, 0], [[0, 1]]);
  expect(track.count).toBe(21);
  expect(track.x[20]).toBeCloseTo(20, 5);
  expect([...track.kind].every((kind) => kind === 1)).toBe(true);
});
