// Brings the models of the Appenzeller Bahn to the pieces of a train (FR-088)
import { TANGO_LOOKS, TangoCar } from './tango-model';
import type { TrainCarMesh, TrainKit, TrainModel } from './train-types';

/** The files are fetched when a train is this close, like those of the buses */
const LOAD_M = 150;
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

/** Fetches the models when a train comes near for the first time, never during the start */
export class TangoLoader {
  readonly #kit: Pick<TrainKit, 'loadModel' | 'seatPeople' | 'mayLoad' | 'detailed'>;
  readonly #firstOfBack: number;
  readonly #onLoaded: (car: TrainCarMesh) => void;
  readonly #asked = new WeakSet<TrainModel>();

  constructor(
    kit: Pick<TrainKit, 'loadModel' | 'seatPeople' | 'mayLoad' | 'detailed'>,
    firstOfBack: number,
    onLoaded: (car: TrainCarMesh) => void,
  ) {
    this.#kit = kit;
    this.#firstOfBack = firstOfBack;
    this.#onLoaded = onLoaded;
  }

  /** `away` is the distance from the camera to a piece of the train, in metres */
  loadWhenNear(train: TrainModel, away: number): void {
    if (away > LOAD_M || this.#asked.has(train) || this.#kit.mayLoad?.() === false) return;
    this.#asked.add(train);
    void loadTango(train.cars, this.#kit, this.#firstOfBack, this.#onLoaded);
  }
}
