import { BoxGeometry, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import facades from '../../src/content/2027/facades.json';
import type { FacadeLook } from '../../src/content/schemas/facades';
import { shuttersBeside } from '../../src/domain/city/front-openings';
import { plasterRelief } from '../../src/domain/city/plaster-relief';
import { followWall, wallPiecesBehind } from '../../src/domain/city/wall-profile';
import type { Position } from '../../src/shared/geometry';
import { createRandomFor } from '../../src/shared/random';
import { CityBatch } from '../../src/world/building-kit/city-batch';
import { isShown } from '../../src/world/building-kit/facade/facade-detail';
import { finishFront } from '../../src/world/places/old-town/market-square/front-finish';
import { PhotoFront } from '../../src/world/places/old-town/market-square/photo-front';
import type { PhotoKit } from '../../src/world/places/old-town/market-square/photo-kit';
import { drawWindows } from '../../src/world/places/old-town/market-square/photo-windows';

const window = (along: number, width = 1) => ({ along, up: 5, width, height: 1.5 });

describe('shutters (FR-134)', () => {
  it('are half as wide as the window where the wall has room', () => {
    const [left, right] = shuttersBeside(window(0), [window(0)], 6);
    expect(left?.width).toBe(0.5);
    expect(left?.along).toBeCloseTo(-0.81);
    expect(right?.along).toBeCloseTo(0.81);
  });

  it('get narrower between close windows and never overlap', () => {
    const row = [window(-0.9), window(0.9)];
    const [, right] = shuttersBeside(window(-0.9), row, 6);
    const [left] = shuttersBeside(window(0.9), row, 6);
    expect(right?.width).toBeCloseTo(0.31);
    expect((right?.along ?? 0) + 0.155).toBeLessThan((left?.along ?? 0) - 0.155);
  });

  it('are left out where the wall is too narrow', () => {
    expect(shuttersBeside(window(0), [window(0), window(1.3)], 6)).toEqual([]);
    expect(shuttersBeside(window(0), [window(0)], 1.4)).toEqual([]);
  });
});

describe('the wall behind a front (FR-134)', () => {
  // A wall of 10 metres that leans out to 4 centimetres at its right end, and one of the house behind
  const wall: Position[] = [[0, 0, 0], [10, 0, 0.04], [10, 9, 0.04]]; // prettier-ignore
  const other: Position[] = [[0, 0, -3], [10, 0, -3], [10, 9, -3]]; // prettier-ignore

  it('is found and followed', () => {
    const pieces = wallPiecesBehind([0, 0, 10, 0], [wall, other]);
    expect(pieces).toEqual([{ from: -5, to: 5, outFrom: 0, outTo: 0.04 }]);
    const [strip] = followWall(pieces, 0, 5);
    expect(strip?.outFrom).toBeCloseTo(0.02);
    expect(strip?.outTo).toBeCloseTo(0.04);
  });

  it('cuts a picture where the wall ends, the rest lies on the front', () => {
    const strips = followWall([{ from: -5, to: 1, outFrom: 0.03, outTo: 0.03 }], 0, 4);
    expect(strips.map(({ from, to, outTo }) => [from, to, outTo])).toEqual([[0, 1, 0.03], [1, 4, 0]]); // prettier-ignore
  });
});

it('rough plaster is as light as dark, so that the colour of the wall stays', () => {
  const relief = plasterRelief(64, createRandomFor(1));
  expect(relief).toHaveLength(64 * 64);
  expect(relief.reduce((sum, light) => sum + light, 0) / relief.length).toBeCloseTo(0, 4);
});

/** A wall of 9 by 12 metres with two rows of four windows */
function drawFront(look?: FacadeLook) {
  const batch = new CityBatch(new BoxGeometry());
  const lumps: unknown[] = [];
  const [plaster, stains] = [new MeshStandardMaterial(), new MeshStandardMaterial()];
  const kit = {
    site: { batch, lumps: { add: (...lump: unknown[]) => lumps.push(lump) }, tools: { shapes: {} } },
    random: createRandomFor(2026),
    fronts: [],
    finish: { plaster, stains, houses: look ? { sample: look } : {}, walls: [] },
  } as unknown as PhotoKit;
  const front = new PhotoFront(kit, { line: [0, 0, 9, 0], base: 0, eave: 12, photo: [0, 900, 1200, 0], look: 'sample' }); // prettier-ignore
  for (const top of [200, 600]) drawWindows(front, [[150, 350, 550, 750], 80], [top, top + 150], 0xffffff);
  finishFront(front);
  const count = (kind: string) =>
    [...batch.parts.values()].filter((part) => part.kind === kind).flatMap(({ copies }) => copies).length;
  return { batch, lumps, plaster, stains, count };
}

describe('a front with traces of weather and life (FR-134)', () => {
  const look: FacadeLook = {
    hasPlaster: true,
    stains: 3,
    streaks: 1,
    lit: 1,
    shutters: { color: '#4f6b57', rows: [0] },
    flowers: { colors: ['#c22f2f'], rows: [1] },
  };

  it('stays as it was without a look in the content', () => {
    const { batch, lumps, count } = drawFront();
    expect([batch.faces.size, lumps.length, count('lit'), count('shutter')]).toEqual([0, 0, 0, 0]);
    expect(count('pane') + count('curtain')).toBe(8);
  });

  it('gets plaster, stains, lit windows, shutters and flower boxes', () => {
    const { batch, lumps, plaster, stains, count } = drawFront(look);
    expect(batch.trianglesOf(plaster)[0]).toHaveLength(2 * 9);
    // Foot, eave, three stains and a streak below each of the eight windows
    expect(batch.trianglesOf(stains)[0]).toHaveLength(13 * 2 * 9);
    expect([count('lit'), count('pane') + count('curtain'), count('shutter')]).toEqual([8, 0, 8]);
    expect(lumps.length).toBeGreaterThanOrEqual(4 * 5);
  });

  it('is the same after every start', () => {
    const [first, second] = [drawFront(look), drawFront(look)];
    expect(first.batch.trianglesOf(first.stains)).toEqual(second.batch.trianglesOf(second.stains));
  });
});

it('lit windows are seen from afar like the other panes', () => {
  expect(isShown('lit', 500, { near: 1, hood: 1, far: 1, part: 1, small: 1 })).toBe(true);
});

it('only some windows of the sample are lit', () => {
  for (const { lit } of Object.values(facades.houses)) {
    expect(lit).toBeGreaterThan(0);
    expect(lit).toBeLessThanOrEqual(0.3);
  }
});
