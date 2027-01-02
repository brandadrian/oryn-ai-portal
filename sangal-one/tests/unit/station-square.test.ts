import { describe, expect, it } from 'vitest';
import buses from '../../src/content/2027/buses.json' with { type: 'json' };
import content from '../../src/content/2027/station.json' with { type: 'json' };
import underpasses from '../../src/content/2027/underpasses.json' with { type: 'json' };
import { station } from '../../src/content/schemas/station';
import { slabHeight } from '../../src/domain/levels/platform-slab';
import { isInOutline } from '../../src/shared/geometry';
import { signPart } from '../../src/world/places/station/platform-pictures';
import { isUnderRoof } from '../../src/world/places/station/platform-roofs';
import { allSlabs } from '../../src/world/places/station/platform-slab-view';
import { TrackGrid } from '../../src/world/places/station/track-grid';
import { HALL } from '../../src/world/places/station/train-hall';

const place = station.parse(content);
const grid = new TrackGrid(place.axes, place.openings);
const slabs = allSlabs(place);
const topAt = (along: number, across: number): number | null =>
  slabs.map((slab) => slabHeight(slab, along, across)).find((height) => height !== null) ?? null;

describe('the stairs and ramps to the platforms between two tracks', () => {
  const ways = underpasses.underpasses
    .flatMap(({ ways }) => ways)
    .map((way) => {
      const [fromX = 0, fromZ = 0] = way.from;
      const [toX = 0, toZ = 0] = way.to;
      const length = Math.hypot(toX - fromX, toZ - fromZ);
      const spotAt = (along: number, aside: number) => {
        const [unitX, unitZ] = [(toX - fromX) / length, (toZ - fromZ) / length];
        return grid.trackSpot(fromX + unitX * along - unitZ * aside, fromZ + unitZ * along + unitX * aside);
      };
      return { ...way, length, spotAt };
    })
    .filter(({ sign, length, spotAt }) => /Gleis [2-6]/.test(sign.left) && spotAt(length, 0)[1] > 38);

  it('are all there', () => {
    expect(ways).toHaveLength(9);
  });

  it.each(ways)('end at the height of the platform: $sign.left at $to', ({ top, length, spotAt }) => {
    const height = topAt(...spotAt(length + 0.1, 0));
    expect(Math.abs((height ?? 9) - top)).toBeLessThan(0.04);
  });

  it.each(ways)('have no gap between railing and platform: $sign.left at $to', (way) => {
    const { width, openFrom, length, spotAt } = way;
    for (let along = openFrom + 0.3; along < length - 0.3; along += 0.5) {
      for (const side of [-1, 1]) expect(topAt(...spotAt(along, side * (width / 2 + 0.16)))).not.toBeNull();
      expect(topAt(...spotAt(along, 0))).toBeNull();
    }
  });

  it('have no post of a sign in them', () => {
    for (const { kind, at } of place.platformThings) {
      const [along, across] = at;
      const isInHall = along > HALL.from && along < HALL.to && across > HALL.near && across < HALL.far;
      if (kind === 'sector' && !isInHall && !isUnderRoof(along, across))
        expect(topAt(along, across)).not.toBeNull();
    }
  });
});

describe('the bus stops', () => {
  it('have kerbs where buses stop, each with one roof', () => {
    const kerbs = place.busStops.flatMap((stop) => stop.kerbs);
    for (const [x, z] of kerbs) {
      const near = buses.stops.filter((stop) => Math.hypot(stop.x - x, stop.z - z) < 12);
      expect(near.length, `${x} ${z}`).toBeGreaterThan(0);
    }
    expect(new Set(kerbs.map(String)).size).toBe(kerbs.length);
  });

  it('have letters of their own', () => {
    expect(new Set(place.busStops.map(({ letter }) => letter)).size).toBe(place.busStops.length);
  });

  it('share one picture with the other signs, without covering them', () => {
    const parts = [
      signPart.machine,
      signPart.poster,
      signPart.stele,
      ...[0, 1, 2, 3].map((number) => signPart.bin(number)),
      ...Array.from('ABCDEF', (letter) => signPart.sector(letter)),
    ];
    parts.forEach(([left, bottom, right, top], i) => {
      expect(Math.min(left, bottom)).toBeGreaterThanOrEqual(0);
      expect(Math.max(right, top)).toBeLessThanOrEqual(1);
      for (const [otherLeft, otherBottom, otherRight, otherTop] of parts.slice(i + 1)) {
        const wide = Math.min(right, otherRight) - Math.max(left, otherLeft);
        const high = Math.min(top, otherTop) - Math.max(bottom, otherBottom);
        expect(Math.min(wide, high)).toBeLessThan(1e-9);
      }
    });
  });
});

it('the things on the square keep apart, and the benches and lamps stand on the light slabs', () => {
  const outline = place.plaza.flat();
  place.squareThings.forEach(({ kind, at }, i) => {
    if (kind === 'stall')
      expect(grid.isInOpening(...grid.spot(...at), 1.3), 'stall in the stairs').toBe(false);
    else if (kind !== 'stele')
      expect(isInOutline(outline, ...grid.spot(...at)), `${kind} at ${at.join()}`).toBe(true);
    for (const other of place.squareThings.slice(i + 1))
      expect(Math.hypot(at[0] - other.at[0], at[1] - other.at[1])).toBeGreaterThan(1.2);
  });
});
