import type { Object3D } from 'three';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { WallFrame } from '../../building-kit/wall-frame';
import type { MeasuredCity, MeasuredCityWall } from '../measured-walls';

/** What the houses around the square are drawn with */
export interface HouseSite {
  tools: PlaceTools;
  batch: CityBatch;
  city: MeasuredCity;
  /** Where the collected bodies of towers and lanterns go */
  scene: Object3D;
}

/** A measured wall as a frame to draw on */
export interface HouseWall {
  frame: WallFrame;
  base: number;
  eave: number;
  /** The wall stands on a lower part of the house */
  isRaised: boolean;
}

const RAISED = 8;
const SHAPE_UNITS = 50;
const NEAR_M = 40;
const NO_ROOF_M = -99;

export function readWall(batch: CityBatch, wall: MeasuredCityWall): HouseWall {
  const [x = 0, z = 0, toX = 0, toZ = 0, base = 0, eave = 0] = wall;
  return {
    frame: new WallFrame(batch, { from: { x, z }, to: { x: toX, z: toZ }, base, eave }),
    base,
    eave,
    isRaised: !!wall[RAISED],
  };
}

/** Highest point of the measured roofs at a place, -99 where there is none */
export function roofTopAt({ shapes, roofs }: MeasuredCity, x: number, z: number): number {
  const at = (index: number): number => (shapes[index] ?? 0) / SHAPE_UNITS;
  let top = NO_ROOF_M;
  for (let i = 0; i < roofs; i++) {
    const first = i * 9;
    const [ax, az] = [at(first), at(first + 2)];
    if (Math.abs(ax - x) > NEAR_M || Math.abs(az - z) > NEAR_M) continue;
    const [bx, bz, cx, cz] = [at(first + 3), at(first + 5), at(first + 6), at(first + 8)];
    const determinant = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(determinant) < 1e-6) continue;
    const share = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / determinant;
    const second = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / determinant;
    if (share >= 0 && second >= 0 && share + second <= 1)
      top = Math.max(
        top,
        (share * (shapes[first + 1] ?? 0) +
          second * (shapes[first + 4] ?? 0) +
          (1 - share - second) * (shapes[first + 7] ?? 0)) /
          SHAPE_UNITS,
      );
  }
  return top;
}

export interface WindowLook {
  stone?: number;
  sash?: number;
  hasHood?: boolean;
  /** Share of windows with a blind */
  blinds?: number;
}

/** Window of the facade kit: glass or curtain, frame, sash and maybe a hood and a blind */
export function drawWindow(
  frame: WallFrame,
  [along, up]: readonly [number, number],
  [width, height]: readonly [number, number],
  { stone = 0xd5d2c8, sash = 0xf4f2ea, hasHood = false, blinds = 0 }: WindowLook = {},
): void {
  const chance = Math.abs(along * 7 + up * 3) % 1;
  const glass = chance < 0.5 ? 0xffffff : 0xd6dade;
  frame.part(chance < 0.35 ? 'curtain' : 'pane', [along, up, 0.05], [width, height, 1], glass);
  frame.part('frame', [along, up, 0.03], [width, height, 1], stone);
  frame.part('sash', [along, up, 0.03], [width, height, 1], sash);
  frame.part('frameFar', [along, up, 0.05], [width, height, 1], stone);
  if (hasHood) frame.part('hood', [along, up + height / 2 + 0.13, 0.02], [width, 1, 1], stone);
  if (blinds > chance)
    frame.part('part', [along, up + height * 0.3, 0.07], [width * 0.96, height * 0.4, 0.05], 0xe6e4da);
}
