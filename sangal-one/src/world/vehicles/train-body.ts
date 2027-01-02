import {
  BoxGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { TRACK_KIND, trackSpot, type Track } from '../../domain/transit/track';
import { drawCar } from './train-car';
import { GREY, PARTS } from './train-model';
import type { ModelRun, TrainCarMesh, TrainKit, TrainModel, TrainVehicle } from './train-types';
import { TangoLoader } from './tango-loading';
import { TANGO_NOSE } from './tango-model';
import { createTrainSigns, drawOpenDoor } from './train-signs';
import type { SignTexture } from './sign-texture';
import { paintSignTexture } from './train-paint';

/** The order of the pieces of a train, front to back; the back half is the front half turned round */
const ORDER = [0, 1, 2, 2, 1, 0] as const;
const FIRST_OF_BACK = 3;
/** Where the bogies stand and the distance of each piece behind the front, in metres */
const BOGIES = [
  [1, 13.74, 0, 1],
  [4, 38.86, 2, 3],
] as const;
const ENDS = [
  [0, 3.85, 0, -1.79, 1],
  [2, 23.36, 1, 2.44, -1],
  [3, 29.24, 2, -2.44, 1],
  [5, 48.75, 3, 1.79, -1],
] as const;
const MIDDLES = [5.64, 13.74, 20.92, 31.68, 38.86, 46.96] as const;
/** Bogie joints lie this far from the middle of the bogie piece */
const JOINT_OFFSET = 2.19;
/** The map ends here; pieces beyond are hidden */
const MAP_EAST = 2253;
const MAP_SOUTH = 2983;
const GLASS_CLEAR_RANGE = 90;
const SIGN_RANGE = 200;
const FOLD_COUNT = 5;

const clamp = (low: number, value: number, high: number): number => Math.max(low, Math.min(high, value));

/** The six pieces of a train, shown for a run and moved along its track */
export class TrainBody {
  readonly #kit: TrainKit;
  readonly #shapes = new Map<string, BufferGeometry>();
  readonly #pairs = new Map<string, { body: BufferGeometry; glass: BufferGeometry }>();
  readonly #clear = new MeshStandardMaterial({
    color: 0x26343c,
    transparent: true,
    opacity: 0.74,
    roughness: 0.15,
    side: DoubleSide,
    depthWrite: false,
  });
  readonly #dark = new MeshStandardMaterial({ color: 0x26323a, roughness: 0.25, side: DoubleSide });
  readonly #fold = new BoxGeometry(2.12, 2.85, 1);
  readonly #foldMaterial = new MeshStandardMaterial({ color: 0x2d3134, roughness: 0.9 });
  readonly #farRange: number;
  readonly #tango: TangoLoader;
  readonly #at = new Vector3();
  readonly #to = new Vector3();
  readonly #dir = new Vector3();
  readonly #matrix = new Matrix4();
  readonly #turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
  readonly #first = new Quaternion();
  readonly #second = new Quaternion();
  readonly #scale = new Vector3(1, 1, 0.66);
  readonly #joints = [0, 1, 2, 3].map(() => new Vector3());

  constructor(kit: TrainKit) {
    this.#kit = kit;
    this.#farRange = kit.detailed ? GLASS_CLEAR_RANGE : 0;
    this.#tango = new TangoLoader(kit, FIRST_OF_BACK, this.#dressModel.bind(this));
  }

  #shape(part: number, tail: boolean, yellow: boolean): { body: BufferGeometry; glass: BufferGeometry } {
    const key = String(part) + '|' + String(tail) + String(yellow);
    let shape = this.#pairs.get(key);
    if (!shape) {
      const body = this.#kit.bodywork();
      const glass = this.#kit.bodywork();
      drawCar({ part, tail, yellow, detailed: this.#kit.detailed, lamp: this.#kit.lamp }, body, glass);
      shape = { body: body.done() as BufferGeometry, glass: glass.done() as BufferGeometry };
      this.#pairs.set(key, shape);
    }
    return shape;
  }

  #doorShape(part: number, side: number): BufferGeometry {
    const key = 'door' + String(part) + String(side);
    let shape = this.#shapes.get(key);
    if (!shape) {
      const body = this.#kit.bodywork();
      drawOpenDoor(part, side, body, GREY);
      shape = body.done() as BufferGeometry;
      this.#shapes.set(key, shape);
    }
    return shape;
  }

  #signShape(part: number, yellow: boolean, isModel = false): BufferGeometry {
    const key = 'sign' + String(part) + String(yellow) + String(isModel);
    let shape = this.#shapes.get(key);
    if (!shape) {
      shape = createTrainSigns(part, yellow, isModel ? TANGO_NOSE : undefined);
      this.#shapes.set(key, shape);
    }
    return shape;
  }

  /** A train of six pieces. Each piece counts as a vehicle for traffic and passers-by. */
  create(): TrainModel {
    const sign = new MeshBasicMaterial({
      map: this.#kit.signTexture(),
      transparent: true,
      depthWrite: false,
    });
    const root = new Group();
    this.#kit.scene.add(root);
    const cars = ORDER.map((part, i) => this.#createCar(root, sign, part, i));
    const lead = cars[0]?.ve;
    if (!lead) throw new Error('A train has pieces');
    cars.forEach((car, i) => {
      if (i > 0) car.ve.front = lead;
    });
    const folds = new InstancedMesh(this.#fold, this.#foldMaterial, FOLD_COUNT);
    folds.frustumCulled = false;
    root.add(folds);
    const model: TrainModel = { sign, root, run: null, inFleet: false, cars, lead, folds };
    for (const car of cars) car.ve.rail = model;
    return model;
  }

  #dressModel(car: TrainCarMesh): void {
    if (!car.model) return;
    const isYellow = car.isYellow ?? false;
    car.model.showYellow(isYellow);
    car.text.geometry = this.#signShape(car.part, isYellow, true);
  }

  #createCar(root: Group, sign: Material, part: number, index: number): TrainCarMesh {
    const info = PARTS[part];
    if (!info) throw new Error('No such piece ' + String(part));
    const group = new Group();
    const add = (geometry: BufferGeometry, material: Material): Mesh => {
      const mesh = new Mesh(geometry, material);
      group.add(mesh);
      return mesh;
    };
    root.add(group);
    const shape = this.#shape(part, index >= FIRST_OF_BACK, false);
    const body = add(shape.body, this.#kit.paintwork);
    const glass = add(shape.glass, this.#dark);
    const text = add(this.#signShape(part, false), sign);
    this.#kit.shadow(group, 4, info.len * 1.16);
    body.castShadow = false;
    const doors = info.door
      ? [1, -1].map((side) => {
          const door = add(this.#doorShape(part, side), this.#kit.paintwork);
          door.visible = false;
          return door;
        })
      : null;
    const ve: TrainVehicle = {
      type: { ...this.#kit.vehicleType, len: info.len, hl: info.len / 2 },
      group: new Group(),
      x: 9e4,
      z: 9e4,
      a: 0,
      v: 0,
      y: null,
      ai: this.#kit.driverAi,
      left: 1,
      rail: undefined as unknown as TrainModel,
    };
    return { part, g: group, body, glass, text, doors, ve };
  }

  /** Shows a run with this model: picture, shapes by direction and the line for the riders */
  dress(model: TrainModel, run: ModelRun): void {
    model.run = run;
    run.model = model;
    paintSignTexture(model.sign.map as SignTexture, {
      ref: run.ref,
      destination: run.dest,
      unitName: this.#kit.unitNames[run.unit] ?? '',
      unit: run.unit,
    });
    model.root.visible = true;
    model.cars.forEach((car, i) => {
      const yellow = run.dir ? i >= FIRST_OF_BACK : i < FIRST_OF_BACK;
      const shape = this.#shape(car.part, i >= FIRST_OF_BACK, yellow);
      car.body.geometry = shape.body;
      car.glass.geometry = shape.glass;
      car.text.geometry = this.#signShape(car.part, yellow);
      car.isYellow = yellow;
      this.#dressModel(car);
    });
    model.lead.type.name = this.#kit.rideText(run);
    model.lead.line = {
      L: { colour: run.colour, stops: run.stops },
      ref: run.ref,
      dest: run.dest,
      s: 0,
      wait: 0,
      served: null,
    };
  }

  /** Takes a run from the model and hides it. The model leaves the fleet separately. */
  undress(model: TrainModel): void {
    if (model.run) model.run.model = null;
    model.run = null;
    model.root.visible = false;
  }

  #placeCar(car: TrainCarMesh, index: number, place: readonly [number, number, number], speed: number): void {
    const heading = Math.atan2(this.#dir.x, -this.#dir.z);
    const pitch = Math.asin(clamp(-1, this.#dir.y, 1));
    const back = index >= FIRST_OF_BACK;
    car.g.position.set(...place);
    car.g.rotation.set(back ? -pitch : pitch, -heading + (back ? Math.PI : 0), 0, 'YXZ');
    Object.assign(car.ve, { x: place[0], z: place[2], a: heading, v: speed, y: place[1] });
  }

  #setVec(target: Vector3, spot: readonly [number, number, number]): Vector3 {
    return target.set(spot[0], spot[1], spot[2]);
  }

  /** Bogies stand on the middle of the bogie pieces; the joints follow the short middle pieces */
  #placeBogies(model: TrainModel, track: Track, run: ModelRun): void {
    for (const [index, behind, low, high] of BOGIES) {
      const front = this.#setVec(this.#at, trackSpot(track, run.s - behind + 1.2));
      const back = this.#setVec(this.#to, trackSpot(track, run.s - behind - 1.2));
      this.#dir.subVectors(front, back).normalize();
      this.#setVec(this.#to, trackSpot(track, run.s - behind));
      this.#joints[low]?.copy(this.#to).addScaledVector(this.#dir, JOINT_OFFSET);
      this.#joints[high]?.copy(this.#to).addScaledVector(this.#dir, -JOINT_OFFSET);
      const car = model.cars[index];
      if (car) this.#placeCar(car, index, [this.#to.x, this.#to.y, this.#to.z], run.v);
    }
    for (const [index, behind, joint, offset, flip] of ENDS) {
      const anchor = this.#joints[joint];
      const car = model.cars[index];
      if (!anchor || !car) continue;
      this.#setVec(this.#at, trackSpot(track, run.s - behind));
      this.#dir.subVectors(this.#at, anchor).multiplyScalar(flip).normalize();
      const place: [number, number, number] = [
        this.#at.x + this.#dir.x * offset,
        this.#at.y + this.#dir.y * offset,
        this.#at.z + this.#dir.z * offset,
      ];
      this.#placeCar(car, index, place, run.v);
    }
  }

  /** How much of a piece is shown from the distance of the camera */
  #showDetail(model: TrainModel, car: TrainCarMesh): void {
    const away = Math.hypot(
      car.g.position.x - this.#kit.cameraPosition.x,
      car.g.position.z - this.#kit.cameraPosition.z,
    );
    car.glass.material = away < this.#farRange ? this.#clear : this.#dark;
    car.text.visible = away < SIGN_RANGE;
    car.model?.update(away);
    this.#tango.loadWhenNear(model, away);
  }

  /** In a tunnel and beyond the map a piece stays invisible */
  #showCars(model: TrainModel, track: Track, run: ModelRun): void {
    const { kind, count } = track;
    model.cars.forEach((car, i) => {
      const at = Math.round(run.s - (MIDDLES[i] ?? 0));
      const tunnel = (index: number): boolean => kind[clamp(0, index, count - 1)] === TRACK_KIND.tunnel;
      const on =
        at > 0 &&
        at < count - 1 &&
        (!tunnel(at) || !tunnel(at - 7) || !tunnel(at + 7)) &&
        car.ve.x < MAP_EAST &&
        car.ve.z < MAP_SOUTH;
      car.g.visible = on;
      if (!on || kind[at] === TRACK_KIND.bridge) {
        car.ve.hidden = !on;
        car.ve.x = 9e4;
      } else car.ve.hidden = false;
      if (!on) return;
      this.#showDetail(model, car);
    });
  }

  /** The bellows between two pieces are instances stretched from end to end */
  #placeFolds(model: TrainModel): void {
    const cars = model.cars;
    for (let i = 0; i < FOLD_COUNT; i++) {
      const front = cars[i];
      const back = cars[i + 1];
      if (!front || !back) continue;
      const frontEnd = front.ve.type.hl * (i >= FIRST_OF_BACK ? -1 : 1);
      const backEnd = back.ve.type.hl * (i > 1 ? 1 : -1);
      this.#at.set(0, 1.9, frontEnd).applyEuler(front.g.rotation).add(front.g.position);
      this.#to.set(0, 1.9, backEnd).applyEuler(back.g.rotation).add(back.g.position);
      this.#first.copy(front.g.quaternion);
      this.#second.copy(back.g.quaternion);
      if (i === 2) this.#second.multiply(this.#turn);
      this.#at.add(this.#to).multiplyScalar(0.5);
      this.#first.slerp(this.#second, 0.5);
      this.#scale.z = i === 2 ? 1.5 : 0.72;
      if (!front.g.visible || !back.g.visible) this.#at.y -= 500;
      this.#matrix.compose(this.#at, this.#first, this.#scale);
      model.folds.setMatrixAt(i, this.#matrix);
    }
    model.folds.instanceMatrix.needsUpdate = true;
  }

  /** Puts the pieces on the track for the position of the run */
  pose(model: TrainModel, run: ModelRun): void {
    const track = this.#kit.tracks[run.dir];
    if (!track) return;
    this.#placeBogies(model, track, run);
    this.#showCars(model, track, run);
    this.#placeFolds(model);
  }
}
