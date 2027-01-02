// All pictures of a group of signs on one canvas, so that their faces are drawn in one call
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three';
import { paintTexture } from '../../rendering/canvas-texture';

const WIDTH = 1024;

export interface Picture {
  width: number;
  height: number;
  paint: (context: CanvasRenderingContext2D) => void;
}

/** A flat face: `right` is the direction to the right for who looks at it */
export interface Face {
  centre: [x: number, y: number, z: number];
  right: [x: number, z: number];
  size: [width: number, height: number];
  picture: Picture;
}

/** Places for the pictures in rows from the top, and the height that is needed */
export function pack(pictures: readonly Picture[]): {
  places: Map<Picture, [number, number]>;
  height: number;
} {
  const places = new Map<Picture, [number, number]>();
  let [x, y, row] = [0, 0, 0];
  for (const picture of pictures) {
    if (places.has(picture)) continue;
    if (x + picture.width > WIDTH) [x, y, row] = [0, y + row + 2, 0];
    places.set(picture, [x, y]);
    x += picture.width + 2;
    row = Math.max(row, picture.height);
  }
  return { places, height: y + row };
}

export function drawFaces(faces: readonly Face[]): Mesh {
  const { places, height } = pack(faces.map(({ picture }) => picture));
  const map = paintTexture(WIDTH, height, (context) => {
    for (const [picture, [x, y]] of places) {
      context.save();
      context.translate(x, y);
      picture.paint(context);
      context.restore();
    }
  });
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  for (const { centre, right, size, picture } of faces) {
    const [x, y] = places.get(picture) ?? [0, 0];
    const [rx, rz] = right;
    const [nx, nz] = [-rz, rx];
    for (const [across, up] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      const along = (across - 0.5) * size[0];
      positions.push(centre[0] + rx * along, centre[1] + (up - 0.5) * size[1], centre[2] + rz * along);
      normals.push(nx, 0, nz);
      uvs.push((x + across * picture.width) / WIDTH, 1 - (y + (1 - up) * picture.height) / height);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  const material = new MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.6 });
  material.userData.placed = true;
  const mesh = new Mesh(geometry, material);
  // Its picture belongs to it alone and goes when the tile goes
  mesh.userData.ownPicture = map;
  return mesh;
}
