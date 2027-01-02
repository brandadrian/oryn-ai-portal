import { BufferAttribute, BufferGeometry } from 'three';
import type { CityTile, TileGrid } from '../../../domain/city/tile';

/** Below the old town the ground of the tiles lies deeper, so that no gap is left at its edge */
const BELOW_OLD_TOWN = { minX: -345, maxX: 225, minZ: -415, maxZ: 250, depth: 0.35 };
/** Nothing is drawn where the old town covers a whole square */
const COVERED = { minX: -340, maxX: 220, minZ: -410, maxZ: 245 };

const depthAt = (x: number, z: number): number => {
  const { minX, maxX, minZ, maxZ, depth } = BELOW_OLD_TOWN;
  return x > minX && x < maxX && z > minZ && z < maxZ ? depth : 0;
};
const isCovered = (x: number, z: number, size: number): boolean =>
  x >= COVERED.minX && x + size <= COVERED.maxX && z >= COVERED.minZ && z + size <= COVERED.maxZ;

/** Grid of triangles with a picture that covers it once. `heightAt` gets the number of the corner. */
export function createGroundGrid(
  [columns, rows]: readonly [columns: number, rows: number],
  place: { x0: number; z0: number; step: number },
  heightAt: (index: number, x: number, z: number) => number,
  isHidden: (x: number, z: number) => boolean = () => false,
): BufferGeometry {
  const positions = new Float32Array(columns * rows * 3);
  const uvs = new Float32Array(columns * rows * 2);
  const corners: number[] = [];
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      const [x, z] = [place.x0 + column * place.step, place.z0 + row * place.step];
      positions.set([x, heightAt(index, x, z), z], index * 3);
      uvs.set([column / (columns - 1), 1 - row / (rows - 1)], index * 2);
      const isLast = column === columns - 1 || row === rows - 1;
      const below = index + columns;
      if (!isLast && !isHidden(x, z)) corners.push(index, below, index + 1, index + 1, below, below + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setIndex(corners);
  geometry.computeVertexNormals();
  return geometry;
}

export const createTileGround = (tile: CityTile, { step, pointsPerSide }: TileGrid): BufferGeometry =>
  createGroundGrid(
    [pointsPerSide, pointsPerSide],
    { x0: tile.x0, z0: tile.z0, step },
    (index, x, z) => (tile.ground[index] ?? 0) / 100 - depthAt(x, z),
    (x, z) => isCovered(x, z, step),
  );
