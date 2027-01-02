// Roof over a platform: boards on steel beams, joists, gutter with pipes and lamps
import type { Position } from '../../../shared/geometry';
import { platformTop } from './platform-slab-view';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { drawSteelColumn } from './steel-column';

const ZINC = 0x8b9092;
const LAMP = 0xf8f5e6;
const ROOF_M = 0.16;
/** Space between two joists */
const JOIST_M = 1.9;

export interface PlatformRoof {
  from: number;
  to: number;
  /** Across the tracks: both sides, with their heights above the platform */
  near: number;
  far: number;
  height: { near: number; far: number };
  color: number;
  /** Length of a piece, with a main beam at its start */
  section: number;
  /** Across the tracks: where the height of the platform is taken, and the lamps */
  level: number;
  lamps: readonly number[];
  hasGutter?: boolean;
  columns?: { from: number; to: number; step: number; across: number; width: number; hasPipe?: boolean };
}

type At = (along: number, across: number, below?: number) => Position;

interface Section extends PlatformRoof {
  at: At;
}

/** The roof follows the platform below it */
function heightsOver(site: StationSite, look: StationLook, roof: PlatformRoof): At {
  const { from, to, near, far, height, level } = roof;
  const start = platformTop(site, look, [from, level]);
  const end = platformTop(site, look, [to, level]);
  return (along, across, below = 0) => {
    const floor = start + ((end - start) * (along - from)) / (to - from);
    const up = height.near + ((height.far - height.near) * (across - near)) / (far - near);
    return site.grid.position(along, across, floor + up - below);
  };
}

function drawBoards(site: StationSite, look: StationLook, section: Section): void {
  const { from, to, near, far, at, color } = section;
  const { hallRoof, roofBoards } = look.materials;
  for (const [material, below, repeat] of [
    [hallRoof, 0, 3],
    [roofBoards, ROOF_M, Math.max(1, Math.round((far - near) / 1.6))],
  ] as const)
    site.quad(
      material,
      [at(from, near, below), at(to, near, below), at(to, far, below), at(from, far, below)],
      (to - from) / 2,
      repeat,
    );
  for (const across of [near, far]) site.rod(at(from, across, 0.1), at(to, across, 0.1), 0.24, color);
  site.rod(at(from, near, 0.34), at(from, far, 0.34), 0.2, color);
}

function drawDetails(site: StationSite, section: Section): void {
  const { from, to, near, far, at, color, lamps, hasGutter } = section;
  const { turn } = site.grid;
  for (let across = near + JOIST_M; across < far - 0.5; across += JOIST_M)
    site.rod(at(from, across, 0.24), at(to, across, 0.24), 0.11, color);
  const middle = (from + to) / 2;
  if (hasGutter) site.rod(at(from, far + 0.19, 0.12), at(to, far + 0.19, 0.12), 0.15, ZINC);
  for (const across of lamps) {
    site.part('stBox', at(middle, across, 0.42), [1.9, 0.07, 0.2], turn, ZINC);
    site.part('stBox', at(middle, across, 0.465), [1.8, 0.03, 0.15], turn, LAMP);
    for (const aside of [-0.7, 0.7])
      site.rod(at(middle + aside, across, 0.2), at(middle + aside, across, 0.4), 0.025, ZINC);
  }
}

function drawColumns(site: StationSite, look: StationLook, roof: PlatformRoof): void {
  const { columns, near, far, height, color } = roof;
  if (!columns) return;
  const { across, width, hasPipe } = columns;
  const up = height.near + ((height.far - height.near) * (across - near)) / (far - near);
  for (let along = columns.from; along < columns.to; along += columns.step) {
    const floor = platformTop(site, look, [along, across]);
    const top = floor + up - 0.1;
    drawSteelColumn(site, { along, across, floor, top, width, color });
    if (!hasPipe) continue;
    site.later(() => {
      const pipe = (y: number): Position => site.grid.position(along + 0.22, across + 0.12, y);
      site.rod(pipe(floor), pipe(top), 0.09, ZINC);
    });
  }
}

export function drawPlatformRoof(site: StationSite, look: StationLook, roof: PlatformRoof): void {
  for (let from = roof.from; from < roof.to; from += roof.section) {
    const to = Math.min(from + roof.section, roof.to);
    if (!site.isMine(...site.grid.spot((from + to) / 2, (roof.near + roof.far) / 2))) continue;
    const piece = { ...roof, from, to };
    const section = { ...piece, at: heightsOver(site, look, piece) };
    drawBoards(site, look, section);
    site.later(() => {
      drawDetails(site, section);
    });
  }
  drawColumns(site, look, roof);
}
