import { BufferGeometry, Color, Float32BufferAttribute, Mesh, type Group, type Material } from 'three';
import type { Position } from '../../shared/geometry';

/** Collects coloured faces and beams and makes one mesh of them. */
export class Pen {
  readonly #positions: number[] = [];
  readonly #colors: number[] = [];
  readonly #color = new Color();

  col(color: number): this {
    this.#color.set(color);
    return this;
  }

  /** A face from four corners, drawn as two triangles in the current colour */
  face(first: Position, second: Position, third: Position, fourth: Position): this {
    this.#positions.push(...first, ...second, ...third, ...first, ...third, ...fourth);
    for (let i = 0; i < 6; i++) this.#colors.push(this.#color.r, this.#color.g, this.#color.b);
    return this;
  }

  /** A beam between two places with a rectangular section; a vertical beam is square. */
  beam(from: Position, to: Position, width: number, height = width): this {
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const length = Math.hypot(dx, dz);
    if (length < 0.01) return this.#post(from, to, width);
    const sideX = ((-dz / length) * width) / 2;
    const sideZ = ((dx / length) * width) / 2;
    const half = height / 2;
    const corner = (at: Position, side: number, up: number): Position => [
      at[0] + sideX * side,
      at[1] + half * up,
      at[2] + sideZ * side,
    ];
    for (const [side, up, otherSide, otherUp] of [
      [-1, 1, 1, 1],
      [1, 1, 1, -1],
      [1, -1, -1, -1],
      [-1, -1, -1, 1],
    ] as const)
      this.face(
        corner(from, side, up),
        corner(from, otherSide, otherUp),
        corner(to, otherSide, otherUp),
        corner(to, side, up),
      );
    return this;
  }

  #post(from: Position, to: Position, width: number): this {
    const half = width / 2;
    for (const [i, j, far, deep] of [
      [-half, -half, half, -half],
      [half, -half, half, half],
      [half, half, -half, half],
      [-half, half, -half, -half],
    ] as const)
      this.face(
        [from[0] + i, from[1], from[2] + j],
        [from[0] + far, from[1], from[2] + deep],
        [to[0] + far, to[1], to[2] + deep],
        [to[0] + i, to[1], to[2] + j],
      );
    return this;
  }

  /** Puts the mesh into the group; nothing if nothing was drawn. */
  mesh(material: Material, group: Group): Mesh | null {
    if (!this.#positions.length) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.#positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.#colors, 3));
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    return mesh;
  }
}
