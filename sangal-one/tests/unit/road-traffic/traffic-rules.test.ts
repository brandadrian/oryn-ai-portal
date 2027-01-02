// Rules of the road traffic without the game: vehicle rectangles, street lines, free space and the content files
import { describe, expect, test } from 'vitest';
import roadVehiclesJson from '../../../src/content/2027/road-vehicles.json';
import { schemas } from '../../../src/content/schemas';
import { lineGap } from '../../../src/domain/traffic/district-ground';
import { fillGaps, gapIn, type GapGrid } from '../../../src/domain/traffic/gap-field';
import { heading, lengthOf, resample, turned } from '../../../src/domain/traffic/segment';
import { beyond, createVehicleTypes, rectDistance, rectsMeet } from '../../../src/domain/traffic/vehicle';
import { plateText } from '../../../src/world/vehicles/number-plates';

const roadVehicles = schemas['road-vehicles'].parse(roadVehiclesJson);
const small = { hl: 2, hw: 1 };
const placed = (x: number, z: number, angle = 0) => ({ x, z, a: angle, type: small });

describe('vehicle rectangle', () => {
  test('distance from the front, the corner and the inside', () => {
    expect(rectDistance(placed(0, 0), 0, -5)).toBeCloseTo(3);
    expect(rectDistance(placed(0, 0), 3, -4)).toBeCloseTo(Math.hypot(2, 2));
    expect(rectDistance(placed(0, 0), 0, 0)).toBeCloseTo(-1);
  });

  test('a quarter turn swaps length and width', () => {
    expect(rectDistance(placed(0, 0, Math.PI / 2), 5, 0)).toBeCloseTo(3);
  });

  test('two cars side by side meet only when they overlap', () => {
    const me = { x: 0, z: 0, a: 0, ...small };
    expect(rectsMeet(me, placed(1.9, 0))).toBe(true);
    expect(rectsMeet(me, placed(2.1, 0))).toBe(false);
    expect(rectsMeet(me, placed(2.1, 0), 0.2)).toBe(true);
  });

  test('the playing area ends 150 m inside the map', () => {
    const area = [0, 1000, 0, 1000] as const;
    expect(beyond(small, { x: 500, z: 500, a: 0 }, area)).toBe(0);
    expect(beyond(small, { x: 100, z: 500, a: 0 }, area)).toBeCloseTo(51);
  });
});

describe('vehicle types from the content', () => {
  test('sizes come from length and width, buses share the key bus', () => {
    const types = createVehicleTypes(roadVehicles.types);
    expect(types.klein).toMatchObject({ key: 'klein', hl: 1.8, hw: 0.83 });
    expect(types.gelenk?.key).toBe('bus');
    expect(types.gelenk?.hl).toBe((roadVehicles.types.gelenk?.front ?? 0) / 2);
  });

  test('a new vehicle type is one more entry in road-vehicles.json', () => {
    const lieferwagen = { ...roadVehiclesJson.types.van, name: 'Lieferwagen' };
    const content = { ...roadVehiclesJson, types: { ...roadVehiclesJson.types, lieferwagen } };
    const parsed = schemas['road-vehicles'].parse(content);
    expect(createVehicleTypes(parsed.types).lieferwagen?.key).toBe('lieferwagen');
  });

  test('a mistake in a vehicle type names the field', () => {
    const withoutWidth: Partial<typeof roadVehiclesJson.types.klein> = { ...roadVehiclesJson.types.klein };
    delete withoutWidth.wid;
    const content = { ...roadVehiclesJson, types: { ...roadVehiclesJson.types, klein: withoutWidth } };
    const result = schemas['road-vehicles'].safeParse(content);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['types', 'klein', 'wid']);
  });

  test('number plates follow the canton list', () => {
    expect(plateText(roadVehicles.plates, 0)).toBe('SG 712 345');
    expect(plateText(roadVehicles.plates, 2)).toMatch(/^TG \d/);
  });
});

describe('street lines', () => {
  test('resampling gives points one metre apart', () => {
    const points = resample([
      [0, 0],
      [10, 0],
    ]);
    expect(points).toHaveLength(11);
    expect(points.at(-1)).toEqual([10, 0]);
    expect(lengthOf(points)).toBeCloseTo(10);
  });

  test('heading 0 is north, a quarter turn east', () => {
    expect(heading([0, 0], [0, -1])).toBeCloseTo(0);
    expect(heading([0, 0], [1, 0])).toBeCloseTo(Math.PI / 2);
    expect(turned(0.1, 0.1 + Math.PI * 2)).toBeCloseTo(0);
  });

  test('distance to a line ends at its ends', () => {
    expect(lineGap([0, 0, 10, 0], 5, 3)).toBeCloseTo(3);
    expect(lineGap([0, 0, 10, 0], 13, 4)).toBeCloseTo(5);
  });
});

describe('free space', () => {
  const grid: GapGrid = { x: 0, z: 0, s: 1, w: 5, h: 5, d: null };

  test('distances grow around a blocked cell, diagonals by the square root of two', () => {
    grid.d = fillGaps(grid, (index) => index === 12);
    expect(grid.d[12]).toBe(0);
    expect(grid.d[13]).toBeCloseTo(0.75);
    expect(grid.d[11]).toBeCloseTo(0.75);
    expect(grid.d[18]).toBeCloseTo(Math.SQRT2 - 0.25);
  });

  test('outside the grid another answer counts', () => {
    expect(gapIn(grid, 2.5, 2.5, () => 99)).toBe(0);
    expect(gapIn(grid, -1, 2, () => 99)).toBe(99);
  });
});
