// Gives cars, vans and small lorries their models when they come close, and moves their wheels (FR-122).
// Until it is loaded, and if a file is missing, the former shape stays
import { Mesh, type Material, type Object3D } from 'three';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { createBodywork } from '../../../world/vehicles/bodywork';
import { CarModel } from '../../../world/vehicles/car-model';
import { CAR_SHAPES, shapeOf } from '../../../world/vehicles/car-shapes';
import { gameModels } from '../core/game-models';

/** The files are loaded when the vehicle is this close */
const LOAD_M = 150;
const NEAR_DETAILED = 60;
const NEAR_SIMPLE = 30;

const models = new WeakMap<RoadVehicle, CarModel | null>();
/** How many vehicles of each group have a shape, so that the shapes take turns */
const taken: Record<keyof typeof CAR_SHAPES, number> = { car: 0, van: 0 };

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
}

export function updateCarModels(fleet: readonly RoadVehicle[], scene: CarScene): void {
  const { camera, seconds, ride } = scene;
  for (const vehicle of fleet) {
    // Only cars and vans have a colour of their own; buses, bikes and scooters are drawn elsewhere
    if (!vehicle.colour || !vehicle.group.visible) continue;
    const distance = Math.hypot(vehicle.x - camera.x, vehicle.z - camera.z);
    const model = models.get(vehicle);
    if (model === undefined && distance < LOAD_M) {
      models.set(vehicle, null);
      const group = vehicle.type.key === 'van' ? 'van' : 'car';
      void dress(vehicle, shapeOf(vehicle.type.kind, group, taken[group]++), scene);
    }
    model?.update({
      distance,
      speed: vehicle.v,
      seconds,
      hasDriver: vehicle.ai !== null || vehicle === ride,
    });
  }
}
