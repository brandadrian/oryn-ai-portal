import type { Material } from 'three';
import type { CentreContent } from '../../../content/schemas/centre';
import type { CityBatch } from '../../building-kit/city-batch';
import { WallFrame, colorNumber } from '../../building-kit/wall-frame';
import { HIDDEN_WALL, wallsOfHouse, type MeasuredTile } from '../measured-tile';

const WHITE = 0xf4f5f4;
const CONGRESS_MIN_HEIGHT_M = 9;
const CONGRESS_BAY_M = 2.7;
const SCHOOL_BAY_M = 4.8;
const SCHOOL_FLOORS = 5;
const CONCRETE = 0xb9b7b0;

/** Congress house: white pilasters and floor bands */
export function drawCongressFronts(
  batch: CityBatch,
  tile: MeasuredTile,
  { congress, sign }: { congress: CentreContent['congress']; sign: Material },
): void {
  for (const wall of wallsOfHouse(tile, congress.houseId)) {
    const frame = new WallFrame(batch, wall);
    const { length, height } = frame;
    if (wall.flags & HIDDEN_WALL || height < CONGRESS_MIN_HEIGHT_M || length < 1) continue;
    const bays = Math.max(1, Math.round(length / CONGRESS_BAY_M));
    for (let i = 0; i <= bays; i++)
      frame.part('part', [(i * length) / bays - length / 2, height / 2, 0.3], [0.28, height, 0.4], WHITE);
    for (let floor = 1; floor < 5; floor++)
      frame.part('part', [0, (floor * height) / 5, 0.26], [length + 0.1, 0.45, 0.36], 0xe6e8e7);
    frame.part('part', [0, height, 0.5], [length + 0.3, 0.5, 0.7], WHITE);
    frame.part('part', [0, 1.2, 0.05], [length, 2.6, 0.1], 0x50585c);
    if (Math.abs(length - congress.signedWallLength) < 0.1) frame.face(sign, [-4, 4], [4.3, 5.1], 0.5);
  }
}

/** Kantonsschule, new building: slate, light concrete bands, coloured walls in the open ground floor */
export function drawSchoolFronts(
  batch: CityBatch,
  tile: MeasuredTile,
  school: CentreContent['school'],
): void {
  const accent = colorNumber(school.accent);
  for (const wall of wallsOfHouse(tile, school.houseId)) {
    const frame = new WallFrame(batch, wall);
    const { length, height } = frame;
    if (wall.flags & HIDDEN_WALL || length < 1) continue;
    for (let floor = 1; floor <= SCHOOL_FLOORS; floor++)
      frame.part(
        'part',
        [0, (floor * height) / SCHOOL_FLOORS - 0.1, 0.16],
        [length + 0.1, 0.42, 0.24],
        CONCRETE,
      );
    const bays = Math.round(length / SCHOOL_BAY_M);
    for (let i = 0; i < bays; i++)
      frame.part(
        'part',
        [((i + 0.5) * length) / bays - length / 2, 1.7, 0.12],
        [(length / bays) * 0.55, 3.2, 0.16],
        i % 3 === 1 ? accent : 0x8f9496,
      );
    for (let i = 0; i <= bays; i++)
      frame.part('part', [(i * length) / bays - length / 2, 1.8, 0.35], [0.4, 3.6, 0.4], CONCRETE);
  }
}
