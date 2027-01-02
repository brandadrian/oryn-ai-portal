// People on the seats of buses, trains and cars (FR-087, FR-088, FR-122). All figures of one kind are one
// instanced mesh, so a full bus costs no more draw calls than one driver. Shapes: tools/models/seated_people.py
import {
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';

const PASSENGERS = [
  'passenger-man',
  'passenger-man-older',
  'passenger-woman',
  'passenger-woman-bob',
] as const;
const DRIVERS = ['driver-man-older', 'driver-woman'] as const;
/** The picture holds two looks of every figure, one above the other */
const LOOKS = 2;
/** Names of the empty objects in the vehicles where somebody sits */
const SEAT = /^(seat-\d+|driver)$/;
const ROUGHNESS = 0.82;

export interface SeatedDetail {
  /** Most people at the same time */
  most: number;
  /** Farther from the camera the seats are empty, in metres */
  near: number;
}

interface Seat {
  place: Object3D;
  /** From the vehicle to the seat, they never move against each other */
  matrix: Matrix4;
  figure: string;
  look: number;
}
interface Vehicle {
  root: Object3D;
  seats: Seat[];
}
interface Sitter {
  seat: Seat;
  matrix: Matrix4;
  away: number;
}

/** Whether the object and everything around it is shown, up to `top` */
function isShownIn(object: Object3D, top: Object3D): boolean {
  for (let at: Object3D | null = object; at && at !== top; at = at.parent) if (!at.visible) return false;
  return true;
}

function topOf(object: Object3D): Object3D {
  let top = object;
  while (top.parent) top = top.parent;
  return top;
}

/** Moves the picture to the look of the person */
function paintFor(original: MeshStandardMaterial): MeshStandardMaterial {
  const paint = new MeshStandardMaterial({ map: original.map, roughness: ROUGHNESS });
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float look;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.y += look / ${LOOKS.toFixed(1)};`);
  };
  return paint;
}

export class SeatedPeople {
  readonly root = new Group();
  readonly #detail: SeatedDetail;
  readonly #meshes = new Map<string, InstancedMesh>();
  readonly #vehicles = new Set<Vehicle>();
  #passengers = 0;
  #drivers = 0;

  constructor(detail: SeatedDetail) {
    this.#detail = detail;
  }

  /** The figures, as soon as they are loaded. Until then the seats stay empty */
  dress(model: Object3D): void {
    let paint: MeshStandardMaterial | null = null;
    model.traverse((object) => {
      if (!(object instanceof Mesh) || !(object.material instanceof MeshStandardMaterial)) return;
      paint ??= paintFor(object.material);
      const geometry = (object.geometry as BufferGeometry).clone();
      const look = new InstancedBufferAttribute(new Float32Array(this.#detail.most), 1);
      geometry.setAttribute('look', look.setUsage(DynamicDrawUsage));
      const mesh = new InstancedMesh(geometry, paint, this.#detail.most);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.visible = false;
      // The people are spread over the city and chosen by their distance
      mesh.frustumCulled = false;
      this.#meshes.set(object.name, mesh);
      this.root.add(mesh);
    });
  }

  /** Puts people on the free seats of a vehicle that already stands in the scene */
  add(root: Object3D): void {
    root.updateWorldMatrix(true, true);
    const back = root.matrixWorld.clone().invert();
    const seats: Seat[] = [];
    root.traverse((place) => {
      if (!SEAT.test(place.name)) return;
      const matrix = back.clone().multiply(place.matrixWorld);
      seats.push({ place, matrix, ...this.#next(place.name === 'driver') });
    });
    if (seats.length) this.#vehicles.add({ root, seats });
  }

  /** The next person, so that neighbours differ */
  #next(isDriver: boolean): { figure: string; look: number } {
    const figures = isDriver ? DRIVERS : PASSENGERS;
    const number = isDriver ? this.#drivers++ * 3 : this.#passengers++ * 5;
    const figure = figures[number % figures.length] ?? figures[0];
    return { figure, look: Math.floor(number / figures.length) % LOOKS };
  }

  /** Call when the vehicles stand where they are in this picture */
  update(camera: Vector3): void {
    if (!this.#meshes.size) return;
    for (const mesh of this.#meshes.values()) mesh.count = 0;
    const scene = topOf(this.root);
    const sitters = [...this.#vehicles].flatMap((vehicle) => this.#sittersOf(vehicle, scene, camera));
    sitters.sort((first, second) => first.away - second.away);
    for (const { seat, matrix } of sitters.slice(0, this.#detail.most)) {
      const mesh = this.#meshes.get(seat.figure);
      if (!mesh) continue;
      mesh.setMatrixAt(mesh.count, matrix);
      mesh.geometry.getAttribute('look').setX(mesh.count, seat.look);
      mesh.count++;
    }
    for (const mesh of this.#meshes.values()) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.getAttribute('look').needsUpdate = true;
    }
  }

  #sittersOf(vehicle: Vehicle, scene: Object3D, camera: Vector3): Sitter[] {
    const { root, seats } = vehicle;
    // A tile that was taken away took its vehicles along
    if (topOf(root) !== scene) {
      this.#vehicles.delete(vehicle);
      return [];
    }
    if (!isShownIn(root, scene)) return [];
    root.updateWorldMatrix(true, false);
    return seats.flatMap((seat) => {
      if (!isShownIn(seat.place, root)) return [];
      const matrix = root.matrixWorld.clone().multiply(seat.matrix);
      const away = camera.distanceTo(new Vector3().setFromMatrixPosition(matrix));
      return away < this.#detail.near ? [{ seat, matrix, away }] : [];
    });
  }
}
