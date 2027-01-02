// Brings the models of the trains to the station (FR-088). If a file is missing, the plain trains stay
import { Group } from 'three';
import type { StandingCar } from '../../../../world/places/station/trains';
import { createRailCar } from '../../../../world/vehicles/station-train';
import { gameModels } from '../../core/game-models';
import { parts } from '../../parts';

const NEAR_DETAILED_M = 70;
const NEAR_SIMPLE_M = 30;

export async function dressTrains(plain: Group, cars: readonly StandingCar[]): Promise<void> {
  const models = await Promise.all(cars.map(({ look }) => gameModels().create(look)));
  const isDetailed = parts.levels.DETAIL.big;
  const trains = new Group();
  for (const [i, { at, turn, hasPantograph }] of cars.entries()) {
    const model = models[i];
    if (!model) return;
    const car = createRailCar(model, {
      near: isDetailed ? NEAR_DETAILED_M : NEAR_SIMPLE_M,
      hasPeople: isDetailed,
      hasPantograph,
    });
    car.position.set(...at);
    car.rotation.y = turn;
    trains.add(car);
  }
  plain.parent?.add(trains);
  plain.visible = false;
  for (const car of trains.children) parts.seated.seatPeople(car);
  parts.renderer.R.shadowMap.needsUpdate = true;
}
