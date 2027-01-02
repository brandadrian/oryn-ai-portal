import type { Random } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import { Mason } from '../../building-kit/masonry/mason';
import { FlatSurface, type Span } from '../../building-kit/masonry/wall-surface';
import type { Facade, FacadeMaterials } from './facade-materials';
import type { NeumarktWall } from './walls';

/** A building with everything that its fronts share */
export interface BuildingSite {
  houseId: string;
  batch: CityBatch;
  /** Joints, frames and other fine parts, only visible from nearby */
  near: CityBatch;
  facade: Facade;
  materials: FacadeMaterials;
  walls: readonly NeumarktWall[];
  random: Random;
}

const SAME_CORNER_M = 0.7;
/** Sharper corners would stretch the faces too far */
const MAX_TURN = 2;

/** Front of a wall. Heights are metres of the survey. */
export class Front {
  readonly mason: Mason;
  readonly near: Mason;
  readonly site: BuildingSite;
  readonly length: number;
  readonly #ends: Span;

  constructor(site: BuildingSite, wall: NeumarktWall) {
    const surface = new FlatSurface({ x: wall.x1, z: wall.z1 }, { x: wall.x2, z: wall.z2 }, 0);
    this.site = site;
    this.length = wall.length;
    this.mason = new Mason(site.batch, surface, site.materials.panel);
    this.near = this.mason.with(site.materials.panel, site.near);
    this.#ends = cornersOf(wall, site.walls);
  }

  /** From corner to corner of a face that lies `out` metres before the wall, or behind it below 0 */
  spanAt(out: number): Span {
    return [-out * this.#ends[0], this.length + out * this.#ends[1]];
  }

  /** The part of `span` that belongs to a face at this distance. Ends at a corner follow the corner. */
  cut([from, to]: Span, out: number): Span {
    const [start, end] = this.spanAt(out);
    return [from < 0.01 ? start : from, to > this.length - 0.01 ? end : to];
  }

  /** Level or upright bar with a light face */
  bar(along: Span, up: Span, [back, face]: Span): void {
    this.mason.with(this.site.materials.line).block({ along, up, out: [back, face] });
  }
}

/** How far a face moves along at both ends for each metre it stands out. Below 0 at inner corners. */
function cornersOf(wall: NeumarktWall, walls: readonly NeumarktWall[]): Span {
  const isNeighbour = (other: NeumarktWall): boolean =>
    other !== wall && other.length > SAME_CORNER_M && other.eaves > wall.base && other.base < wall.eaves;
  const near = (x: number, z: number, toX: number, toZ: number): boolean =>
    Math.hypot(x - toX, z - toZ) < SAME_CORNER_M;
  const before = walls.find((other) => isNeighbour(other) && near(other.x2, other.z2, wall.x1, wall.z1));
  const after = walls.find((other) => isNeighbour(other) && near(other.x1, other.z1, wall.x2, wall.z2));
  return [before ? stretchOf(before, wall) : 0, after ? stretchOf(wall, after) : 0];
}

const angleOf = ({ x1, z1, x2, z2 }: NeumarktWall): number => Math.atan2(z2 - z1, x2 - x1);

/** Fronts run from left to right as seen from the street, so outer corners turn to the left */
function stretchOf(first: NeumarktWall, second: NeumarktWall): number {
  const turn = angleOf(first) - angleOf(second);
  const wrapped = Math.atan2(Math.sin(turn), Math.cos(turn));
  return Math.abs(wrapped) > MAX_TURN ? 0 : Math.tan(wrapped / 2);
}
