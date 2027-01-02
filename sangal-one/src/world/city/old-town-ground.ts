import { Box3, BufferAttribute, BufferGeometry, Sphere, Vector3, type Material, type Object3D } from 'three';
import type { HeightGrid } from '../../domain/city/height-grid';
import { addMesh } from '../rendering/meshes';

/** Squares of the grid along one side of a piece, as a power of two */
const PIECE_BITS = 5;
const PICTURE_M = 1600;

/** Corners of the triangles, sorted into pieces so that only those in view are drawn. */
function dividePieces({ columns, rows }: HeightGrid): number[][] {
  const pieces = new Map<string, number[]>();
  for (let row = 0; row < rows - 1; row++)
    for (let column = 0; column < columns - 1; column++) {
      const key = `${column >> PIECE_BITS},${row >> PIECE_BITS}`;
      const piece = pieces.get(key) ?? [];
      pieces.set(key, piece);
      const corner = row * columns + column;
      const below = corner + columns;
      piece.push(corner, below, corner + 1, corner + 1, below, below + 1);
    }
  return [...pieces.values()];
}

function createGrid({ heights, columns, rows, step, x0, z0 }: HeightGrid): BufferGeometry {
  const positions = new Float32Array(columns * rows * 3);
  const uvs = new Float32Array(columns * rows * 2);
  for (let index = 0; index < columns * rows; index++) {
    const x = x0 + (index % columns) * step;
    const z = z0 + Math.floor(index / columns) * step;
    positions.set([x, heights[index] ?? 0, z], index * 3);
    uvs.set([x / PICTURE_M, -z / PICTURE_M], index * 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  return geometry;
}

/** Ground of the old town with its paving. */
export function addOldTownGround(scene: Object3D, grid: HeightGrid, paving: Material): void {
  const whole = createGrid(grid);
  const pieces = dividePieces(grid);
  // The normals are calculated for all pieces together, otherwise their borders would show
  whole.setIndex(pieces.flat());
  whole.computeVertexNormals();
  const positions = whole.getAttribute('position');
  for (const corners of pieces) {
    const piece = new BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) piece.setAttribute(name, whole.getAttribute(name));
    piece.setIndex(corners);
    const box = new Box3();
    const corner = new Vector3();
    for (const index of corners) box.expandByPoint(corner.fromBufferAttribute(positions, index));
    piece.boundingSphere = box.getBoundingSphere(new Sphere());
    addMesh(scene, piece, paving).castShadow = false;
  }
}
