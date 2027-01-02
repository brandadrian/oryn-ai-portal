// Gives cars, vans and small lorries their models when they come close, and moves their wheels (FR-122).
// Until it is loaded, and if a file is missing, the former shape stays
import { Mesh, type Material, type Object3D } from 'three';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { createBodywork } from '../../../world/vehicles/bodywork';
import { CarModel } from '../../../world/vehicles/car-model';
import { gameModels } from '../core/game-models';
import { parts } from '../parts';

/** The files are loaded when the vehicle is this close */
const LOAD_DETAILED_M = 150;
const LOAD_SIMPLE_M = 80;
const NEAR_DETAILED = 60;
const NEAR_SIMPLE = 30;

const models = new WeakMap<RoadVehicle, CarModel | null>();

export interface CarScene {
  camera: { x: number; z: number };
  seconds: number;
  isDetailed: boolean;
  /** The vehicle of the player, as driver */
  ride: unknown;
  /** The material of the picture with the number plates */
  paintwork: Material;
}

/** The number plates at the front and back, at the two places the model names */
function plates(number: number, paintwork: Material, model: Object3D): Mesh {
  const work = createBodywork(number);
  for (const [name, isBack] of [
    ['plate-back', true],
    ['plate-front', false],
  ] as const) {
    const place = model.getObjectByName(name)?.position;
    if (place) work.plate(place.y, place.z, isBack);
  }
  return new Mesh(work.finish(), paintwork);
}

async function dress(vehicle: RoadVehicle, look: string, scene: CarScene): Promise<void> {
  // The former body is the first thing in the group, the shadow stays
  const former = vehicle.group.children[0] as Mesh;
  const { isDetailed, paintwork } = scene;
  const model = await gameModels().create(look);
  if (!model) return;
  const { colour = '', plateNumber = 0 } = vehicle;
  models.set(vehicle, new CarModel(model, { colour, near: isDetailed ? NEAR_DETAILED : NEAR_SIMPLE }));
  vehicle.group.add(model, plates(plateNumber, paintwork, model));
  former.removeFromParent();
  parts.seated.seatPeople(model);
}

export function updateCarModels(fleet: readonly RoadVehicle[], scene: CarScene): void {
  const { camera, seconds, ride } = scene;
  for (const vehicle of fleet) {
    // Only cars and vans have a shape; buses, bikes and scooters are drawn elsewhere
    if (!vehicle.shape || !vehicle.group.visible) continue;
    const distance = Math.hypot(vehicle.x - camera.x, vehicle.z - camera.z);
    const model = models.get(vehicle);
    if (model === undefined && distance < (scene.isDetailed ? LOAD_DETAILED_M : LOAD_SIMPLE_M)) {
      models.set(vehicle, null);
      void dress(vehicle, vehicle.shape, scene);
    }
    model?.update({
      distance,
      speed: vehicle.v,
      seconds,
      hasDriver: vehicle.ai !== null || vehicle === ride,
    });
  }
}
