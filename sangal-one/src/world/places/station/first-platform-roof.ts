// Roof of platform 1 along the building: boards on steel beams, joists, gutter with pipes and lamps
import type { Position } from '../../../shared/geometry';
import { platformTop } from './platform-slab-view';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { drawSteelColumn } from './steel-column';

const GREEN = 0x5d6a62;
const ZINC = 0x8b9092;
const LAMP = 0xf8f5e6;
const SECTION_M = 5;
const FAR = 30.4;
/** Heights above the platform at the building and at the tracks */
const HEIGHT = { near: 5.1, far: 4.7 };
const ROOF_M = 0.16;
const COLUMNS_ACROSS = 29.8;
/** Where the height of the platform is taken for the roof above it */
const LEVEL_ACROSS = 29;

/** Two parts: in front of the hall, and beside it, where the building steps back */
const PARTS = [
  { from: -124, to: -3, near: 22.8 },
  { from: -3, to: 30, near: 20.5 },
] as const;

interface Section {
  from: number;
  to: number;
  near: number;
  at: (along: number, across: number, below?: number) => Position;
}

function createSection(
  site: StationSite,
  look: StationLook,
  [from, to, near]: readonly [number, number, number],
): Section {
  const [start, end] = [from, to].map((along) => platformTop(site, look, [along, LEVEL_ACROSS])) as [
    number,
    number,
  ];
  const at = (along: number, across: number, below = 0): Position => {
    const floor = start + ((end - start) * (along - from)) / (to - from);
    const height = HEIGHT.near + ((HEIGHT.far - HEIGHT.near) * (across - near)) / (FAR - near);
    return site.grid.position(along, across, floor + height - below);
  };
  return { from, to, near, at };
}

function drawBoards(site: StationSite, look: StationLook, { from, to, near, at }: Section): void {
  const { hallRoof, roofBoards } = look.materials;
  for (const [material, below, repeat] of [
    [hallRoof, 0, 3],
    [roofBoards, ROOF_M, 5],
  ] as const)
    site.quad(
      material,
      [at(from, near, below), at(to, near, below), at(to, FAR, below), at(from, FAR, below)],
      (to - from) / 2,
      repeat,
    );
  for (const across of [near, FAR]) site.rod(at(from, across, 0.1), at(to, across, 0.1), 0.24, GREEN);
  // Main beam from the building to the edge, one per section
  site.rod(at(from, near, 0.34), at(from, FAR, 0.34), 0.2, GREEN);
}

function drawDetails(site: StationSite, { from, to, near, at }: Section): void {
  const { turn } = site.grid;
  for (const across of [near + 1.9, near + 3.8, near + 5.7])
    site.rod(at(from, across, 0.24), at(to, across, 0.24), 0.11, GREEN);
  const middle = (from + to) / 2;
  site.rod(at(from, FAR + 0.19, 0.12), at(to, FAR + 0.19, 0.12), 0.15, ZINC);
  for (const across of [25, 28]) {
    site.part('stBox', at(middle, across, 0.42), [1.9, 0.07, 0.2], turn, ZINC);
    site.part('stBox', at(middle, across, 0.465), [1.8, 0.03, 0.15], turn, LAMP);
    for (const aside of [-0.7, 0.7])
      site.rod(at(middle + aside, across, 0.2), at(middle + aside, across, 0.4), 0.025, ZINC);
  }
}

function drawColumnsBesideHall(site: StationSite, look: StationLook): void {
  for (let along = 2; along < 30; along += 7) {
    const floor = platformTop(site, look, [along, COLUMNS_ACROSS]);
    const top = floor + HEIGHT.far - 0.1;
    drawSteelColumn(site, { along, across: COLUMNS_ACROSS, floor, top, width: 0.26, color: GREEN });
    site.later(() => {
      const pipe = (y: number): Position => site.grid.position(along + 0.22, COLUMNS_ACROSS + 0.12, y);
      site.rod(pipe(floor), pipe(top), 0.09, ZINC);
    });
  }
}

export function drawFirstRoof(site: StationSite, look: StationLook): void {
  for (const { from, to, near } of PARTS)
    for (let start = from; start < to; start += SECTION_M) {
      const end = Math.min(start + SECTION_M, to);
      const [x, z] = site.grid.spot((start + end) / 2, (near + FAR) / 2);
      if (!site.isMine(x, z)) continue;
      const section = createSection(site, look, [start, end, near]);
      drawBoards(site, look, section);
      site.later(() => {
        drawDetails(site, section);
      });
    }
  drawColumnsBesideHall(site, look);
}
