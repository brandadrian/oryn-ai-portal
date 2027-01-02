// One body for all streets of a tile, every corner with its colour
import { BufferAttribute, BufferGeometry, Color, Mesh, type Material } from 'three';
import type { Strips } from '../../../domain/city/street-strips';

export function createStreetMesh(strips: Strips, material: Material): Mesh {
  const count = [...strips.values()].reduce((sum, list) => sum + list.length, 0);
  const positions = new Float32Array(count);
  // Small numbers, because a phone has little memory
  const colors = new Uint8Array((count / 3) * 4);
  const color = new Color();
  let at = 0;
  for (const [name, list] of strips) {
    color.set(name);
    positions.set(list, at);
    const parts = [color.r, color.g, color.b, 1].map((part) => Math.round(part * 255));
    for (let corner = at / 3; corner < (at + list.length) / 3; corner++) colors.set(parts, corner * 4);
    at += list.length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 4, true));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
