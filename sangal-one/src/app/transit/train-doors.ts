import type { RailContent } from '../../content/schemas/rail';
import { doorsAreOpen, platformSide } from '../../domain/transit/rail-rules';
import type { Schedule } from '../../domain/transit/timetable';
import type { TrainModel } from '../../world/vehicles/train-types';
import type { RailGame, Run } from './rail-game';

const DOOR_SOUND_RANGE = 40;
/** The display in the train shows the position about this far behind the front of the lead piece */
const DISPLAY_SHIFT = 9.5;

/** Opens the doors on one side of the train: 1 right, -1 left in the direction of travel, 0 closed. */
export function showDoors(model: TrainModel, side: number): void {
  model.cars.forEach((car, index) =>
    car.doors?.forEach((door, which) => {
      door.visible = side === (which ? -1 : 1) * (index > 2 ? -1 : 1);
    }),
  );
}

export interface DoorContext {
  run: Run;
  model: TrainModel;
  distance: number;
  service: RailContent['service'];
  schedule: Schedule;
  game: RailGame;
}

/** Doors on the platform side and the display for the passengers */
export function updateDoors({ run, model, distance, service, schedule, game }: DoorContext): void {
  const plan = schedule.plans[run.dir];
  const halt = run.halt;
  const isOpen = doorsAreOpen({
    atStop: run.s === halt?.at,
    rest: run.rest,
    stand: (plan?.leave[run.s] ?? 0) - (plan?.arrive[run.s] ?? 0),
  });
  showDoors(model, isOpen ? platformSide(service, halt?.stop.name, run.dir) : 0);
  if (model.open !== isOpen) {
    model.open = isOpen;
    if (distance < DOOR_SOUND_RANGE) game.doorSound();
  }
  updateDisplay(run, model);
}

/** The line display of the lead piece: where the train is, how long it waits and which stop it serves */
function updateDisplay(run: Run, model: TrainModel): void {
  const line = model.lead.line;
  if (!line) return;
  const halt = run.halt;
  line.s = run.s - model.lead.type.hl + DISPLAY_SHIFT;
  line.wait = halt ? Math.max(0.1, run.rest) : 0;
  line.served = halt ? run.stops.find((stop) => stop.s === halt.at) : null;
}
