import { BufferGeometry, Float32BufferAttribute, type Material } from 'three';
import type { PitchContent } from '../../../content/schemas/espenmoos';
import { addMesh } from '../../rendering/meshes';
import type { DistrictTile } from '../place-kit/district-tile';
import { placeOnPitch } from './pitch-place';

const ACROSS = 26;
const DOWN = 17;
const TILE_M = 200;
const LIFT_M = 0.05;

/** x, z and the place in the picture */
type Corner = [x: number, z: number, u: number, v: number];

/** The part of a polygon on one side of a line x = `edge` */
function clip(polygon: Corner[], edge: number, side: 1 | -1): Corner[] {
  const kept: Corner[] = [];
  for (let index = 0; index < polygon.length; index++) {
    const from = polygon[index] ?? [0, 0, 0, 0];
    const to = polygon[(index + 1) % polygon.length] ?? [0, 0, 0, 0];
    const isFromIn = (from[0] - edge) * side >= 0;
    const isToIn = (to[0] - edge) * side >= 0;
    if (isFromIn) kept.push(from);
    if (isFromIn !== isToIn) {
      const share = (edge - from[0]) / (to[0] - from[0]);
      kept.push(from.map((value, i) => value + ((to[i] ?? 0) - value) * share) as Corner);
    }
  }
  return kept;
}

function cellOf(pitch: PitchContent, i: number, j: number): Corner[] {
  const wide = pitch.width + 2 * pitch.border;
  const deep = pitch.height + 2 * pitch.border;
  return (
    [
      [i, j],
      [i + 1, j],
      [i + 1, j + 1],
      [i, j + 1],
    ] as const
  ).map(([column, row]): Corner => {
    const [x, z] = placeOnPitch(pitch, (column / ACROSS - 0.5) * wide, (row / DOWN - 0.5) * deep);
    return [x, z, column / ACROSS, 1 - row / DOWN];
  });
}

/** Lays the part of a pitch that lies in this tile onto the ground */
export function layPitch(
  tile: DistrictTile,
  pitch: PitchContent,
  material: Material,
  heightAt: (x: number, z: number) => number,
): void {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let j = 0; j < DOWN; j++)
    for (let i = 0; i < ACROSS; i++) {
      const cell = clip(clip(cellOf(pitch, i, j), tile.x0, 1), tile.x0 + TILE_M, -1);
      for (let index = 1; index < cell.length - 1; index++)
        for (const corner of [cell[0], cell[index + 1], cell[index]]) {
          const [x = 0, z = 0, across = 0, down = 0] = corner ?? [];
          positions.push(x, heightAt(x, z) + LIFT_M, z);
          uvs.push(across, down);
        }
    }
  if (!positions.length) return;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  addMesh(tile.group, geometry, material).castShadow = false;
}
