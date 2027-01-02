// Many small still parts of one thing become one mesh for each material, so that the graphics card is asked less often
import { Mesh, type BufferGeometry, type Material, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const isPlainMesh = (object: Object3D): object is Mesh<BufferGeometry, Material> =>
  object instanceof Mesh && !object.children.length && !Array.isArray(object.material);

/** Joins the meshes directly below `parent`. They must have the same kinds of attributes and never move on their own. */
export function mergeMeshes(parent: Object3D): void {
  const parts = new Map<Material, Mesh<BufferGeometry, Material>[]>();
  for (const child of parent.children.filter(isPlainMesh)) {
    const same = parts.get(child.material);
    if (same) same.push(child);
    else parts.set(child.material, [child]);
  }
  for (const [material, meshes] of parts) {
    if (meshes.length < 2) continue;
    const shapes = meshes.map((mesh) => {
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    parent.remove(...meshes);
    parent.add(new Mesh(mergeGeometries(shapes), material));
    for (const shape of [...shapes, ...meshes.map(({ geometry }) => geometry)]) shape.dispose();
  }
}
