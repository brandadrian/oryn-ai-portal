// Draws the street lamps and parked cars of a tile, each kind as one instanced mesh
import * as T from 'three';
import type { Furniture } from '../../domain/traffic/street-furniture';

const LAMP_PARTS = [
  [2.3, 0.11, 4.6, 0x3a3f42],
  [0.3, 0.2, 0.6, 0x3a3f42],
  [4.72, 0.62, 0.12, 0x2c3033],
  [4.6, 0.42, 0.14, 0xfff1cf],
] as const;

/** Pole, foot, head and light of a lamp, from the unit cylinder `slat` */
export function createLampGeometry(slat: T.BufferGeometry): T.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const color = new T.Color();
  for (const [y, w, h, paint] of LAMP_PARTS) {
    const part = slat.toNonIndexed();
    part.scale(w, h, w);
    part.translate(0, y, 0);
    color.set(paint);
    const position = part.attributes.position as T.BufferAttribute;
    positions.push(...position.array);
    normals.push(...(part.attributes.normal as T.BufferAttribute).array);
    for (let i = 0; i < position.count; i++) colors.push(color.r, color.g, color.b);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return geometry;
}

export interface FurnitureLook {
  lamp: T.BufferGeometry;
  lampMaterial: T.Material;
  car: () => T.BufferGeometry;
  carMaterial: T.Material;
  carType: { wb: number; hw: number };
  paints: readonly T.ColorRepresentation[];
}

function addInstances(
  group: T.Group,
  geometry: T.BufferGeometry,
  material: T.Material,
  count: number,
): T.InstancedMesh {
  const mesh = new T.InstancedMesh(geometry, material, count);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function drawCars(
  group: T.Group,
  place: T.Object3D,
  furniture: Furniture,
  look: FurnitureLook,
  y: (x: number, z: number) => number,
): void {
  const mesh = addInstances(group, look.car(), look.carMaterial, furniture.cars.length);
  const color = new T.Color();
  const l = look.carType.wb / 2;
  const w = look.carType.hw * 0.85;
  place.rotation.order = 'YXZ';
  furniture.cars.forEach(([x, z, a, , paint], i) => {
    const s = Math.sin(a);
    const e = Math.cos(a);
    const front = y(x + s * l, z - e * l);
    const back = y(x - s * l, z + e * l);
    place.position.set(x, (front + back) / 2, z);
    place.rotation.set(
      Math.atan2(front - back, l * 2),
      -a,
      Math.atan2(y(x + e * w, z + s * w) - y(x - e * w, z - s * w), w * 2),
    );
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
    mesh.setColorAt(i, color.set(look.paints[paint] ?? 0));
  });
  mesh.computeBoundingSphere();
}

/** Group with the lamps and cars; `y` gives the height of the ground */
export function drawFurniture(
  furniture: Furniture,
  look: FurnitureLook,
  y: (x: number, z: number) => number,
): T.Group {
  const group = new T.Group();
  // One helper for all instances, as Three.js takes a random number for every new object
  const place = new T.Object3D();
  if (furniture.lamps.length) {
    const mesh = addInstances(group, look.lamp, look.lampMaterial, furniture.lamps.length);
    furniture.lamps.forEach(([x, z], i) => {
      place.position.set(x, y(x, z), z);
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
    });
    mesh.computeBoundingSphere();
  }
  if (furniture.cars.length) drawCars(group, place, furniture, look, y);
  return group;
}
