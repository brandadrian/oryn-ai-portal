// A rail car at the platform as a loaded model (FR-088): full close by, one simple mesh farther away.
// Shapes and names of the parts: tools/models/trains.py
import { LOD, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { materialsOf } from './car-model';

export interface RailCarDetail {
  /** Up to this distance from the camera the whole car is shown */
  near: number;
  hasPeople: boolean;
  hasPantograph: boolean;
}

function dress(object: Object3D): void {
  if (!(object instanceof Mesh)) return;
  const { name } = object;
  object.castShadow = name === 'body' || name === 'far-body';
  object.receiveShadow = name !== 'glass';
  // All cars share their shapes, so a tile that is taken away must leave them
  object.userData.shared = true;
}

/** Gives the meshes of a rail car their materials; returns its full and its simple form */
export function paintRailCar(model: Object3D): { full: Object3D; far: Object3D } {
  const [full, far, body] = ['near', 'far', 'body'].map((name) => model.getObjectByName(name));
  if (!full || !far || !(body instanceof Mesh)) throw new Error('The rail car lacks a part');
  const map = body.material instanceof MeshStandardMaterial ? body.material.map : null;
  if (!map) throw new Error('The rail car has no picture');
  const { trim, glass, lamp } = materialsOf(map);
  model.traverse((object) => {
    dress(object);
    if (!(object instanceof Mesh)) return;
    if (object.name === 'glass') object.material = glass;
    else object.material = object.name.startsWith('lamp') ? lamp : trim;
  });
  return { full, far };
}

export function createRailCar(model: Object3D, { near, hasPeople, hasPantograph }: RailCarDetail): LOD {
  const { full, far } = paintRailCar(model);
  for (const [name, isShown] of [
    ['people', hasPeople],
    ['pantograph', hasPantograph],
  ] as const)
    if (!isShown) full.getObjectByName(name)?.removeFromParent();
  const lod = new LOD();
  lod.addLevel(full, 0);
  lod.addLevel(far, near);
  return lod;
}
