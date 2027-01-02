import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import blumenbergplatz from '../../src/content/2027/blumenbergplatz.json';
import buses from '../../src/content/2027/buses.json';
import grabenhalle from '../../src/content/2027/grabenhalle.json';
import people from '../../src/content/2027/people.json';
import traffic from '../../src/content/2027/road-traffic.json';
import { crowdOf, planCrowd } from '../../src/domain/people/place-crowd';
import { carriageways, isOnStreet } from '../../src/domain/people/street-rule';
import { createRandom } from '../../src/shared/random';
import { isPainted } from './city-streets';

type Ways = Parameters<typeof carriageways>[0];
type Outline = [number, number][];

const ways = (JSON.parse(readFileSync('public/data/2027/old-town.json', 'utf8')) as { buildings_roads: Ways })
  .buildings_roads;
const streets = carriageways(ways, traffic.oldTown as never, buses.lines);
const houses = ways.flatMap(([, points, isBuilding]) => (isBuilding ? [points as Outline] : []));

const isInside = (x: number, z: number, outline: Outline): boolean =>
  outline.reduce((inside, [ax, az], i) => {
    const [bx, bz] = outline.at(i - 1) ?? [ax, az];
    const crosses = az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax;
    return crosses ? !inside : inside;
  }, false);

const isFree = (x: number, z: number): boolean =>
  !isOnStreet([x, z], streets) && !isPainted(x, z) && !houses.some((outline) => isInside(x, z, outline));

const road = blumenbergplatz.asphalt[5]?.slice(3, 12) as Outline;
const index = people.places.findIndex(({ name }) => name === 'Grabenhalle');
const place = people.places[index];
const atTheDoor = grabenhalle.visitors.reduce((sum, { count }) => sum + count, 0);

describe('people in front of the Grabenhalle (FR-115)', () => {
  it.each([
    ['PC', place?.pc, 60],
    ['phone', place?.phone, 25],
  ])('finds room for all on a %s', (_device, number, total) => {
    if (!place || number === undefined) throw new Error('the Grabenhalle is not a busy place');
    const plan = planCrowd(
      place,
      crowdOf(place, number, 0),
      { isFree, isBuilt: () => false },
      createRandom(4100 + index),
    );
    const placed = plan.walks.length + plan.standing.length + plan.sitting.length;
    expect(placed + atTheDoor).toBe(total);
    // The kerb in front of the hall, from the painted road of the Blumenbergplatz
    const onRoad = [...plan.benches, ...plan.standing, ...plan.sitting].filter(({ x, z }) =>
      isInside(x, z, road),
    );
    expect(onRoad).toEqual([]);
  });
});
