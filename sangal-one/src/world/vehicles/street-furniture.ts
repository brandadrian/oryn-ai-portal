// Draws the street lamps and parked cars of a tile, each kind as one instanced mesh
import * as THREE from 'three';
import type { Furniture } from '../../domain/traffic/street-furniture';

/** Name of the mesh with the plain parked cars, for the models that stand in for them nearby */
export const PARKED_CARS = 'parked-cars';

const LAMP_PARTS = [
  [2.3, 0.11, 4.6, 0x3a3f42],
  [0.3, 0.2, 0.6, 0x3a3f42],
  [4.72, 0.62, 0.12, 0x2c3033],
  [4.6, 0.42, 0.14, 0xfff1cf],
] as const;

/** Pole, foot, head and light of a lamp, from the unit cylinder `slat` */
export function createLampGeometry(slat: THREE.BufferGeometry): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const color = new THREE.Color();
  for (const [y, width, height, paint] of LAMP_PARTS) {
    const part = slat.toNonIndexed();
    part.scale(width, height, width);
    part.translate(0, y, 0);
    color.set(paint);
    const position = part.attributes.position as THREE.BufferAttribute;
    positions.push(...position.array);
    normals.push(...(part.attributes.normal as THREE.BufferAttribute).array);
    for (let i = 0; i < position.count; i++) colors.push(color.r, color.g, color.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

export interface FurnitureLook {
  lamp: THREE.BufferGeometry;
  lampMaterial: THREE.Material;
  car: () => THREE.BufferGeometry;
  carMaterial: THREE.Material;
  carType: { wb: number; hw: number };
  paints: readonly THREE.ColorRepresentation[];
}

function addInstances(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  count: number,
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

const BAY = { width: 2, length: 5.4, lift: 0.125, color: 0x6c6a67 };
const BAY_MATERIAL = new THREE.MeshStandardMaterial({
  color: BAY.color,
  roughness: 0.95,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});

const createBay = (): THREE.BufferGeometry =>
  new THREE.PlaneGeometry(BAY.width, BAY.length).rotateX(-Math.PI / 2).translate(0, BAY.lift, 0);

function drawCars(
  group: THREE.Group,
  place: THREE.Object3D,
  furniture: Furniture,
  look: FurnitureLook,
  y: (x: number, z: number) => number,
): void {
  const mesh = addInstances(group, look.car(), look.carMaterial, furniture.cars.length);
  // Asphalt under each car, tilted like the car, over kerb and sidewalk
  const bays = addInstances(group, createBay(), BAY_MATERIAL, furniture.cars.length);
  const color = new THREE.Color();
  const len = look.carType.wb / 2;
  const width = look.carType.hw * 0.85;
  place.rotation.order = 'YXZ';
  furniture.cars.forEach(([x, z, angle, , paint], i) => {
    const side = Math.sin(angle);
    const entry = Math.cos(angle);
    const front = y(x + side * len, z - entry * len);
    const back = y(x - side * len, z + entry * len);
    place.position.set(x, (front + back) / 2, z);
    place.rotation.set(
      Math.atan2(front - back, len * 2),
      -angle,
      Math.atan2(y(x + entry * width, z + side * width) - y(x - entry * width, z - side * width), width * 2),
    );
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
    mesh.setColorAt(i, color.set(look.paints[paint] ?? 0));
    bays.setMatrixAt(i, place.matrix);
  });
  bays.castShadow = false;
  bays.computeBoundingSphere();
  mesh.computeBoundingSphere();
}

/** Group with the lamps and cars; `y` gives the height of the ground */
export function drawFurniture(
  furniture: Furniture,
  look: FurnitureLook,
  y: (x: number, z: number) => number,
): THREE.Group {
  const group = new THREE.Group();
  // One helper for all instances, as Three.js takes a random number for every new object
  const place = new THREE.Object3D();
  if (furniture.lamps.length) {
    const mesh = addInstances(group, look.lamp, look.lampMaterial, furniture.lamps.length);
    furniture.lamps.forEach(([x, z], i) => {
      place.position.set(x, y(x, z), z);
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
    });
    mesh.computeBoundingSphere();
  }
  if (furniture.cars.length) {
    const at = group.children.length;
    drawCars(group, place, furniture, look, y);
    const cars = group.children[at];
    if (cars) cars.name = PARKED_CARS;
  }
  return group;
}
