// Striding figure with raised arms, a simplified own shape on a low plinth
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ParkContent } from '../../../content/schemas/station-parks';
import { radians } from '../../../domain/city/stand-places';
import { placeOn, type ParkSite } from './park-site';

type Joint = readonly [x: number, y: number, z: number];
const PLINTH = { width: 0.75, height: 0.35, color: 0x9c998f };
const UP = new Vector3(0, 1, 0);

/** Limb that gets thinner to its end, with a round joint at the start */
function limb(from: Joint, to: Joint, [thick, thin]: readonly [number, number]): BufferGeometry[] {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const way = end.clone().sub(start);
  const bar = new CylinderGeometry(thin, thick, way.length(), 10)
    .applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.clone().normalize()))
    .translate(...start.add(end).multiplyScalar(0.5).toArray());
  return [
    bar,
    new SphereGeometry(thick, 10, 8).translate(...from),
    new SphereGeometry(thin, 10, 8).translate(...to),
  ];
}

/** One metre high from the feet to the hands, looks to +z */
function createFigure(): BufferGeometry {
  const hip: Joint = [0, 0.43, 0];
  const chest: Joint = [0, 0.64, 0.015];
  return mergeGeometries([
    ...limb([-0.035, 0.42, 0], [-0.04, 0.23, 0.1], [0.043, 0.03]),
    ...limb([-0.04, 0.23, 0.1], [-0.04, 0.02, 0.13], [0.03, 0.017]),
    ...limb([0.035, 0.42, 0], [0.04, 0.22, -0.04], [0.043, 0.03]),
    ...limb([0.04, 0.22, -0.04], [0.04, 0.03, -0.17], [0.03, 0.017]),
    ...limb([-0.04, 0.015, 0.12], [-0.04, 0.012, 0.19], [0.018, 0.013]),
    ...limb([0.04, 0.02, -0.17], [0.04, 0.012, -0.11], [0.018, 0.013]),
    ...limb(hip, chest, [0.068, 0.062]),
    ...limb([-0.07, 0.67, 0.015], [0.07, 0.67, 0.015], [0.032, 0.032]),
    ...limb([0, 0.67, 0.015], [0, 0.74, 0.02], [0.024, 0.022]),
    ...[-1, 1].flatMap((side) => [
      ...limb([side * 0.08, 0.67, 0.015], [side * 0.12, 0.81, 0.05], [0.025, 0.02]),
      ...limb([side * 0.12, 0.81, 0.05], [side * 0.07, 0.98, 0.06], [0.02, 0.012]),
    ]),
    new SphereGeometry(0.046, 14, 10).scale(0.9, 1.2, 1).translate(0, 0.785, 0.03),
  ]);
}

export function drawStatue(
  site: ParkSite,
  { at, turn, height, bronze }: NonNullable<ParkContent['statue']>,
): void {
  const { place, ground } = placeOn(site, at, radians(turn));
  const { width } = PLINTH;
  place.box([0, ground + PLINTH.height / 2, 0], [width, PLINTH.height, width], PLINTH.color);
  const figure = new Mesh(
    createFigure().scale(height, height, height),
    new MeshStandardMaterial({ color: bronze, roughness: 0.45, metalness: 0.55 }),
  );
  figure.position.set(at[0], ground + PLINTH.height, at[1]);
  figure.rotation.y = radians(turn);
  figure.castShadow = true;
  site.group.add(figure);
  site.tools.addObstacle({ x: at[0], z: at[1] }, width / 2);
}
