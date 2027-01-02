import { describe, expect, it } from 'vitest';
import { GRASS_CELL_M, GrassCells } from '../../src/domain/nature/grass-cells';
import { isGreen, isOpenLand, readGreenMap } from '../../src/domain/nature/green-map';

describe('where grass grows', () => {
  const MEADOW = [66, 109, 30, 255];
  const ASPHALT = [106, 104, 101, 255];
  const map = readGreenMap([...MEADOW, ...ASPHALT, ...ASPHALT, ...MEADOW], 2, { x0: 10, z0: 20, scale: 0.5 });

  it('tells open land from lawns', () => {
    const place = { x0: 0, z0: 0, scale: 1 };
    const mixed = readGreenMap([...MEADOW, 57, 112, 26, 255, ...ASPHALT], 3, place, [66, 109, 30]);
    expect([0, 1, 2].map((x) => isOpenLand(mixed, x + 0.5, 0.5))).toEqual([true, false, false]);
    expect([0, 1, 2].map((x) => isGreen(mixed, x + 0.5, 0.5))).toEqual([true, true, false]);
  });

  it('finds the green squares', () => {
    expect(isGreen(map, 11, 21)).toBe(true);
    expect(isGreen(map, 13, 21)).toBe(false);
    expect(isGreen(map, 13, 23)).toBe(true);
  });

  it('has no grass outside the picture', () => {
    for (const [x, z] of [
      [9, 21],
      [15, 21],
      [11, 19],
      [11, 25],
    ] as const)
      expect(isGreen(map, x, z)).toBe(false);
  });
});

describe('squares of grass', () => {
  const plantAll = (cells: GrassCells, x: number, z: number) => cells.next(x, z, cells.slots);

  it('plants each square once, the nearest first', () => {
    const cells = new GrassCells(20);
    const [first] = cells.next(3, 3, 1);
    expect(first).toMatchObject({ column: 0, row: 0 });
    const rest = plantAll(cells, 3, 3);
    expect(rest.some(({ column, row }) => column === 0 && row === 0)).toBe(false);
    expect(plantAll(cells, 3, 3)).toEqual([]);
  });

  it('only plants what comes near and never uses a place twice', () => {
    const cells = new GrassCells(20);
    const all = plantAll(cells, 0, 0);
    const away = (place: number, index: number) =>
      Math.max(0, index * GRASS_CELL_M - place, place - (index + 1) * GRASS_CELL_M);
    const live = new Map(all.map((cell) => [`${cell.column},${cell.row}`, cell]));
    for (let step = 1; step < 40; step++) {
      const x = step * GRASS_CELL_M;
      const fresh = plantAll(cells, x, 0);
      expect(fresh.length).toBeLessThan(all.length / 2);
      for (const [key, { column, row }] of live)
        if (Math.hypot(away(x, column), away(0, row)) > cells.reach) live.delete(key);
      for (const cell of fresh) {
        const clash = [...live.values()].find(({ slot }) => slot === cell.slot);
        expect(clash).toBeUndefined();
        live.set(`${cell.column},${cell.row}`, cell);
      }
    }
  });
});
