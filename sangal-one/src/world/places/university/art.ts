import {
  LatheGeometry,
  SphereGeometry,
  Vector2,
  type BufferGeometry,
  type Group,
  type Material,
} from 'three';
import { createRandomFor } from '../../../shared/random';
import { addMesh } from '../../rendering/meshes';
import type { DistrictTrees } from '../place-kit/district-tile';
import { addInstances } from './instances';

/** A wing-like body of concrete, after the sculptures of Alicia Penalba */
export function createWing(): BufferGeometry {
  const wing = new SphereGeometry(0.5, 14, 10);
  const corners = wing.attributes.position;
  if (corners)
    for (let i = 0; i < corners.count; i++) {
      const x = corners.getX(i);
      const y = corners.getY(i);
      const z = corners.getZ(i);
      corners.setXYZ(i, x * (1.15 - 0.9 * y) + y * y * 0.35, y, z * 0.34 + x * x * 1.1 + y * y * 0.5);
    }
  wing.computeVertexNormals();
  return wing;
}

type Profile = readonly (readonly [radius: number, y: number])[];

const createBowl = (tilt: number, turn: number, profile: Profile): LatheGeometry =>
  new LatheGeometry(
    profile.map(([radius, y]) => new Vector2(radius, y)),
    24,
  )
    .rotateZ(tilt)
    .rotateY(turn);

const BOWLS: readonly { tilt: number; turn: number; lift: number; profile: Profile }[] = [
  {
    tilt: 0.05,
    turn: 0,
    lift: 0,
    profile: [
      [0, 0],
      [0.22, 0],
      [0.34, 0.2],
      [0.42, 0.5],
      [0.4, 0.72],
      [0.3, 0.84],
      [0, 0.84],
    ],
  },
  {
    tilt: -0.22,
    turn: 1,
    lift: 0.82,
    profile: [
      [0, 0],
      [0.3, 0],
      [0.44, 0.18],
      [0.46, 0.36],
      [0.36, 0.5],
      [0, 0.52],
    ],
  },
  {
    tilt: 0.25,
    turn: 2,
    lift: 1.26,
    profile: [
      [0, 0],
      [0.24, 0],
      [0.4, 0.24],
      [0.43, 0.52],
      [0.34, 0.68],
      [0, 0.6],
    ],
  },
];

/** Tree of bowls by Hans Arp: three cut bowls above each other */
export function addBowlTree(
  group: Group,
  bronze: Material,
  [x, y, z]: readonly [number, number, number],
): void {
  for (const { tilt, turn, lift, profile } of BOWLS)
    addMesh(group, createBowl(tilt, turn, profile), bronze, [x, y + lift, z]);
}

/** Crowns of leaves: middle, width and height */
export type Crown = readonly [x: number, y: number, z: number, width: number, height: number];

/** Crowns of a hand-placed tree, their colours chosen by chance */
export function addCrowns(
  group: Group,
  trees: DistrictTrees,
  list: readonly Crown[],
  colors: readonly number[],
): void {
  const random = createRandomFor(list.length * 91);
  const mesh = addInstances(
    group,
    { geometry: trees.crown, material: trees.leaves },
    list.map(([x, y, z, width, height]) => ({
      at: [x, y, z] as const,
      turn: [0, random() * 7, 0] as const,
      size: [width, height, width] as const,
      color: colors[Math.floor(random() * colors.length)] ?? 0,
    })),
  );
  mesh.receiveShadow = false;
}
