import type { BufferGeometry, Material } from 'three';
import type { FacadeLook } from '../../../../content/schemas/facades';
import type { Opening } from '../../../../domain/city/front-openings';
import type { Position } from '../../../../shared/geometry';
import { createRandomFor, type Random } from '../../../../shared/random';
import type { Size } from '../../../building-kit/shape-builder';
import { MarketFace, type FaceLine, type FacePlace, type Step } from './market-face';
import { drawSign, type PhotoKit, type SignText } from './photo-kit';

/** Places of the photo in pixels: left, right, foot and eave */
export type Photo = readonly [left: number, right: number, foot: number, eave: number];
export interface FrontPlan {
  line: FaceLine;
  /** Height of the foot and of the eave in metres */
  base: number;
  eave: number;
  photo: Photo;
  step?: Step;
  /** Name of its look in content/facades.json */
  look?: string;
}
/** From and to, both in pixels of the photo */
export type Pixels = readonly [from: number, to: number];
export interface ShopLook {
  mullions?: number;
  color?: number;
  out?: number;
}

/** A front drawn after a photo: places are given in pixels of the photo */
export class PhotoFront {
  readonly kit: PhotoKit;
  readonly line: FaceLine;
  readonly face: MarketFace;
  readonly length: number;
  /** Height from the foot to the eave */
  readonly height: number;
  /** Metres per pixel, across and up */
  readonly scale: readonly [number, number];
  /** Plaster, stains and lit windows. A front without it stays clean */
  readonly look: FacadeLook | undefined;
  /** Own sequence, so that the look does not change any other house */
  readonly random: Random;
  /** Windows drawn so far, row by row */
  readonly rows: Opening[][] = [];
  readonly #photo: Photo;
  readonly #step: Step | undefined;

  constructor(kit: PhotoKit, { line, base, eave, photo, step, look }: FrontPlan) {
    const [left, right, foot, top] = photo;
    this.kit = kit;
    this.line = line;
    this.face = new MarketFace(kit.site, line, base, 'platz', step);
    this.length = this.face.length;
    this.height = eave - base;
    this.scale = [this.length / (right - left), this.height / (foot - top)];
    this.look = look ? kit.facades?.houses[look] : undefined;
    this.random = createRandomFor(line[0] * 10);
    this.#photo = photo;
    this.#step = step;
    kit.fronts.push(line);
  }

  /** Is there light behind the next window? */
  isNextLit(): boolean {
    return this.look !== undefined && this.random() < this.look.lit;
  }

  /** Metres to the right of the middle for a pixel across */
  across(pixel: number): number {
    const [left, right] = this.#photo;
    return (pixel - (left + right) / 2) * this.scale[0];
  }

  /** Metres above the foot for a pixel down */
  up(pixel: number): number {
    return (this.#photo[2] - pixel) * this.scale[1];
  }

  at(along: number, up: number, out = 0): Position {
    return this.face.at(along, up, out);
  }

  part(place: FacePlace, size: Size, color?: number, tilt?: number, kind?: string): void {
    this.face.part(place, size, color, tilt, kind);
  }

  lump(
    body: BufferGeometry,
    place: FacePlace,
    size: Size,
    color: number,
    turn?: readonly [number?, number?],
  ): void {
    this.face.lump(body, place, size, color, turn);
  }

  sheet(shape: BufferGeometry, material: Material, place: FacePlace): void {
    this.face.sheet(shape, material, place);
  }

  /** Box from the wall to `out`; `pixels` are left and right, `rows` top and bottom */
  box([left, right]: Pixels, [top, bottom]: Pixels, out: number, color: number, from = 0): void {
    const height = (bottom - top) * this.scale[1];
    for (const [start, end] of this.#pieces(this.across(left), this.across(right)))
      this.part(
        [(start + end) / 2, this.up((top + bottom) / 2), from + (out - from) / 2],
        [end - start, height, out - from],
        color,
      );
  }

  /** Cornice over the whole width */
  band([top, bottom]: Pixels, out: number, color: number): void {
    const half = this.length / 2 + (out > 0.2 ? 0.05 : 0);
    const height = (bottom - top) * this.scale[1];
    for (const [start, end] of this.#pieces(-half, half))
      this.part([(start + end) / 2, this.up((top + bottom) / 2), out / 2], [end - start, height, out], color);
  }

  /** Shop window with a frame, `look` is the picture in the window */
  shop(
    columns: Pixels,
    rows: Pixels,
    look: number,
    { mullions = 1, color = 0x2b2d2e, out = 0.11 }: ShopLook = {},
  ): void {
    const [left, right] = [this.across(columns[0]), this.across(columns[1])];
    const [low, high] = [this.up(rows[1]), this.up(rows[0])];
    const glass = this.kit.site.tools.kit.materials.shopWindows[look];
    if (glass)
      this.face.quad(glass, [left, right], [low, high], out, [Math.max(0.4, (right - left) / 3.2), 1]);
    this.part([(left + right) / 2, high, out + 0.02], [right - left + 0.1, 0.1, 0.1], color);
    this.part([(left + right) / 2, low, out + 0.02], [right - left + 0.1, 0.1, 0.1], color);
    for (let i = 0; i <= mullions; i++)
      this.part(
        [left + ((right - left) * i) / mullions, (low + high) / 2, out + 0.02],
        [0.08, high - low, 0.1],
        color,
      );
  }

  /** Lettering at a pixel */
  sign(text: SignText, [column, row]: Pixels, height: number, out?: number): void {
    drawSign(this.kit, this.face, text, [this.across(column), this.up(row), out], height);
  }

  /** Cuts a stretch where the wall steps forward */
  #pieces(left: number, right: number): [number, number][] {
    const step = this.#step;
    if (!step) return [[left, right]];
    const pieces: [number, number][] = [
      [left, Math.min(right, step[0] - 0.01)],
      [Math.max(left, step[0]), Math.min(right, step[1])],
      [Math.max(left, step[1] + 0.01), right],
    ];
    return pieces.filter(([start, end]) => end > start);
  }
}
