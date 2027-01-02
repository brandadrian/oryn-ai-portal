import type { Material, MeshStandardMaterial } from 'three';
import { createPlacedSurface, createSurface } from '../../../rendering/materials';
import type { PlaceTools } from '../../../building-kit/place-tools';
import type { HouseWall } from './house-wall';

export interface Gable {
  along: number;
  width: number;
  height: number;
  color: number;
  /** Timber framing, none if left out */
  beam?: number | null;
  windows?: number;
}

const OVERHANG_M = 0.35;
/** Depth of the gable house into the roof and out of the wall */
const BACK_M = -3.4;
const FRONT_M = 0.3;

/** Small gable houses on the roofs, with their own tiles and walls by colour */
export class Gables {
  readonly #tiles: MeshStandardMaterial;
  readonly #walls = new Map<number, Material>();

  constructor(tools: PlaceTools) {
    this.#tiles = createSurface(tools.surfaces.roof.map, 0xb77c62);
    this.#tiles.userData.placed = true;
  }

  /** Gable house on the roof, with timber framing if it has beams */
  draw(wall: HouseWall, gable: Gable): void {
    const { along, width, height, color } = gable;
    const y = wall.height - 0.1;
    const rise = width * 0.48;
    const top = y + height;
    wall.add(
      'part',
      [along, y + height / 2, (BACK_M + FRONT_M) / 2],
      [width, height, FRONT_M - BACK_M],
      color,
    );
    let front = this.#walls.get(color);
    if (!front) {
      front = createPlacedSurface(null, color);
      this.#walls.set(color, front);
    }
    const point = (left: number, up: number) => wall.frame.at(left, up, FRONT_M);
    wall.frame.batch.triangle(
      front,
      [point(along - width / 2, top), point(along + width / 2, top), point(along, top + rise)],
      [0, 0, 1, 0, 0.5, 1],
    );
    this.#drawRoof(wall, gable, [top, rise]);
    if (gable.beam) drawFraming(wall, gable, [y, top, rise], gable.beam);
    drawWindows(wall, gable, y);
  }

  #drawRoof(wall: HouseWall, { along, width, beam }: Gable, [top, rise]: readonly [number, number]): void {
    const point = (left: number, up: number, out: number) => wall.frame.at(left, up, out);
    for (const side of [-1, 1]) {
      const eave = point(
        along + side * (width / 2 + OVERHANG_M),
        top - OVERHANG_M * 0.96,
        FRONT_M + OVERHANG_M,
      );
      const ridge = point(along, top + rise, FRONT_M + OVERHANG_M);
      const ridgeBack = point(along, top + rise, BACK_M);
      const eaveBack = point(along + side * (width / 2 + OVERHANG_M), top - OVERHANG_M * 0.96, BACK_M);
      wall.frame.batch.quad(this.#tiles, [eave, ridge, ridgeBack, eaveBack], 2, 1.5);
      wall.frame.batch.quad(this.#tiles, [eave, eaveBack, ridgeBack, ridge], 2, 1.5);
      wall.add(
        'part',
        [
          along + side * (width / 4 + OVERHANG_M / 2),
          top + rise / 2 - OVERHANG_M * 0.48 - 0.1,
          FRONT_M + OVERHANG_M + 0.02,
        ],
        [Math.hypot(width / 2 + OVERHANG_M, rise + OVERHANG_M * 0.96), 0.16, 0.1],
        beam ?? 0x5a4c40,
        -side * Math.atan2(rise + OVERHANG_M * 0.96, width / 2 + OVERHANG_M),
      );
    }
  }
}

function drawFraming(
  wall: HouseWall,
  { along, width, height }: Gable,
  [bottom, peak, slope]: readonly [number, number, number],
  beam: number,
): void {
  for (let index = 0; index <= 4; index++)
    wall.add(
      'part',
      [along + (index / 4 - 0.5) * (width - 0.16), bottom + height / 2, FRONT_M + 0.05],
      [0.14, height, 0.08],
      beam,
    );
  for (const level of [0.05, height * 0.3, height - 0.05])
    wall.add('part', [along, bottom + level, FRONT_M + 0.06], [width, 0.15, 0.09], beam);
  for (const side of [-1, 1])
    wall.add(
      'part',
      [along + side * width * 0.3, bottom + height * 0.62, FRONT_M + 0.05],
      [0.12, height * 0.66, 0.08],
      beam,
      side * 0.45,
    );
  wall.add('part', [along, peak + slope * 0.35, FRONT_M + 0.05], [0.13, slope * 0.7, 0.08], beam);
}

function drawWindows(wall: HouseWall, { along, height, beam, windows = 1 }: Gable, y: number): void {
  for (let index = 0; index < windows; index++) {
    const middle = along + (index - (windows - 1) / 2) * 1;
    wall.add('curtain', [middle, y + height * 0.62, FRONT_M + 0.09], [0.8, height * 0.52, 1]);
    wall.add('frame', [middle, y + height * 0.62, FRONT_M + 0.06], [0.8, height * 0.52, 1], beam ?? 0xcfc8b8);
    wall.add('sash', [middle, y + height * 0.62, FRONT_M + 0.07], [0.8, height * 0.52, 1]);
  }
}
