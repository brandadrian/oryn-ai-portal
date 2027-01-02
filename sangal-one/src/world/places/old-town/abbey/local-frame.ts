import type { Material } from 'three';
import type { Position } from '../../../../shared/geometry';
import type { CityBatch } from '../../../building-kit/city-batch';
import type { ShapedFaces } from './shaped-faces';

/** Metres to the right, height above sea level and metres out */
export type LocalPlace = readonly [along: number, up: number, out: number];
export type Size = readonly [width: number, height: number, depth: number];
/** Gives the place in the city for a place in a frame */
export type PlaceAt = (along: number, up: number, out: number) => Position;

/** Frame at a place of the city, turned: `along` to the right, `up` is the real height, `out` to the front. */
export class LocalFrame {
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly #batch: CityBatch;
  readonly #faces: ShapedFaces;

  constructor(batch: CityBatch, faces: ShapedFaces, [x, z, turn]: readonly [number, number, number]) {
    this.#batch = batch;
    this.#faces = faces;
    [this.x, this.z, this.turn] = [x, z, turn];
  }

  readonly at: PlaceAt = (along, up, out = 0) => [
    this.x + along * Math.cos(this.turn) + out * Math.sin(this.turn),
    up,
    this.z - along * Math.sin(this.turn) + out * Math.cos(this.turn),
  ];

  /** Part of the facade kit, lying on the plane of this frame */
  part(kind: string, [along, up, out]: LocalPlace, size: Size, color?: number, tilt?: number): void {
    this.#batch.part(kind, this.at(along, up, out), size, [this.turn, tilt ?? 0], color);
  }

  polygon(material: Material, color: number, corners: readonly LocalPlace[]): void {
    this.#faces.polygon(
      material,
      color,
      corners.map((corner) => this.at(...corner)),
    );
  }

  /** Frame further along and out, turned some more */
  moved(along: number, out: number, turn = 0): LocalFrame {
    const [x, , z] = this.at(along, 0, out);
    return new LocalFrame(this.#batch, this.#faces, [x, z, this.turn + turn]);
  }
}
