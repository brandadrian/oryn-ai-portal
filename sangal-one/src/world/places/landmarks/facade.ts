import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { ColoredFaces } from '../place-kit/colored-faces';
import type { PlaceWall, Size } from '../place-kit/place-wall';

/** Along the wall from its middle, height, out in front of it */
export type Spot = readonly [along: number, y: number, out: number];

/** Where what is drawn goes */
export interface Pens {
  batch: CityBatch;
  faces: ColoredFaces;
}

export interface Skin {
  material: Material;
  color: number;
  /** How far in front of the wall */
  out?: number;
  /** Metres per picture */
  across?: number;
  up?: number;
}

interface Change {
  shift?: number;
  eave?: number;
  length?: number;
}

/** A wall of a measured house as the landmarks draw on it, optionally moved out, lower or narrower */
export class Facade {
  readonly length: number;
  readonly eave: number;
  readonly wall: PlaceWall;
  readonly pens: Pens;
  readonly #shift: number;

  constructor(
    wall: PlaceWall,
    pens: Pens,
    { shift = 0, eave = wall.eave, length = wall.length }: Change = {},
  ) {
    this.wall = wall;
    this.pens = pens;
    this.#shift = shift;
    this.eave = eave;
    this.length = length;
  }

  get base(): number {
    return this.wall.base;
  }

  /** Further out, for walls whose measured face stands in front of the line */
  shifted(by: number): Facade {
    return new Facade(this.wall, this.pens, {
      shift: this.#shift + by,
      eave: this.eave,
      length: this.length,
    });
  }

  /** The same wall up to a lower eave */
  lowered(eave: number): Facade {
    return new Facade(this.wall, this.pens, { shift: this.#shift, eave, length: this.length });
  }

  /** `up` from the foot of the wall */
  at(along: number, up: number, out = 0): Position {
    return this.wall.at(along, up, out + this.#shift);
  }

  /** Part of the facade kit, `up` from the foot of the wall */
  add(kind: string, [along, up, out]: Spot, size: Size, color?: number, tilt?: number): void {
    this.wall.part(this.pens.batch, kind, [along, up, out + this.#shift], size, { color, tilt });
  }

  /** Part of the facade kit at an absolute height */
  put(kind: string, [along, y, out]: Spot, size: Size, color?: number, tilt?: number): void {
    this.add(kind, [along, y - this.base, out], size, color, tilt);
  }

  /** Surface over the whole wall from height `low` to `high` */
  skin(
    [low, high]: readonly [number, number],
    { material, color, out = 0.05, across = 4, up = across }: Skin,
  ): void {
    if (!(high > low + 0.03)) return;
    const half = this.length / 2 + (out > 0.2 ? out : 0);
    this.wall.face(this.pens.faces, { material, color }, [-half, half], [low - this.base, high - this.base], {
      out: out + this.#shift,
      across,
      up,
    });
  }

  /** Cornice around the wall */
  cornice(y: number, height: number, depth: number, color: number): void {
    this.put('part', [0, y, depth / 2 - 0.02], [this.length + depth * 0.9, height, depth], color);
  }

  /** Calls `draw` for the middle of each of the equal fields, about `step` wide */
  row(step: number, draw: (middle: number, index: number, width: number) => void, margin = 0): void {
    const count = Math.max(1, Math.round((this.length - margin) / step));
    const width = (this.length - margin) / count;
    for (let i = 0; i < count; i++) draw((i + 0.5) * width - (this.length - margin) / 2, i, width);
  }
}

export interface Ribbon {
  color?: number;
  /** Distance of the mullions */
  fieldM?: number;
  middle?: number;
  mullion?: number;
}

/** Ribbon window: dark niche with mullions */
export function ribbonWindow(
  facade: Facade,
  y: number,
  [width, height]: readonly [number, number],
  { color = 0x5f7480, fieldM = 2.2, middle = 0, mullion = 0x34383a }: Ribbon = {},
): void {
  facade.put('pane', [middle, y, 0.09], [width, height, 1], color);
  const count = Math.max(1, Math.round(width / fieldM));
  for (let i = 0; i <= count; i++)
    facade.put('part', [middle - width / 2 + (i * width) / count, y, 0.12], [0.12, height, 0.14], mullion);
  facade.put('part', [middle, y - height / 2 - 0.06, 0.16], [width + 0.2, 0.14, 0.26], mullion);
}
