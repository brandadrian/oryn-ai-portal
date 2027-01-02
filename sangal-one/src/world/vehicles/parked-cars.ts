// Many parked cars of one shape (FR-122): one instanced mesh for each of paint, trim and glass
import { InstancedMesh, Matrix4, Mesh, type Color, type Object3D } from 'three';
import { materialsOf, paintOf, pictureOf } from './car-model';

export interface ParkedSpot {
  matrix: Matrix4;
  color: Color;
}

/** Draws the form `parked` of a car model at every spot */
export function createParkedCars(model: Object3D, spots: readonly ParkedSpot[]): InstancedMesh[] {
  const materials = materialsOf(pictureOf(model));
  const { trim, glass } = materials;
  const white = paintOf(materials, '#ffffff');
  const form = model.getObjectByName('parked');
  const meshes = (form?.children ?? []).filter((child): child is Mesh => child instanceof Mesh);
  return meshes.map(({ name, geometry }) => {
    const isPaint = name.endsWith('paint');
    const isGlass = name.endsWith('glass');
    const mesh = new InstancedMesh(geometry, isPaint ? white : isGlass ? glass : trim, spots.length);
    spots.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      if (isPaint) mesh.setColorAt(i, color);
    });
    mesh.castShadow = isPaint;
    mesh.receiveShadow = !isGlass;
    mesh.computeBoundingSphere();
    return mesh;
  });
}
