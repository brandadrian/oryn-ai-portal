// Brings the models of the Appenzeller Bahn to the pieces of a train (FR-088)
import { TANGO_LOOKS, TangoCar } from './tango-model';
import type { TrainCarMesh, TrainKit } from './train-types';

const NEAR = { detailed: 70, simple: 30 } as const;

/** All pieces of a train change their look together. Without the files the plain ones stay */
export async function loadTango(
  cars: readonly TrainCarMesh[],
  { loadModel, seatPeople, detailed }: Pick<TrainKit, 'loadModel' | 'seatPeople' | 'detailed'>,
  firstOfBack: number,
  onLoaded: (car: TrainCarMesh) => void,
): Promise<void> {
  if (!loadModel) return;
  const models = await Promise.all(cars.map(({ part }) => loadModel(TANGO_LOOKS[part] ?? '')));
  if (models.includes(null)) return;
  cars.forEach((car, i) => {
    const model = models[i];
    if (!model) return;
    const near = detailed ? NEAR.detailed : NEAR.simple;
    car.model = new TangoCar(model, { near, hasPeople: detailed, isBack: i >= firstOfBack });
    car.g.add(model);
    seatPeople?.(model);
    car.body.visible = car.glass.visible = false;
    onLoaded(car);
  });
}
