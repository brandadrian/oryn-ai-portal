import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { ColoredFaces } from '../place-kit/colored-faces';
import type { PlaceWall, Size } from '../place-kit/place-wall';
import type { ChurchMaterials } from './church-materials';

const WHITE = 0xffffff;
const GLASS = 0xd8e0e4;

/** What every church draws with */
export interface ChurchSite {
  batch: CityBatch;
  faces: ColoredFaces;
  materials: ChurchMaterials;
}

/** A measured wall of a church. Heights are absolute, as in the survey. */
export class ChurchWall {
  readonly wall: PlaceWall;
  readonly site: ChurchSite;

  constructor(wall: PlaceWall, site: ChurchSite) {
    this.wall = wall;
    this.site = site;
  }

  get length(): number {
    return this.wall.length;
  }

  /** `at` is along, absolute height and out. */
  part(kind: string, [along, height, out]: Position, size: Size, color?: number, tilt?: number): void {
    this.wall.part(this.site.batch, kind, [along, height - this.wall.base, out], size, { color, tilt });
  }

  /** Round picture in front of the wall, such as a clock or a rose window */
  disc(material: Material, [along, height, out]: Position, radius: number): void {
    const { wall } = this;
    this.site.faces.quad(material, WHITE, [
      wall.at(along - radius, height - wall.base - radius, out),
      wall.at(along + radius, height - wall.base - radius, out),
      wall.at(along + radius, height - wall.base + radius, out),
      wall.at(along - radius, height - wall.base + radius, out),
    ]);
  }

  /** Cornice along the whole wall */
  band(height: number, thickness: number, depth: number, color: number): void {
    this.part('part', [0, height, depth / 2 - 0.02], [this.length + depth * 0.9, thickness, depth], color);
  }

  pointedWindow(
    [along, height]: readonly [number, number],
    [width, tall]: readonly [number, number],
    color: number,
    { kind = 'spitzfenster', tint = WHITE } = {},
  ): void {
    this.part(kind, [along, height, 0.05], [width, tall / 2.7, 1], tint);
    this.part('spitzrahmen', [along, height, 0], [width, tall / 2.7, 1.3], color);
    this.part('part', [along, height - tall / 2 - 0.1, 0.14], [width * 1.4, 0.2, 0.4], color);
  }

  roundWindow(
    [along, height]: readonly [number, number],
    [width, tall]: readonly [number, number],
    color: number,
    { kind = 'arch', tint = GLASS } = {},
  ): void {
    this.part(kind, [along, height, 0.05], [width, tall / 1.9, 1], tint);
    this.part('rund', [along, height, 0], [width, tall / 1.9, 1.2], color);
    this.part('part', [along, height - tall / 2 - 0.08, 0.12], [width * 1.4, 0.16, 0.34], color);
  }

  /** Calls `draw` at the middle of equal steps along the wall, leaving `margin` free. Returns the step. */
  row(step: number, draw: (along: number, index: number) => void, margin = 0): number {
    const free = this.length - margin;
    const count = Math.max(1, Math.round(free / step));
    const width = free / count;
    for (let i = 0; i < count; i++) draw((i + 0.5) * width - free / 2, i);
    return width;
  }

  /** Two sloping cornices of a gable from the eave to the ridge */
  gableEdges({ rise, top, out, thickness, depth, color, extra }: GableEdges): void {
    const { length } = this;
    for (const side of [-1, 1])
      this.part(
        'part',
        [(side * length) / 4, top, out],
        [Math.hypot(length / 2, rise) + extra, thickness, depth],
        color,
        -side * Math.atan2(rise, length / 2),
      );
  }
}

interface GableEdges {
  rise: number;
  /** Absolute height of the middle of the edge */
  top: number;
  out: number;
  thickness: number;
  depth: number;
  color: number;
  extra: number;
}

/** Ball and cross on a spire */
export function drawCross(batch: CityBatch, [x, y, z]: Position, turn: number, color = 0xd8b24a): void {
  batch.part('kugel', [x, y, z], [0.55, 0.55, 0.55], [turn, 0], color);
  batch.part('part', [x, y + 1.2, z], [0.1, 2.2, 0.1], [turn, 0], color);
  batch.part('part', [x, y + 1.5, z], [1, 0.1, 0.1], [turn, 0], color);
}
