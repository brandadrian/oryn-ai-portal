import { describe, expect, it } from 'vitest';
import { roundCorners, splitLine } from '../../src/domain/city/smooth-line';
import { buildFlushStreets, buildStreetStrips, type StreetWay } from '../../src/domain/city/street-strips';

const corner = [
  { x: 0, z: 0 },
  { x: 20, z: 0 },
  { x: 20, z: 20 },
];
const flat = { heightAt: () => 0, isLeftOut: () => false, isCovered: () => false };
const street = (line: StreetWay['line'], kind = 'residential'): StreetWay => ({
  kind,
  isOneWay: false,
  line,
});
const KERB = '#cdc8be';
const cornersOf = (list: readonly number[]) =>
  Array.from({ length: list.length / 3 }, (_, i) => [list[i * 3] ?? 0, list[i * 3 + 2] ?? 0] as const);

describe('rounded lines', () => {
  it('keeps the ends and cuts the corner', () => {
    const round = roundCorners(corner);
    expect(round[0]).toEqual({ x: 0, z: 0 });
    expect(round.at(-1)).toEqual({ x: 20, z: 20 });
    expect(Math.min(...round.map(({ x, z }) => Math.hypot(x - 20, z)))).toBeGreaterThan(1.5);
  });

  it('splits long pieces', () => {
    const points = splitLine(corner, 3);
    for (const [i, point] of points.slice(1).entries()) {
      const before = points[i] ?? point;
      expect(Math.hypot(point.x - before.x, point.z - before.z)).toBeLessThanOrEqual(3);
    }
  });
});

describe('streets with kerbs', () => {
  it('follows the ground', () => {
    const strips = buildStreetStrips([street(corner)], { ...flat, heightAt: (x) => x });
    for (const list of strips.values())
      for (let i = 0; i < list.length; i += 3)
        expect(Math.abs((list[i + 1] ?? 0) - (list[i] ?? 0))).toBeLessThan(0.2);
  });

  it('puts no kerb across a crossing street', () => {
    const across = street([
      { x: 20, z: -20 },
      { x: 20, z: 20 },
    ]);
    const along = street([
      { x: 0, z: 0 },
      { x: 40, z: 0 },
    ]);
    const kerbs = cornersOf(buildStreetStrips([along, across], flat).get(KERB) ?? []);
    expect(kerbs.length).toBeGreaterThan(0);
    expect(kerbs.filter(([x, z]) => Math.abs(x - 20) < 1 && Math.abs(z) < 1)).toEqual([]);
  });

  it('ends the kerb exactly at the edge of a crossing street', () => {
    const across = street([
      { x: 20, z: -20 },
      { x: 20, z: 20 },
    ]);
    const along = street([
      { x: 0, z: 0 },
      { x: 17.9, z: 0 },
    ]);
    const all = cornersOf(buildStreetStrips([along, across], flat).get(KERB) ?? []);
    const width = Math.max(...all.filter(([x, z]) => x < 10 && Math.abs(z) < 5).map(([, z]) => z));
    // The kerb of `along` reaches the carriageway of `across`, but does not lie on it
    const ends = all.filter(([x, z]) => z > 0 && z <= width && x < 20).map(([x]) => x);
    const edge = 20 - (width - 0.16);
    expect(Math.max(...ends)).toBeGreaterThan(edge - 0.1);
    expect(Math.max(...ends)).toBeLessThan(edge + 0.1);
  });

  it('does not fold the kerb over itself in a sharp bend', () => {
    const hook = [
      { x: 0, z: -20 },
      { x: 0, z: 0 },
      { x: 2.5, z: 0.3 },
      { x: 40, z: 0.3 },
    ];
    const kerbs = cornersOf(buildStreetStrips([street(hook)], flat).get(KERB) ?? []);
    // No kerb on the carriageway of its own street
    expect(kerbs.filter(([x, z]) => x > 6 && Math.abs(z - 0.3) < 2)).toEqual([]);
    expect(kerbs.filter(([x, z]) => z < -6 && Math.abs(x) < 2)).toEqual([]);
  });

  it('gives paths no kerbs and leaves out places with their own ground', () => {
    expect(buildStreetStrips([street(corner, 'footway')], flat).has(KERB)).toBe(false);
    expect(buildStreetStrips([street(corner)], { ...flat, isLeftOut: () => true }).size).toBe(0);
  });
});

describe('streets of the old town', () => {
  const along = { line: [{ x: 0, z: 0 }, { x: 40, z: 0 }], half: 3 }; // prettier-ignore
  const across = { line: [{ x: 20, z: -20 }, { x: 20, z: 20 }], half: 4 }; // prettier-ignore

  it('have a row of stones at the edge, but none on a crossing street', () => {
    const { asphalt, kerb } = buildFlushStreets([along, across]);
    expect(asphalt.length).toBeGreaterThan(0);
    const stones = cornersOf(kerb);
    expect(stones.some(([x, z]) => x < 10 && Math.abs(z - 3) < 0.01)).toBe(true);
    expect(stones.filter(([x, z]) => Math.abs(x - 20) < 3.9 && Math.abs(z) < 19)).toEqual([]);
  });
});

describe('streets and painted squares', () => {
  it('ends at a square that is painted over it', () => {
    const along = street([
      { x: 0, z: 0 },
      { x: 40, z: 0 },
    ]);
    const strips = buildStreetStrips([along], { ...flat, isCovered: (x) => x > 20.3 });
    const ends = [...strips.values()].flatMap(cornersOf).map(([x]) => x);
    expect(Math.max(...ends)).toBeGreaterThan(20.2);
    expect(Math.max(...ends)).toBeLessThan(20.31);
  });
});
