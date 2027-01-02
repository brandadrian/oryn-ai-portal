import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { Size } from '../../building-kit/shape-builder';
import type { StationSite } from './station-site';

/** A wall of a measured house in metres, with the flags of the measurement */
export interface StationWall {
  x: number;
  z: number;
  toX: number;
  toZ: number;
  length: number;
  base: number;
  eave: number;
  flags: number;
  turn: number;
}

/** Middle of an opening on the plane, and its size */
export interface Opening {
  along: number;
  y: number;
  width: number;
  height: number;
}

const GLAZING = 0xf3f1ea;
const ARCH_GLAZING = 0xf0ede4;
const NO_REACH = -9;
/** Depth of the part `ring` */
const RING_DEPTH = 0.16;

/**
 * Plane of a wall: along to the right, y absolute, out away from the house.
 * With the measured walls of the house the parts are laid onto the wall that sticks out most.
 */
export class WallPlane {
  readonly site: StationSite;
  readonly length: number;
  readonly turn: number;
  /** How far the frames of stone stand in front of the glass */
  readonly reveal: number;
  readonly #middleX: number;
  readonly #middleZ: number;
  readonly #cos: number;
  readonly #sin: number;
  readonly #solid: readonly StationWall[] | undefined;

  constructor(
    site: StationSite,
    [x, z, toX, toZ]: readonly number[],
    solid?: readonly StationWall[],
    reveal = 0,
  ) {
    const [fromX = 0, fromZ = 0, endX = 0, endZ = 0] = [x, z, toX, toZ];
    this.site = site;
    this.reveal = reveal;
    this.length = Math.hypot(endX - fromX, endZ - fromZ);
    this.turn = Math.atan2(fromZ - endZ, endX - fromX);
    this.#cos = Math.cos(this.turn);
    this.#sin = Math.sin(this.turn);
    this.#middleX = (fromX + endX) / 2;
    this.#middleZ = (fromZ + endZ) / 2;
    this.#solid = solid;
  }

  at(along: number, y: number, out = 0): Position {
    return [
      this.#middleX + along * this.#cos + out * this.#sin,
      y,
      this.#middleZ - along * this.#sin + out * this.#cos,
    ];
  }

  /** How far the measured walls stand out of the plane at this place */
  #reach(along: number, y: number): number {
    let best = NO_REACH;
    const [px, , pz] = this.at(along, 0);
    const [cos, sin] = [this.#cos, this.#sin];
    for (const wall of this.#solid ?? []) {
      if (!(y > wall.base && y < wall.eave)) continue;
      const dx = wall.x - px;
      const dz = wall.z - pz;
      const ex = wall.toX - wall.x;
      const ez = wall.toZ - wall.z;
      const divisor = sin * ez - cos * ex;
      if (Math.abs(divisor) < 1e-6) continue;
      const out = (dx * ez - dz * ex) / divisor;
      const share = (dx * cos - dz * sin) / -(ex * cos - ez * sin);
      if (share >= -0.01 && share <= 1.01 && out < 5) best = Math.max(best, out);
    }
    return best > NO_REACH ? best : 0;
  }

  /** Reach of the measured walls over a width */
  depth(along: number, y: number, width = 0): number {
    return this.#solid
      ? Math.max(this.#reach(along - width / 2, y), this.#reach(along, y), this.#reach(along + width / 2, y))
      : 0;
  }

  add(kind: string, [along, y, out]: Position, size: Size, color?: number): void {
    this.site.part(kind, this.at(along, y, out), size, this.turn, color);
  }

  quad(
    material: Material,
    [left, right]: [number, number],
    [bottom, top]: [number, number],
    out: number,
    [across, up]: [number, number] = [1, 1],
  ): void {
    this.site.quad(
      material,
      [
        this.at(left, bottom, out),
        this.at(right, bottom, out),
        this.at(right, top, out),
        this.at(left, top, out),
      ],
      across,
      up,
    );
  }

  #openingDepth({ along, y, width, height }: Opening): number {
    return (
      Math.max(
        this.depth(along, y - height * 0.4, width),
        this.depth(along, y, width),
        this.depth(along, y + height * 0.4, width),
      ) + 0.03
    );
  }

  /** Window with its frame of stone; the glazing bars only close by */
  window(
    opening: Opening,
    stone: number,
    { bars = 1, rows = 2, out }: { bars?: number; rows?: number; out?: number },
  ): void {
    const { along, y, width, height } = opening;
    const depth = out ?? this.#openingDepth(opening);
    const middle = depth + this.reveal / 2;
    this.add(
      this.site.random() < 0.4 ? 'curtain' : 'pane',
      [along, y, depth + 0.02],
      [width, height, 1],
      0xdde3e6,
    );
    this.add('part', [along, y + height / 2 + 0.11, middle], [width + 0.36, 0.2, 0.14 + this.reveal], stone);
    this.add('part', [along, y - height / 2 - 0.09, middle], [width + 0.4, 0.16, 0.26 + this.reveal], stone);
    this.site.later(() => {
      for (const side of [-1, 1])
        this.add(
          'trim',
          [along + side * (width / 2 + 0.09), y, middle],
          [0.18, height, 0.14 + this.reveal],
          stone,
        );
      for (let i = 0; i <= bars; i++)
        this.add(
          'trim',
          [along + (i / bars - 0.5) * (width - 0.06), y, depth + 0.03],
          [0.06, height, 0.05],
          GLAZING,
        );
      for (let j = 1; j < rows; j++)
        this.add('trim', [along, y + (j / rows - 0.5) * height, depth + 0.03], [width, 0.05, 0.05], GLAZING);
    });
  }

  /** Round-arched window with a stone ring */
  arch(opening: Opening, stone: number, out?: number): void {
    const { along, y, width, height } = opening;
    const depth = out ?? this.#openingDepth(opening);
    this.add('arch', [along, y, depth + 0.02], [width, height / 1.9, 1], 0xcfd6da);
    this.site.later(() => {
      this.add(
        'ring',
        [along, y, depth - 0.02],
        [width * 1.02, height / 1.88, 1 + this.reveal / RING_DEPTH],
        stone,
      );
      for (let i = -1; i < 2; i++)
        this.add(
          'trim',
          [along + i * width * 0.25, y - (i ? 0.1 * height : 0), depth + 0.03],
          [0.05, height * (i ? 0.78 : 0.98), 0.05],
          ARCH_GLAZING,
        );
      for (let j = 1; j < 4; j++)
        this.add(
          'trim',
          [along, y + height * (j * 0.2 - 0.5), depth + 0.03],
          [width * 0.98, 0.05, 0.05],
          ARCH_GLAZING,
        );
    });
  }
}
