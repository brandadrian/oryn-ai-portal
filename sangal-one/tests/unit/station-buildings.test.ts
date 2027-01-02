import { MeshStandardMaterial, type Material } from 'three';
import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/station.json' with { type: 'json' };
import { station } from '../../src/content/schemas/station';
import type { Position } from '../../src/shared/geometry';
import type { CityBatch } from '../../src/world/building-kit/city-batch';
import type { Size } from '../../src/world/building-kit/shape-builder';
import { drawArrivalHall } from '../../src/world/places/station/arrival-hall';
import { canWrite, drawRaisedLetters, textLength } from '../../src/world/places/station/raised-letters';
import { drawRoughStones } from '../../src/world/places/station/rough-stones';
import type { StationLook } from '../../src/world/places/station/station-look';
import { StationSite, type StationTile } from '../../src/world/places/station/station-site';
import { TrackGrid } from '../../src/world/places/station/track-grid';
import { WallPlane } from '../../src/world/places/station/wall-plane';

const place = station.parse(content);

interface Part {
  kind: string;
  at: Position;
  size: Size;
}

/** Notes what is drawn, details included */
function record(draw: (site: StationSite) => void) {
  const parts: Part[] = [];
  const faces: { material: Material; corners: readonly Position[] }[] = [];
  const batch = {
    part: (kind: string, at: Position, size: Size) => parts.push({ kind, at, size }),
    quad: (material: Material, corners: readonly Position[]) => faces.push({ material, corners }),
  } as unknown as CityBatch;
  const tile = { x0: -600, z0: 0, trunks: [], solids: [] } as unknown as StationTile;
  const grid = new TrackGrid(place.axes, place.openings);
  const site = new StationSite(
    { tile, grid, batch },
    () => 0.5,
    () => 0,
  );
  draw(site);
  site.details.forEach((detail) => {
    detail();
  });
  return { parts, faces };
}

/** A wall along x that looks to +z, so that x is along, y up and z out */
const WALL = [-10, 0, 10, 0];

describe('the rough stones at the base', () => {
  const door = { along: 3, half: 1.2, bottom: 0, top: 3 };
  const arch = { along: -4, half: 1.5, bottom: 0.5, top: 5, arch: 1.5 };
  const { parts } = record((site) => {
    drawRoughStones(new WallPlane(site, WALL), { bottom: 0, top: 5, rows: 8, color: 0x999999, out: 0 }, [
      door,
      arch,
    ]);
  });
  const rows = new Map<number, [number, number][]>();
  for (const { at, size } of parts) {
    const row = rows.get(at[1]) ?? [];
    rows.set(at[1], [...row, [at[0] - size[0] / 2, at[0] + size[0] / 2]]);
  }

  it('stand in rows without overlap', () => {
    expect(rows.size).toBe(8);
    for (const row of rows.values()) {
      row.sort((one, other) => one[0] - other[0]);
      row.slice(1).forEach(([from], i) => {
        expect(from).toBeGreaterThan(row[i]?.[1] ?? 99);
      });
    }
  });

  it('leave doors and arches free', () => {
    for (const [y, row] of rows)
      for (const [from, to] of row) {
        if (y < 2.7) expect(from > door.along + door.half || to < door.along - door.half).toBe(true);
        if (y > 1 && y < 3.2) expect(from > arch.along + arch.half || to < arch.along - arch.half).toBe(true);
      }
  });

  it('close up above the shoulders of an arch', () => {
    const widest = Math.max(
      ...parts.filter(({ at }) => at[1] > 4.5).map(({ at }) => (at[0] < -4 ? at[0] : -9)),
    );
    expect(widest).toBeGreaterThan(-5.9);
  });

  it('stand out of the wall, each one a little different', () => {
    const fronts = parts.map(({ at, size }) => at[2] + size[2] / 2);
    expect(Math.min(...fronts)).toBeGreaterThan(0.06);
    expect(new Set(fronts.map((front) => front.toFixed(3))).size).toBeGreaterThan(20);
  });
});

describe('the raised letters', () => {
  it('can write every label', () => {
    expect(canWrite(place.labels.operator)).toBe(true);
    expect(canWrite(place.labels.townHall)).toBe(true);
    expect(canWrite('ZOO')).toBe(false);
  });

  it('run from left to right within their length', () => {
    const { parts } = record((site) => {
      drawRaisedLetters(new WallPlane(site, WALL), 'SBB', [0, 3, 0], { height: 1, color: 0 });
    });
    const half = textLength('SBB', 1) / 2 + 0.001;
    for (const { at, size } of parts) {
      expect(Math.abs(at[0]) + size[0] / 2).toBeLessThanOrEqual(half);
      expect(Math.abs(at[1] - 3) + size[1] / 2).toBeLessThanOrEqual(0.501);
    }
  });
});

describe('a window', () => {
  it('lies behind its frame by the reveal', () => {
    const { parts } = record((site) => {
      new WallPlane(site, WALL, undefined, 0.2).window({ along: 0, y: 3, width: 1, height: 2 }, 0xffffff, {
        out: 0,
      });
    });
    const glass = parts.find(({ kind }) => kind === 'pane');
    const jamb = parts.find(({ kind, size }) => kind === 'trim' && size[0] === 0.18);
    expect((jamb?.at[2] ?? 0) + (jamb?.size[2] ?? 0) / 2 - (glass?.at[2] ?? 9)).toBeGreaterThan(0.2);
  });
});

describe('the glass cube', () => {
  const [frostedGlass, clock, plain] = [0, 1, 2].map(() => new MeshStandardMaterial());
  const look = {
    place,
    materials: { frostedGlass, binaryClock: { material: clock }, stationName: plain, departures: plain },
  } as unknown as StationLook;
  const { faces } = record((site) => {
    drawArrivalHall(site, look);
  });
  const grid = new TrackGrid(place.axes, place.openings);
  const acrossOf = (corners: readonly Position[]): number[] =>
    corners.map(([x, , z]) => grid.trackSpot(x, z)[1]);

  it('has five rows of panels on all four sides', () => {
    const panels = faces.filter(
      ({ material, corners }) => material === frostedGlass && corners[0]?.[1] !== corners[2]?.[1],
    );
    expect(panels).toHaveLength(5 * (11 + 10) * 2);
  });

  it('shows the clock in front of the panels', () => {
    const marks = faces.find(({ material }) => material === clock);
    const nearest = Math.min(
      ...faces
        .filter(({ material }) => material === frostedGlass)
        .flatMap(({ corners }) => acrossOf(corners)),
    );
    expect(Math.max(...acrossOf(marks?.corners ?? []))).toBeLessThan(nearest);
  });
});
