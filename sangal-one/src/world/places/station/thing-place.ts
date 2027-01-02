import type { Position } from '../../../shared/geometry';
import type { PicturePart } from './platform-pictures';
import { pictureFace, platformTop } from './platform-slab-view';
import { holdSign } from './sign-support';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

type Size = [number, number, number];

/** Draws one thing around its middle on the floor: aside along the tracks, up, out to its front */
export class ThingPlace {
  readonly look: StationLook;
  readonly #site: StationSite;
  readonly #at: readonly [number, number];
  readonly #floor: number;
  /** -1 if the thing is turned around */
  readonly #turned: 1 | -1;

  constructor(
    site: StationSite,
    look: StationLook,
    { at, turned }: { at: readonly [number, number]; turned?: boolean | undefined },
  ) {
    this.look = look;
    this.#site = site;
    this.#at = at;
    this.#turned = turned ? -1 : 1;
    this.#floor = platformTop(site, look, at);
  }

  spot(aside: number, up: number, out: number): Position {
    const [along, across] = this.#at;
    return this.#site.grid.position(
      along + this.#turned * aside,
      across + this.#turned * out,
      this.#floor + up,
    );
  }

  /** Holds what hangs here, `up` is where it is fixed */
  hold(up: number): void {
    holdSign(this.#site, this.look, this.#at, { top: this.#floor + up });
  }

  box(at: Position, size: Size, color: number, tilt = 0): void {
    const { turn } = this.#site.grid;
    this.#site.part('stBox', this.spot(...at), size, tilt ? [turn, this.#turned * tilt] : turn, color);
  }

  /** Upright cylinder: middle, then width and height */
  cylinder(at: Position, [width, height]: readonly [number, number], color: number): void {
    this.#site.part('stCyl', this.spot(...at), [width, height, width], 0, color);
  }

  /** Upright face: middle, width, height. `side` 1 looks to the tracks, -1 to the building */
  face(
    material: StationLook['materials']['plain'],
    {
      at: [aside, up, out],
      width,
      height,
      side,
    }: { at: Position; width: number; height: number; side: 1 | -1 },
    part: PicturePart,
  ): void {
    const [half, tall] = [(side * width) / 2, height / 2];
    pictureFace(
      this.#site,
      material,
      [
        this.spot(aside + half, up - tall, out),
        this.spot(aside - half, up - tall, out),
        this.spot(aside - half, up + tall, out),
        this.spot(aside + half, up + tall, out),
      ],
      part,
    );
  }

  /** Upright face that looks along the tracks, to both sides of a hanging sign */
  faceAlong(material: StationLook['materials']['plain'], up: number, size: number, part: PicturePart): void {
    for (const side of [-1, 1]) {
      const at = (out: number, above: number): Position => this.spot(side * 0.045, up + above, side * out);
      const half = size / 2;
      pictureFace(
        this.#site,
        material,
        [at(-half, -half), at(half, -half), at(half, half), at(-half, half)],
        part,
      );
    }
  }
}
