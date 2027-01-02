// A bus or a part of one as a loaded model (FR-087): glass, lacquer and lamps, doors, wheels, current collectors
// and the form far away. The shapes and the names of their parts: tools/models/buses.py
import { Mesh, MeshStandardMaterial, type Object3D, type Texture } from 'three';

const DOOR_SECONDS = 1.1;
/** How far each wing of a door moves along the bus and out of the side, in metres */
const DOOR_SLIDE = 0.5;
const DOOR_OUT = 0.09;
const WHEEL_RADIUS_M = 0.48;
const DOOR = /^door-\d-([ab])$/;
const WHEEL = /^(far-)?wheel-/;

const LACQUER = { roughness: 0.34, metalness: 0.1 };
const GLASS = { roughness: 0.05, metalness: 0.4, transparent: true, depthWrite: false };
const LAMP_GLOW = 0.6;

interface Materials {
  lacquer: MeshStandardMaterial;
  glass: MeshStandardMaterial;
  lamp: MeshStandardMaterial;
}
/** One set of materials for each picture, shared by all buses */
const materialSets = new WeakMap<Texture, Materials>();

export function materialsOf(map: Texture): Materials {
  let set = materialSets.get(map);
  if (!set) {
    set = {
      lacquer: new MeshStandardMaterial({ map, ...LACQUER }),
      glass: new MeshStandardMaterial({ map, ...GLASS }),
      lamp: new MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: LAMP_GLOW,
      }),
    };
    materialSets.set(map, set);
  }
  return set;
}

/** What a bus does at this moment */
export interface BusState {
  /** From the camera, in metres */
  distance: number;
  /** Forwards, in metres per second */
  speed: number;
  seconds: number;
  isAtStop: boolean;
  hasDriver: boolean;
}

export interface BusModelDetail {
  /** Passengers and handrails are shown */
  hasExtras: boolean;
  /** Up to this distance the whole bus is shown, farther away the simple form */
  near: number;
  /** The current collectors stand on this part */
  hasPoles?: boolean;
}

function part(model: Object3D, name: string): Object3D {
  const found = model.getObjectByName(name);
  if (!found) throw new Error(`The bus model has no part ${name}`);
  return found;
}

export function picture(model: Object3D): Texture {
  const body = part(model, 'body');
  const map =
    body instanceof Mesh && body.material instanceof MeshStandardMaterial ? body.material.map : null;
  if (!map) throw new Error('The bus model has no picture');
  return map;
}

function paint(model: Object3D): void {
  const { lacquer, glass, lamp } = materialsOf(picture(model));
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (object.name.startsWith('glass')) object.material = glass;
    else object.material = object.name.startsWith('lamp') ? lamp : lacquer;
  });
}

export class BusModel {
  readonly root: Object3D;
  readonly #detail: BusModelDetail;
  readonly #near: Object3D;
  readonly #far: Object3D;
  /** Only the first part of a bus has one */
  readonly #driver: Object3D | undefined;
  readonly #doors: { door: Object3D; x: number; z: number; way: number }[];
  readonly #wheels: Object3D[];
  #open = 0;

  constructor(model: Object3D, detail: BusModelDetail) {
    paint(model);
    this.root = model;
    this.#detail = detail;
    this.#near = part(model, 'near');
    this.#far = part(model, 'far');
    this.#driver = model.getObjectByName('driver');
    const poles = model.getObjectByName('poles');
    if (poles) poles.visible = detail.hasPoles ?? false;
    part(model, 'extras').visible = detail.hasExtras;
    this.#doors = [];
    this.#wheels = [];
    model.traverse((object) => {
      const wing = DOOR.exec(object.name)?.[1];
      // Wing a is the front one, the front of a vehicle is towards -z
      const way = wing === 'a' ? -1 : 1;
      if (wing) this.#doors.push({ door: object, x: object.position.x, z: object.position.z, way });
      if (WHEEL.test(object.name)) this.#wheels.push(object);
    });
    this.#showForm(0);
  }

  /** How far the doors are open, from 0 to 1 */
  get openness(): number {
    return this.#open;
  }

  #showForm(distance: number): void {
    this.#near.visible = distance <= this.#detail.near;
    this.#far.visible = !this.#near.visible;
  }

  update({ distance, speed, seconds, isAtStop, hasDriver }: BusState): void {
    this.#showForm(distance);
    if (this.#driver) this.#driver.visible = hasDriver;
    const turn = (speed * seconds) / WHEEL_RADIUS_M;
    for (const wheel of this.#wheels) wheel.rotation.x -= turn;
    const step = seconds / DOOR_SECONDS;
    this.#open = Math.max(0, Math.min(1, this.#open + (isAtStop ? step : -step)));
    for (const { door, x, z, way } of this.#doors) {
      // First out of the side, then along the bus
      door.position.x = x + DOOR_OUT * Math.min(1, this.#open * 4);
      door.position.z = z + way * DOOR_SLIDE * this.#open;
    }
  }
}
