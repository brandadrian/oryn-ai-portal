// Gives cars their model when they come close, and moves its wheels (FR-122). For now the sample: the own car.
// Until it is loaded, and if a file is missing, the former shape stays
import { Mesh, type Material } from 'three';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { createBodywork } from '../../../world/vehicles/bodywork';
import { CarModel } from '../../../world/vehicles/car-model';
import { gameModels } from '../../models/game-models';

const LOOK = 'car-hatch';
/** The files are loaded when the car is this close */
const LOAD_M = 150;
const NEAR_DETAILED = 60;
const NEAR_SIMPLE = 30;

const models = new WeakMap<RoadVehicle, CarModel | null>();

export interface CarScene {
  camera: { x: number; z: number };
  seconds: number;
  isDetailed: boolean;
  /** The car of the player, as driver */
  ride: unknown;
  colour: string;
  plate: number;
  /** The material of the picture with the number plates */
  paintwork: Material;
}

/** The number plates at the front and back, as on the former body */
function plates(number: number, paintwork: Material): Mesh {
  const work = createBodywork(number);
  work.plate(0.74, 2.165, true);
  work.plate(0.45, -2.165);
  return new Mesh(work.finish(), paintwork);
}

async function dress(car: RoadVehicle, scene: CarScene): Promise<void> {
  // The former body is the first thing in the group, the shadow stays
  const former = car.group.children[0] as Mesh;
  const { colour, isDetailed, plate, paintwork } = scene;
  const model = await gameModels().create(LOOK);
  if (!model) return;
  models.set(car, new CarModel(model, { colour, near: isDetailed ? NEAR_DETAILED : NEAR_SIMPLE }));
  car.group.add(model, plates(plate, paintwork));
  former.removeFromParent();
}

export function updateCarModel(car: RoadVehicle, scene: CarScene): void {
  if (!car.group.visible) return;
  const { camera, seconds, ride } = scene;
  const distance = Math.hypot(car.x - camera.x, car.z - camera.z);
  const model = models.get(car);
  if (model === undefined && distance < LOAD_M) {
    models.set(car, null);
    void dress(car, scene);
  }
  model?.update({ distance, speed: car.v, seconds, hasDriver: car.ai !== null || car === ride });
}
