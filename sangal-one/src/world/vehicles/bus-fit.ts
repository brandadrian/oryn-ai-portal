import {
  BoxGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  Group,
  type BufferGeometry,
  type CanvasTexture,
  type Material,
  type Object3D,
} from 'three';
import type { Ai } from '../../domain/traffic/traffic-world';
import type { VehicleType } from '../../domain/traffic/vehicle';
import { JOINT, type TailPart } from '../../domain/transit/bus-riding';
import { paintBusSigns } from './bus-signs';
import { createBusCards } from './bus-cards';

/** Number of folds of the bellows between two parts */
const FOLDS = 11;
const FOLD_HEIGHT = 1.72;
/** Fleet numbers start here for each kind of bus */
const NUMBER_BASE: Record<string, number> = { doppel: 131, gelenk: 104, bus: 218, post: 0 };

/** The measures of a bus part as the fitting needs them */
export interface BusType extends VehicleType {
  /** Number of the part behind the joint: 1 for the first tail */
  part?: number;
  /** Metres from the joint to the axle */
  axle?: number;
}

/** A part behind the first one: it follows the part in front and has its own body and bellows */
export interface BusTail extends TailPart {
  type: BusType;
  group: Group;
  folds: InstancedMesh;
  front: BusVehicle;
  left: number;
  readonly ai: Ai | null;
}

/** A bus of the traffic */
export interface BusVehicle {
  type: BusType;
  group: Object3D;
  x: number;
  z: number;
  a: number;
  v: number;
  left: number;
  ai: Ai | null;
  line?: unknown;
  plate?: number;
  number?: string;
  sign?: MeshBasicMaterial;
  tails?: BusTail[];
}

/** What the fitting of buses is made with; the game hands these in */
export interface BusKit {
  scene: Object3D;
  /** Bodies are built once for a kind and part; the cache is shared with the traffic */
  bodyCache: Record<string, BufferGeometry | undefined>;
  buildBody: (type: BusType, part: number) => BufferGeometry;
  paintwork: () => Material;
  /** The strip with the number plates that is part of the paintwork picture */
  plates: () => CanvasImageSource;
  plateCount: number;
  isHess: (type: BusType) => boolean;
  /** A texture of 1024 by 512 whose canvas is kept */
  signTexture: () => CanvasTexture;
  shadow: (parent: Object3D, width: number, depth: number) => void;
  addToFleet: (tail: BusTail) => void;
}

/** Fits buses with their signs and trailing parts, and draws the bellows between the parts */
export class BusFitter {
  readonly #kit: BusKit;
  readonly #cards = new Map<string, BufferGeometry>();
  readonly #fold = new BoxGeometry(2.4, 2.72, 0.1);
  readonly #foldMaterial = new MeshStandardMaterial({ color: 0x84868a, roughness: 0.9 });
  readonly #from = new Vector3();
  readonly #to = new Vector3();
  readonly #middle = new Vector3();
  readonly #place = new Vector3();
  readonly #size = new Vector3();
  readonly #turn = new Quaternion();
  readonly #matrix = new Matrix4();
  #count = 0;

  constructor(kit: BusKit) {
    this.#kit = kit;
  }

  #cardsOf(type: BusType, part: number): BufferGeometry {
    const key = type.kind + String(part);
    let cards = this.#cards.get(key);
    if (!cards) {
      cards = createBusCards(type, part, this.#kit.isHess(type));
      this.#cards.set(key, cards);
    }
    return cards;
  }

  /** Paints the signs of a bus again, for example after its line changed */
  paint(bus: BusVehicle, line: { ref: string; dest: string } | null): void {
    const { sign } = bus;
    if (!sign?.map) return;
    const canvas = sign.map.image as HTMLCanvasElement;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    paintBusSigns(pen, {
      kind: bus.type.kind,
      line: line && { ref: line.ref, destination: line.dest },
      number: bus.number ?? '',
      plate: bus.plate ?? 0,
      plateCount: this.#kit.plateCount,
      plates: this.#kit.plates(),
    });
    sign.map.needsUpdate = true;
  }

  /** Gives a bus its number, plate, signs and the parts behind the joints */
  fit(bus: BusVehicle): void {
    const { type } = bus;
    const count = this.#count++;
    bus.plate = count * 3 + 1;
    if ([2, 4].includes(bus.plate % 5)) bus.plate++;
    bus.number = String((NUMBER_BASE[type.kind] ?? 0) + count || '');
    bus.sign = new MeshBasicMaterial({ map: this.#kit.signTexture(), transparent: true, depthWrite: false });
    bus.group.add(new Mesh(this.#cardsOf(type, 0), bus.sign));
    this.paint(bus, null);
    if (type.tails)
      bus.tails = type.tails.map(([length, axle], i) => this.#createTail(bus, length, axle, i + 1));
  }

  #createTail(bus: BusVehicle, length: number, axle: number, part: number): BusTail {
    const { type } = bus;
    const tailType: BusType = {
      ...type,
      len: length,
      hl: length / 2,
      rear: length / 2,
      wb: 3.4,
      part,
      axle,
    };
    const group = new Group();
    this.#kit.scene.add(group);
    const key = type.kind + String(part);
    const body = (this.#kit.bodyCache[key] ??= this.#kit.buildBody(tailType, part));
    group.add(new Mesh(body, this.#kit.paintwork()), new Mesh(this.#cardsOf(tailType, part), bus.sign));
    this.#kit.shadow(group, type.wid * 1.7, length * 1.25);
    const folds = new InstancedMesh(this.#fold, this.#foldMaterial, FOLDS);
    folds.frustumCulled = false;
    this.#kit.scene.add(folds);
    // It belongs to the part in front: same trip, no traffic of its own
    const tail: BusTail = {
      type: tailType,
      group,
      folds,
      front: bus,
      x: bus.x,
      z: bus.z,
      a: bus.a,
      v: 0,
      left: 1,
      hitchX: 1e9,
      hitchZ: 0,
      axleX: 0,
      axleZ: 0,
      axle,
      get halfLength() {
        return tailType.hl;
      },
      get ai() {
        return bus.ai;
      },
    };
    this.#kit.addToFleet(tail);
    return tail;
  }

  /** The bellows of every tail reach from the back of the part in front to its own front */
  foldBellows(vehicles: Iterable<{ folds?: InstancedMesh }>): void {
    for (const vehicle of vehicles) {
      if (!vehicle.folds) continue;
      const tail = vehicle as BusTail;
      const front = tail.front;
      const ahead = front.tails?.[(tail.type.part ?? 0) - 2] ?? front;
      tail.folds.visible = tail.group.visible && ahead.group.visible;
      if (tail.folds.visible) this.#placeFolds(tail, ahead);
    }
  }

  #placeFolds(tail: BusTail, ahead: BusVehicle | BusTail): void {
    this.#from.set(0, FOLD_HEIGHT, ahead.type.hl).applyEuler(ahead.group.rotation).add(ahead.group.position);
    this.#to.set(0, FOLD_HEIGHT, -tail.type.hl).applyEuler(tail.group.rotation).add(tail.group.position);
    // The middle lies on the joint; the folds fan out between the two ends
    this.#middle
      .set(0, FOLD_HEIGHT, ahead.type.hl + JOINT)
      .applyEuler(ahead.group.rotation)
      .add(ahead.group.position);
    for (let i = 0; i < FOLDS; i++) {
      const share = (i + 0.5) / FOLDS;
      const near = (1 - share) * (1 - share);
      const mid = 2 * share * (1 - share);
      const far = share * share;
      this.#turn.slerpQuaternions(ahead.group.quaternion, tail.group.quaternion, share);
      this.#size.setScalar(i % 2 ? 0.955 : 1);
      this.#size.z = i % 2 ? 1.6 : 1;
      this.#place.set(
        this.#from.x * near + this.#middle.x * mid + this.#to.x * far,
        this.#from.y * near + this.#middle.y * mid + this.#to.y * far,
        this.#from.z * near + this.#middle.z * mid + this.#to.z * far,
      );
      this.#matrix.compose(this.#place, this.#turn, this.#size);
      tail.folds.setMatrixAt(i, this.#matrix);
    }
    tail.folds.instanceMatrix.needsUpdate = true;
  }
}
