import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Position } from '../../../shared/geometry';

/** One ring of corners, several rings make a surface */
export type Ring = Position[];

/** Vase, car and furniture under rubber: one mesh of rounded surfaces */
export class SoftMesh {
  readonly #positions: number[] = [];
  readonly #uvs: number[] = [];
  readonly #indices: number[] = [];

  /** Joins neighbouring rings. `isClosed` also joins the last corner of a ring to its first. */
  add(rings: readonly Ring[], isClosed: boolean): void {
    const start = this.#positions.length / 3;
    const count = rings[0]?.length ?? 0;
    for (const ring of rings)
      for (const point of ring) {
        this.#positions.push(...point);
        this.#uvs.push((point[0] + point[1] * 0.7) / 1.6, (point[2] + point[1] * 0.7) / 1.6);
      }
    const triangles: number[] = [];
    for (let j = 1; j < rings.length; j++)
      for (let i = 0; i < (isClosed ? count : count - 1); i++) {
        const next = (i + 1) % count;
        const [first, second] = [start + (j - 1) * count + i, start + (j - 1) * count + next];
        const [third, fourth] = [start + j * count + next, start + j * count + i];
        triangles.push(first, second, third, first, third, fourth);
      }
    this.#addFacingOut(triangles, this.#middle(rings, count));
  }

  #middle(rings: readonly Ring[], count: number): Position {
    const all = rings.flat();
    const sum = (axis: number) =>
      all.reduce((total, point) => total + (point[axis] ?? 0), 0) / count / rings.length;
    return [sum(0), Math.min(...rings.map((ring) => Math.min(...ring.map((point) => point[1])))), sum(2)];
  }

  /** The front always looks out, otherwise the shadows are wrong */
  #addFacingOut(triangles: number[], middle: Position): void {
    const at = (index: number, axis: number) =>
      (this.#positions[index * 3 + axis] ?? 0) - middle[axis as 0 | 1 | 2];
    let volume = 0;
    for (let i = 0; i < triangles.length; i += 3) {
      const [first = 0, second = 0, third = 0] = [triangles[i], triangles[i + 1], triangles[i + 2]];
      volume +=
        at(first, 0) * (at(second, 1) * at(third, 2) - at(second, 2) * at(third, 1)) -
        at(first, 1) * (at(second, 0) * at(third, 2) - at(second, 2) * at(third, 0)) +
        at(first, 2) * (at(second, 0) * at(third, 1) - at(second, 1) * at(third, 0));
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const [first = 0, second = 0, third = 0] = [triangles[i], triangles[i + 1], triangles[i + 2]];
      if (volume < 0) this.#indices.push(first, third, second);
      else this.#indices.push(first, second, third);
    }
  }

  createGeometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.#positions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.#uvs, 2));
    geometry.setIndex(this.#indices);
    geometry.computeVertexNormals();
    return geometry;
  }
}
