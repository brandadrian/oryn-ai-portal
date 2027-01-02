import { LOD, Object3D, type Group } from 'three';
import type { Point } from '../../shared/geometry';
import type { CityBatch } from './city-batch';

/** What a hand-built house needs of the running city */
export interface HouseCity {
  /** Draws into a batch of its own and returns the group with its meshes */
  collect: (name: string, draw: (group: Group, batch: CityBatch) => void) => Group;
  /** Distance from which the fine details are hidden */
  detailDistance: number;
}

/** Shows the group only from nearby. Its parts are too small for shadows. */
export function showNearby(details: Group, middle: Point, distance: number): LOD {
  details.traverse((object) => {
    object.castShadow = false;
  });
  return hideFarAway(details, middle, distance);
}

/** Hides the group when the camera is farther away from its middle than the distance */
export function hideFarAway(group: Group, { x, z }: Point, distance: number): LOD {
  group.position.set(-x, 0, -z);
  group.updateMatrix();
  const lod = new LOD();
  lod.position.set(x, 0, z);
  lod.addLevel(group, 0);
  lod.addLevel(new Object3D(), distance);
  return lod;
}
