import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/station-parks.json' with { type: 'json' };
import people from '../../src/content/2027/people.json' with { type: 'json' };
import sounds from '../../src/content/2027/sounds.json' with { type: 'json' };
import { stationParks } from '../../src/content/schemas/station-parks';
import { placeLevel } from '../../src/domain/audio/ambience';
import { radians, standPlaces } from '../../src/domain/city/stand-places';
import { COUNTER_REACH_M } from '../../src/domain/people/glace';
import {
  crowdOf,
  numberAt,
  planCrowd,
  type Bench,
  type BusyPlace,
} from '../../src/domain/people/place-crowd';
import { createRandom } from '../../src/shared/random';
import { layGravel } from '../../src/world/places/station-parks/station-parks';

const { parks } = stationParks.parse(content);
const gap = (from: readonly number[], to: readonly number[]): number =>
  Math.hypot((from[0] ?? 0) - (to[0] ?? 0), (from[1] ?? 0) - (to[1] ?? 0));

const crowdAt = (name: string): BusyPlace & { pc: number; phone: number; benches: Bench[] } => {
  const place = people.places.find((each) => each.name === name);
  if (!place?.benches) throw new Error(`${name} has no benches in people.json`);
  return { ...place, benches: place.benches };
};

describe.each(parks)('$name (FR-129)', (park) => {
  const place = crowdAt(park.name);
  const planFor = (level: string) =>
    planCrowd(
      place,
      crowdOf(place, numberAt(place, level), 0),
      { isFree: () => true, isBuilt: () => false },
      createRandom(1),
    );

  it('has people on its benches, and never on all of them', () => {
    for (const [level, least] of [
      ['gut', 4],
      ['niedrig', 2],
    ] as const) {
      const { sitting } = planFor(level);
      expect(sitting.length).toBeGreaterThanOrEqual(least);
      const isTaken = ({ x, z }: { x: number; z: number }) =>
        sitting.some((seat) => Math.hypot(seat.x - x, seat.z - z) < 0.5);
      expect(place.benches.filter((bench) => !isTaken(bench)).length).toBeGreaterThan(0);
    }
  });

  it('keeps benches, fountain, stand and figure apart', () => {
    const things = [
      park.fountain.at,
      park.stand.at,
      ...(park.statue ? [park.statue.at] : []),
      ...place.benches.map(({ x, z }) => [x, z]),
    ];
    for (const [index, thing] of things.entries())
      for (const other of things.slice(index + 1)) expect(gap(thing, other)).toBeGreaterThan(2);
  });

  it('keeps people out of the things and the counter free', () => {
    const { guest } = standPlaces(park.stand.at, radians(park.stand.turn));
    const { standing, sitting } = planFor('gut');
    for (const { x, z } of [...standing, ...sitting]) {
      expect(gap([x, z], park.fountain.at)).toBeGreaterThan(1.5);
      expect(gap([x, z], park.stand.at)).toBeGreaterThan(1.5);
      expect(gap([x, z], [guest.x, guest.z])).toBeGreaterThan(1);
    }
  });

  it('splashes near the fountain and is silent beyond 25 m', () => {
    const [x, z] = park.fountain.at;
    const levelAt = (metres: number) =>
      placeLevel({ x: x + metres, z }, [park.fountain.at], sounds.recordings.fountain.range);
    expect(levelAt(2)).toBeGreaterThan(levelAt(10));
    expect(levelAt(10)).toBeGreaterThan(0);
    expect(levelAt(25)).toBe(0);
  });

  it('draws only the benches that no other place draws', () => {
    expect(planFor('gut').benches.length).toBe(place.benches.filter(({ isBuilt }) => !isBuilt).length);
  });

  it('lays its gravel onto its own tile', () => {
    const tile = { areas: [] as [string, number[][]][], cx: -445, cz: 85 };
    layGravel(tile, park);
    expect(tile.areas.map(([kind]) => kind)).toEqual(park.gravel ? ['gravel'] : []);
  });
});

it('reaches the counter from the place of the guest, turned to any side', () => {
  for (const turn of [0, 90, 200]) {
    const { guest, seller } = standPlaces([10, 20], radians(turn));
    expect(gap([guest.x, guest.z], [10, 20])).toBeCloseTo(1.75);
    expect(gap([guest.x, guest.z], [seller.x, seller.z])).toBeGreaterThan(COUNTER_REACH_M);
  }
});
