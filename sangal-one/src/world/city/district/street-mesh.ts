// One body for all streets of a tile, every corner with its colour
import { BufferAttribute, BufferGeometry, Color, Mesh, type Material } from 'three';
import type { Strips } from '../../../domain/city/street-strips';

export function createStreetMesh(strips: Strips, material: Material): Mesh {
  const count = [...strips.values()].reduce((sum, list) => sum + list.length, 0);
  const positions = new Float32Array(count);
  const colors = new Float32Array(count);
  const color = new Color();
  let at = 0;
  for (const [name, list] of strips) {
    color.set(name);
    positions.set(list, at);
    for (let corner = 0; corner < list.length; corner += 3) color.toArray(colors, at + corner);
    at += list.length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
