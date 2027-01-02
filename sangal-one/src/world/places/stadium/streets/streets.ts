// Draws the streets around the stadium: asphalt and lawns on the picture of the ground, lanes and arrows
// as one body above it, hedges, walls and guard rails out of boxes
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshStandardMaterial,
  type Group,
} from 'three';
import type { StadiumStreetsContent } from '../../../../content/schemas/stadium-streets';
import type { GroundHeight } from '../../../building-kit/batch-meshes';
import type { CityBatch } from '../../../building-kit/city-batch';
import { addMesh } from '../../../rendering/meshes';
import type { Context } from '../../../rendering/canvas-texture';
import type { DistrictTile } from '../../place-kit/district-tile';
import { marksOf, type Mark, type MarkColor, type Place } from './marks';

type AreaKind = StadiumStreetsContent['areas'][number]['kind'];
type BarrierKind = StadiumStreetsContent['barriers'][number]['kind'];

/** Tiles of the districts with streets on them */
export const STREET_TILES = ['-27,10', '-27,11', '-26,10', '-26,11', '-25,10', '-25,11'];

const AREA_COLORS: Record<AreaKind, string> = {
  asphalt: '#6a6865',
  paving: '#8f8b82',
  concrete: '#b1ada2',
  walk: '#a7a196',
  grass: '#39701a',
  gravel: '#a09a8d',
  stones: '#8b8a86',
  red: '#b5443a',
};
const MARK_COLORS: Record<MarkColor, string> = { white: '#ecebe6', yellow: '#e0b02c', kerb: '#cdc8be' };
/** Above the asphalt of the streets nearby */
const MARK_LIFT_M = 0.075;
const HALF_TILE_M = 100;

interface BarrierLook {
  color: number;
  width: number;
  height: number;
  /** Lower edge above the ground */
  from: number;
  piece: number;
  gap: number;
  hasPosts?: boolean;
}
const BARRIERS: Record<BarrierKind, BarrierLook> = {
  hedge: { color: 0x4a5a2c, width: 2.2, height: 0.95, from: 0, piece: 2.9, gap: 0.6 },
  wall: { color: 0xb8b4aa, width: 0.5, height: 0.85, from: 0, piece: 4, gap: 0 },
  rail: { color: 0xa3a8aa, width: 0.08, height: 0.32, from: 0.45, piece: 4, gap: 0, hasPosts: true },
};

const middleOf = (corners: readonly Place[]): Place => [
  corners.reduce((sum, [x]) => sum + x, 0) / corners.length,
  corners.reduce((sum, [, z]) => sum + z, 0) / corners.length,
];
const keepWithin = (value: number, middle: number): number =>
  Math.min(middle + HALF_TILE_M - 0.01, Math.max(middle - HALF_TILE_M, value));
const isOnTile = ({ cx, cz }: DistrictTile, [x, z]: Place): boolean =>
  x >= cx - HALF_TILE_M && x < cx + HALF_TILE_M && z >= cz - HALF_TILE_M && z < cz + HALF_TILE_M;

export class StadiumStreets {
  readonly #content: StadiumStreetsContent;
  #marks: Mark[] | null = null;
  #material: MeshStandardMaterial | null = null;

  constructor(content: StadiumStreetsContent) {
    this.#content = content;
  }

  /** Paints on top of the streets of the map. */
  paint({ cx, cz }: DistrictTile, context: Context): void {
    context.save();
    context.lineJoin = 'round';
    for (const { kind, outline, walk } of this.#content.areas) {
      context.beginPath();
      for (const [x, z] of outline) context.lineTo(x - cx, z - cz);
      context.closePath();
      if (walk) {
        context.strokeStyle = AREA_COLORS.walk;
        context.lineWidth = walk * 2;
        context.stroke();
      }
      context.fillStyle = AREA_COLORS[kind];
      context.fill();
    }
    context.restore();
  }

  draw(tile: DistrictTile, group: Group, batch: CityBatch, heightAt: GroundHeight): void {
    // The neighbouring tile may not be there yet, so what reaches over the border takes the height at the border
    const groundAt: GroundHeight = (x, z) => heightAt(keepWithin(x, tile.cx), keepWithin(z, tile.cz));
    this.#drawMarks(tile, group, groundAt);
    for (const { kind, points } of this.#content.barriers)
      drawBarrier(batch, BARRIERS[kind], points, groundAt, (at) => isOnTile(tile, at));
  }

  #drawMarks(tile: DistrictTile, group: Group, groundAt: GroundHeight): void {
    this.#marks ??= marksOf(this.#content);
    const positions: number[] = [];
    const colors: number[] = [];
    const color = new Color();
    for (const mark of this.#marks) {
      if (!isOnTile(tile, middleOf(mark.corners))) continue;
      color.set(MARK_COLORS[mark.color]);
      for (let i = 2; i < mark.corners.length; i++)
        for (const corner of [mark.corners[0], mark.corners[i - 1], mark.corners[i]]) {
          if (!corner) continue;
          const [x, z] = corner;
          positions.push(x, groundAt(x, z) + MARK_LIFT_M, z);
          colors.push(color.r, color.g, color.b);
        }
    }
    if (!positions.length) return;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const mesh = addMesh(group, geometry, this.#paintMaterial());
    mesh.castShadow = false;
    mesh.receiveShadow = true;
  }

  #paintMaterial(): MeshStandardMaterial {
    // Drawn a little in front of the asphalt, otherwise both would flicker from far away
    this.#material ??= new MeshStandardMaterial({
      vertexColors: true,
      side: DoubleSide,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    return this.#material;
  }
}

function drawBarrier(
  batch: CityBatch,
  { color, width, height, from, piece, gap, hasPosts }: BarrierLook,
  points: readonly Place[],
  groundAt: GroundHeight,
  isHere: (at: Place) => boolean,
): void {
  for (const [i, end] of points.slice(1).entries()) {
    const start = points[i] ?? end;
    const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
    const length = Math.hypot(dx, dz);
    const count = Math.max(1, Math.round(length / piece));
    const at = (share: number): Place => [start[0] + dx * share, start[1] + dz * share];
    for (let part = 0; part < count; part++) {
      const middle = at((part + 0.5) / count);
      if (!isHere(middle)) continue;
      const [first, last] = [at(part / count), at((part + 1) / count)];
      const [firstY, lastY] = [groundAt(...first), groundAt(...last)];
      const size = length / count;
      const turn = Math.atan2(-dz, dx);
      batch.part(
        'part',
        [middle[0], (firstY + lastY) / 2 + from + height / 2, middle[1]],
        [size - gap, height, width],
        [turn, Math.atan2(lastY - firstY, size)],
        color,
      );
      if (hasPosts)
        batch.part(
          'part',
          [first[0], firstY + from / 2 + 0.1, first[1]],
          [0.1, from + 0.3, 0.1],
          turn,
          color,
        );
    }
  }
}
