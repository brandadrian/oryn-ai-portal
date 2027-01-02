import { BufferGeometry, Color, Float32BufferAttribute, Mesh, type Material, type Object3D } from 'three';
import type { Position } from '../../shared/geometry';

type Uv = readonly [u: number, v: number];
type Four<Item> = readonly [Item, Item, Item, Item];
/** Four corners in order around the face */
export type Corners = Four<Position>;
export type UvCorners = Four<Uv>;

interface Buffers {
  positions: number[];
  uvs: number[];
  colors: number[];
}

const WHITE = 0xffffff;

/** The picture from corner to corner */
export const WHOLE_PICTURE: UvCorners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

export const pictureArea = (left: number, bottom: number, right: number, top: number): UvCorners => [
  [left, bottom],
  [right, bottom],
  [right, top],
  [left, top],
];

/** For materials without a picture */
const NO_PICTURE = pictureArea(0, 0, 0, 0);

/** The colour made darker, calculated with the amount of light and not with the number on the screen. */
export const shadeColor = (color: number, brightness: number): number =>
  new Color(color).multiplyScalar(brightness).getHex();

/** Collects faces and draws all of one material in one go. Materials keep the order of their first face. */
export class FaceBatch {
  readonly #buffers = new Map<Material, Buffers>();
  readonly #color = new Color();

  add(material: Material, corners: Corners, color = WHITE, uvs: UvCorners = NO_PICTURE): void {
    const buffers = this.#buffersOf(material);
    const [first, second, third, fourth] = corners;
    buffers.positions.push(...first, ...second, ...third, ...first, ...third, ...fourth);
    buffers.uvs.push(...uvs[0], ...uvs[1], ...uvs[2], ...uvs[0], ...uvs[2], ...uvs[3]);
    const { r: red, g: green, b: blue } = this.#color.set(color);
    for (let i = 0; i < 6; i++) buffers.colors.push(red, green, blue);
  }

  addMeshesTo(parent: Object3D): void {
    for (const [material, { positions, uvs, colors }] of this.#buffers) {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
      geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
      parent.add(new Mesh(geometry, material));
    }
  }

  #buffersOf(material: Material): Buffers {
    let buffers = this.#buffers.get(material);
    if (!buffers) {
      buffers = { positions: [], uvs: [], colors: [] };
      this.#buffers.set(material, buffers);
    }
    return buffers;
  }
}
