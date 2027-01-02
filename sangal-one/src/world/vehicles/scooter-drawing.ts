// Drawing of the rental scooters: parked ones as instances nearest to the player first, the ridden one as a group
// with a turning fork and wheels.
import * as THREE from 'three';
import type { ScootersContent } from '../../content/schemas/scooters';
import type { ScooterGeometries } from './scooter-parts';

const SHADOW_SIZE_M: [number, number] = [0.62, 1.6];
const SHADOW_HEIGHT_M = 0.03;

export interface DrawnScooter {
  x: number;
  z: number;
  livery: number;
  isShown: boolean;
  group: THREE.Object3D;
}

export interface ParkedScooters {
  draw: (scooters: readonly DrawnScooter[], player: { x: number; z: number }, ridden: unknown) => void;
}

export function createParkedScooters(
  geometries: readonly ScooterGeometries[],
  materials: { scooter: THREE.Material; shadow: THREE.Material },
  scene: THREE.Object3D,
  maxDrawn: number,
): ParkedScooters {
  const createInstances = (geometry: THREE.BufferGeometry, material: THREE.Material, castShadow: boolean) => {
    const instances = new THREE.InstancedMesh(geometry, material, maxDrawn);
    instances.count = 0;
    instances.frustumCulled = false;
    instances.matrixAutoUpdate = false;
    instances.castShadow = castShadow;
    instances.receiveShadow = castShadow;
    scene.add(instances);
    return instances;
  };
  const shadowGeometry = new THREE.PlaneGeometry(...SHADOW_SIZE_M)
    .rotateX(-Math.PI / 2)
    .translate(0, SHADOW_HEIGHT_M, 0);
  const byLivery = geometries.map(({ parked }) => createInstances(parked, materials.scooter, true));
  const shadows = createInstances(shadowGeometry, materials.shadow, false);
  const layers = [...byLivery, shadows];
  return {
    draw(scooters, player, ridden) {
      const distance = ({ x, z }: DrawnScooter) => Math.hypot(x - player.x, z - player.z);
      const nearestFirst = scooters
        .filter((scooter) => scooter.isShown && scooter !== ridden)
        .sort((first, second) => distance(first) - distance(second))
        .slice(0, maxDrawn);
      for (const layer of layers) layer.count = 0;
      for (const scooter of nearestFirst) {
        scooter.group.updateMatrix();
        for (const layer of [byLivery[scooter.livery], shadows])
          if (layer) layer.setMatrixAt(layer.count++, scooter.group.matrix);
      }
      for (const layer of layers) layer.instanceMatrix.needsUpdate = true;
    },
  };
}

export type RiddenPartName = 'body' | 'fork' | 'frontWheel' | 'rearWheel';

export interface RiddenScooter {
  group: THREE.Group;
  steering: THREE.Group;
  parts: Record<RiddenPartName, THREE.Mesh>;
  /** Shows the livery of a scooter on the ridden model */
  wear: (geometries: ScooterGeometries) => void;
}

function addMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  parent: THREE.Object3D,
  position: THREE.Vector3Tuple = [0, 0, 0],
): THREE.Mesh {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(...position);
  parent.add(part);
  part.castShadow = part.receiveShadow = true;
  return part;
}

export function createRiddenScooter(
  geometries: ScooterGeometries,
  material: THREE.Material,
  model: ScootersContent['model'],
  addShadow: (parent: THREE.Object3D, width: number, depth: number) => void,
): RiddenScooter {
  const group = new THREE.Group();
  const steering = new THREE.Group();
  const parts = {
    body: addMesh(geometries.body, material, group),
    fork: addMesh(geometries.fork, material, steering),
    frontWheel: addMesh(geometries.frontWheel, material, steering),
    rearWheel: addMesh(geometries.rearWheel, material, group, [0, model.rearWheel.y, model.rearWheel.z]),
  };
  steering.position.set(...model.steeringPivot);
  parts.frontWheel.position.set(0, model.frontWheel.y, model.frontWheel.z).sub(steering.position);
  group.add(steering);
  group.visible = false;
  addShadow(group, SHADOW_SIZE_M[0] * 1.2, SHADOW_SIZE_M[1]);
  return {
    group,
    steering,
    parts,
    wear(livery) {
      for (const name of Object.keys(parts) as RiddenPartName[]) parts[name].geometry = livery[name];
    },
  };
}
