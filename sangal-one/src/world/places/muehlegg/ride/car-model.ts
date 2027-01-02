// The red car as a body of its own, so that it can move. Local: x to the side, y up, z uphill
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  type Material,
  type Object3D,
} from 'three';
import { createSurface } from '../../../rendering/materials';
import { mergeMeshes } from '../../../rendering/merge-meshes';
import type { CarMaterials } from '../materials';

const LENGTH = 5.4;
const HALF_WIDTH = 1.16;
const EAVE = 2.25;
const DOOR_W = 0.7;
const END = LENGTH / 2;

type Vec = readonly [x: number, y: number, z: number];

export interface RideCar {
  group: Group;
  /** 0 closed to 1 open */
  setDoors: (open: number) => void;
}

type Add = (size: Vec, at: Vec, material: Material, parent: Object3D) => Mesh;

const add: Add = (size, at, material, parent) => {
  const mesh = new Mesh(new BoxGeometry(...size), material);
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
};

/** Doors at both ends, two leaves that slide apart. The leaves of one side move together */
function createDoors(group: Group, red: Material, dark: Material, glass: Material) {
  const leaves = [-1, 1].map((side) => {
    const leaf = new Group();
    for (const z of [-END, END]) {
      const post = (HALF_WIDTH - DOOR_W) / 2;
      add([0.1, EAVE, 0.1], [side * (HALF_WIDTH - 0.05), EAVE / 2, z], red, group);
      add([post * 2, 1.9, 0.04], [side * (DOOR_W + post), 1.0, z], glass, group);
      add([DOOR_W - 0.02, 2.0, 0.04], [0, 1.02, z], glass, leaf);
      for (const x of [-DOOR_W / 2 + 0.02, DOOR_W / 2 - 0.02])
        add([0.05, 2.05, 0.06], [x, 1.03, z], dark, leaf);
      add([DOOR_W, 0.2, 0.06], [0, 0.1, z], red, leaf);
    }
    mergeMeshes(leaf);
    leaf.position.x = (side * DOOR_W) / 2;
    group.add(leaf);
    return { mesh: leaf, side };
  });
  for (const z of [-END, END]) add([2 * HALF_WIDTH, EAVE - 2.1, 0.08], [0, (EAVE + 2.1) / 2, z], red, group);
  return leaves;
}

export function createRideCar(materials: CarMaterials): RideCar {
  const group = new Group();
  // Clearer than the glass seen from the street, so that one can look out
  const glass = materials.glass.clone();
  glass.opacity = 0.2;
  const red = materials.red;
  const dark = createSurface(null, 0x2a2e31);
  const floor = createSurface(null, 0x55595a);
  const steel = createSurface(null, 0xc9cdcd);
  add([2 * HALF_WIDTH, 0.12, LENGTH], [0, -0.06, 0], floor, group);
  add([1.7, 0.34, LENGTH - 0.2], [0, -0.3, 0], dark, group);
  for (const side of [-HALF_WIDTH, HALF_WIDTH]) {
    add([0.06, 0.5, LENGTH], [side, 0.25, 0], red, group);
    add([0.06, EAVE - 1.9, LENGTH], [side, 2.07, 0], red, group);
    for (const z of [-END + 0.07, 0, END - 0.07]) add([0.08, EAVE, 0.12], [side, EAVE / 2, z], red, group);
    add([0.05, 1.4, LENGTH - 0.1], [side, 1.2, 0], glass, group);
    add([0.05, 0.05, LENGTH - 0.4], [side * 0.93, 0.95, 0], steel, group);
    const words = new Mesh(new PlaneGeometry(1.5, 0.35), materials.text);
    words.position.set(side * 1.04, 2.07, 1.5);
    words.rotation.y = (Math.sign(side) * Math.PI) / 2;
    group.add(words);
  }

  const leaves = createDoors(group, materials.red, dark, glass);

  // Curved grey roof
  const roof = new Mesh(
    new CylinderGeometry(1, 1, LENGTH + 0.24, 16, 1, false, -Math.PI / 2, Math.PI),
    materials.roof,
  );
  roof.rotation.x = -Math.PI / 2;
  roof.scale.set(HALF_WIDTH * 1.04, 1, 0.5);
  roof.position.y = EAVE;
  group.add(roof);
  const ceiling = createSurface(null, 0xd9dcd9);
  ceiling.emissive.set(0x6d6a60);
  add([2 * HALF_WIDTH - 0.1, 0.04, LENGTH - 0.1], [0, EAVE - 0.03, 0], ceiling, group);
  mergeMeshes(group);

  return {
    group,
    setDoors: (open) => {
      for (const { mesh, side } of leaves) mesh.position.x = side * (DOOR_W / 2 + open * DOOR_W * 0.9);
    },
  };
}
