// A car as a loaded model (FR-122): paint in the car's colour, tinted glass, lamps, wheels, driver and the
// form far away. The shape and the names of its parts: tools/models/car.py
import { Mesh, MeshStandardMaterial, type Object3D, type Texture } from 'three';

const WHEEL = /^(far-)?wheel-/;

const PAINT = { roughness: 0.3, metalness: 0.35 };
const TRIM = { roughness: 0.45, metalness: 0.15 };
const GLASS = { roughness: 0.05, metalness: 0.4, transparent: true, depthWrite: false };
const LAMP_GLOW = 0.5;

interface Materials {
  trim: MeshStandardMaterial;
  glass: MeshStandardMaterial;
  lamp: MeshStandardMaterial;
  paints: Map<string, MeshStandardMaterial>;
}
/** One set of materials for each picture, shared by all cars */
const materialSets = new WeakMap<Texture, Materials>();

export function materialsOf(map: Texture): Materials {
  let set = materialSets.get(map);
  if (!set) {
    set = {
      trim: new MeshStandardMaterial({ map, ...TRIM }),
      glass: new MeshStandardMaterial({ map, ...GLASS }),
      lamp: new MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: LAMP_GLOW,
      }),
      paints: new Map(),
    };
    materialSets.set(map, set);
  }
  return set;
}

export function paintOf(set: Materials, colour: string): MeshStandardMaterial {
  let paint = set.paints.get(colour);
  if (!paint) {
    paint = new MeshStandardMaterial({ color: colour, ...PAINT });
    set.paints.set(colour, paint);
  }
  return paint;
}

/** What a car does at this moment */
export interface CarState {
  /** From the camera, in metres */
  distance: number;
  /** Forwards, in metres per second */
  speed: number;
  seconds: number;
  hasDriver: boolean;
}

export interface CarModelDetail {
  colour: string;
  /** Up to this distance the whole car is shown, farther away the simple form */
  near: number;
}

function part(model: Object3D, name: string): Object3D {
  const found = model.getObjectByName(name);
  if (!found) throw new Error(`The car model has no part ${name}`);
  return found;
}

export function pictureOf(model: Object3D): Texture {
  const trim = part(model, 'trim');
  const map =
    trim instanceof Mesh && trim.material instanceof MeshStandardMaterial ? trim.material.map : null;
  if (!map) throw new Error('The car model has no picture');
  return map;
}

/** The names of the meshes start with what they are; those far away have `far-` in front */
function dress(model: Object3D, colour: string): void {
  const set = materialsOf(pictureOf(model));
  const paint = paintOf(set, colour);
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const name = object.name.replace('far-', '');
    if (name.startsWith('paint')) object.material = paint;
    else if (name.startsWith('glass')) object.material = set.glass;
    else object.material = name.startsWith('lamp') ? set.lamp : set.trim;
  });
}

export class CarModel {
  readonly root: Object3D;
  readonly #detail: CarModelDetail;
  readonly #near: Object3D;
  readonly #far: Object3D;
  readonly #driver: Object3D;
  readonly #wheels: Object3D[] = [];

  constructor(model: Object3D, detail: CarModelDetail) {
    dress(model, detail.colour);
    this.root = model;
    this.#detail = detail;
    this.#near = part(model, 'near');
    this.#far = part(model, 'far');
    this.#driver = part(model, 'driver');
    model.traverse((object) => {
      if (WHEEL.test(object.name)) this.#wheels.push(object);
    });
    // Only the parked ones use this form, see parked-cars.ts
    part(model, 'parked').visible = false;
    this.#showForm(0);
  }

  #showForm(distance: number): void {
    this.#near.visible = distance <= this.#detail.near;
    this.#far.visible = !this.#near.visible;
  }

  update({ distance, speed, seconds, hasDriver }: CarState): void {
    this.#showForm(distance);
    this.#driver.visible = hasDriver;
    // A wheel turns about its own middle, as high above the road as it is large
    for (const wheel of this.#wheels) wheel.rotation.x -= (speed * seconds) / wheel.position.y;
  }
}
