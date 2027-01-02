import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../city-batch';
import { WHOLE_PICTURE, type UvCorners } from '../face-batch';
import type { Size } from '../shape-builder';
import type { Span, WallSurface } from './wall-surface';

/** Place on a front: metres to the right, above the foot and towards the street */
export type WallSpot = readonly [along: number, up: number, out: number];

/** Body on a front. `out` is its back and its face. */
export interface Block {
  along: Span;
  up: Span;
  out: Span;
}

/** Hole in a wall with reveals of this depth */
export interface Opening {
  along: Span;
  up: Span;
  depth: number;
}

type Spots = readonly [WallSpot, WallSpot, WallSpot, WallSpot];

/** Metres that the picture of the stone shows, unless the front says something else */
const PICTURE_M = 4;

const isInside = (value: number, [from, to]: Span): boolean => value > from && value < to;

const sortedCuts = (values: readonly number[]): number[] =>
  [...new Set(values)].sort((first, second) => first - second);

const pairsOf = (cuts: readonly number[]): Span[] =>
  cuts.slice(1).map((cut, index): Span => [cuts[index] ?? cut, cut]);

/** Lays faces of one material on a front. */
export class Mason {
  readonly batch: CityBatch;
  readonly surface: WallSurface;
  readonly #material: Material;
  readonly #pictureWidth: number;

  constructor(batch: CityBatch, surface: WallSurface, material: Material, pictureWidth = PICTURE_M) {
    this.batch = batch;
    this.surface = surface;
    this.#material = material;
    this.#pictureWidth = pictureWidth;
  }

  /** The same front with another material or for other details */
  with(material: Material, batch = this.batch): Mason {
    return new Mason(batch, this.surface, material, this.#pictureWidth);
  }

  /** Any face, its corners in order. The picture follows the wall, or the depth where a face stands across it. */
  quad(spots: Spots): void {
    const [first, , third] = spots;
    const isAcross = Math.abs(first[0] - third[0]) < 1e-6;
    const isLevel = spots.every(([, up]) => up === first[1]);
    const pictureOf = ([along, up, out]: WallSpot) =>
      [(isAcross ? out : along) / this.#pictureWidth, (isLevel ? out : up) / this.#pictureWidth] as const;
    const [, second, , fourth] = spots;
    this.#add(spots, [pictureOf(first), pictureOf(second), pictureOf(third), pictureOf(fourth)]);
  }

  #add(spots: Spots, pictures: UvCorners): void {
    const [first, second, third, fourth] = spots;
    const [firstPicture, secondPicture, thirdPicture, fourthPicture] = pictures;
    const at = (spot: WallSpot): Position => this.surface.at(...spot);
    this.batch.triangle(
      this.#material,
      [at(first), at(second), at(third)],
      [...firstPicture, ...secondPicture, ...thirdPicture],
    );
    this.batch.triangle(
      this.#material,
      [at(first), at(third), at(fourth)],
      [...firstPicture, ...thirdPicture, ...fourthPicture],
    );
  }

  /** Upright face along the front. With two distances it runs from the first to the second. */
  face(along: Span, [bottom, top]: Span, out: number, endOut = out): void {
    const share = (place: number): number => (place - along[0]) / (along[1] - along[0]);
    const outAt = (place: number): number => out + (endOut - out) * share(place);
    for (const [left, right] of pairsOf(this.surface.bendsOf(along)))
      this.quad([
        [left, bottom, outAt(left)],
        [right, bottom, outAt(right)],
        [right, top, outAt(right)],
        [left, top, outAt(left)],
      ]);
  }

  /** Face that shows its picture once */
  picture(along: Span, [bottom, top]: Span, out: number): void {
    const share = (place: number): number => (place - along[0]) / (along[1] - along[0]);
    for (const [left, right] of pairsOf(this.surface.bendsOf(along)))
      this.#add(
        [
          [left, bottom, out],
          [right, bottom, out],
          [right, top, out],
          [left, top, out],
        ],
        [
          [share(left), 0],
          [share(right), 0],
          [share(right), 1],
          [share(left), 1],
        ],
      );
  }

  /** Face across the front that shows its picture once, from the first to the second distance */
  across(along: number, [bottom, top]: Span, [start, end]: Span): void {
    this.#add(
      [
        [along, bottom, start],
        [along, bottom, end],
        [along, top, end],
        [along, top, start],
      ],
      WHOLE_PICTURE,
    );
  }

  /** Level face such as a sill. With two heights it slopes from the back to the front. */
  ledge(along: Span, up: number, [back, front]: Span, frontUp = up): void {
    for (const [left, right] of pairsOf(this.surface.bendsOf(along)))
      this.quad([
        [left, frontUp, front],
        [right, frontUp, front],
        [right, up, back],
        [left, up, back],
      ]);
  }

  /** Upright face across the front */
  cheek(along: number, [bottom, top]: Span, [back, front]: Span): void {
    this.quad([
      [along, bottom, back],
      [along, bottom, front],
      [along, top, front],
      [along, top, back],
    ]);
  }

  /** Body without its back */
  block({ along, up, out }: Block): void {
    this.face(along, up, out[1]);
    for (const end of along) this.cheek(end, up, out);
    for (const height of up) this.ledge(along, height, out);
  }

  /** Wall with holes and their reveals. What closes a hole at its back is drawn separately. */
  wall(along: Span, up: Span, openings: readonly Opening[]): void {
    const columns = pairsOf(sortedCuts([...along, ...openings.flatMap((opening) => opening.along)]));
    const rows = pairsOf(sortedCuts([...up, ...openings.flatMap((opening) => opening.up)]));
    for (const column of columns)
      for (const row of rows) {
        const [middle, height] = [(column[0] + column[1]) / 2, (row[0] + row[1]) / 2];
        const isOpen = openings.some((hole) => isInside(middle, hole.along) && isInside(height, hole.up));
        if (!isOpen) this.face(column, row, 0);
      }
    for (const opening of openings) this.#reveals(opening);
  }

  #reveals({ along, up, depth }: Opening): void {
    for (const end of along) this.cheek(end, up, [-depth, 0]);
    for (const height of up) this.ledge(along, height, [-depth, 0]);
  }

  /** Raised pointed stone */
  lozenge([along, up, out]: WallSpot, [width, height]: readonly [number, number], rise: number): void {
    const tip: WallSpot = [along, up, out + rise];
    const corners: WallSpot[] = [
      [along - width / 2, up, out],
      [along, up - height / 2, out],
      [along + width / 2, up, out],
      [along, up + height / 2, out],
    ];
    for (const [index, corner] of corners.entries()) {
      const next = corners[(index + 1) % corners.length] ?? corner;
      this.quad([corner, next, tip, tip]);
    }
  }

  /** Part of the facade kit, flat on the front. `out` is the face of a box. */
  part(kind: string, [along, up, out]: WallSpot, size: Size, color: number): void {
    // Boxes are placed by their middle, panes have no thickness
    const middle = kind === 'part' || kind === 'trim' ? out - size[2] / 2 : out;
    this.batch.part(kind, this.surface.at(along, up, middle), size, this.surface.turnAt(along), color);
  }
}
