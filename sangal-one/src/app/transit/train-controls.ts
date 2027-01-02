import type { GameState } from '../game-state';
import type { RoadVehicle } from '../traffic/road-vehicle';
import type { Run } from './rail-game';
import type { TrainRide } from './train-ride';

export type RideControls = Pick<
  GameState,
  'boardBus' | 'askOff' | 'rideAlong' | 'secondRide' | 'busHelp' | 'busButtons' | 'insideCamera'
>;

export interface TrainControls {
  /** The functions of the buses; what is not about a train goes on to them */
  bus: RideControls;
  passenger: () => RoadVehicle | null;
  ride: Pick<TrainRide, 'board' | 'askOff' | 'toggleView' | 'help' | 'placeView'>;
  /** The train next to the player on foot */
  nearTrain: () => RoadVehicle | null;
  rideText: (run: Run) => string;
}

/** Riding a train works with the same keys and buttons as riding a bus. */
export function createTrainControls(controls: TrainControls): RideControls {
  const { bus, passenger, ride, nearTrain, rideText } = controls;
  const ridden = () => passenger()?.rail;
  const boardBus = (vehicle: RoadVehicle) => {
    if (vehicle.rail) ride.board(vehicle, rideText);
    else bus.boardBus(vehicle);
  };
  return {
    boardBus,
    askOff: () => {
      if (ridden()) ride.askOff();
      else bus.askOff();
    },
    rideAlong: (dt) => {
      // The player in a train is carried along by its own step
      if (!ridden()) bus.rideAlong(dt);
    },
    secondRide: () => {
      const train = nearTrain();
      if (ridden()) ride.toggleView();
      else if (train) boardBus(train);
      else bus.secondRide();
    },
    busHelp: () => ride.help(!!nearTrain()) ?? bus.busHelp(),
    busButtons: (enter, second) => {
      bus.busButtons(enter, second);
      if (!passenger() && nearTrain()) second.style.display = 'none';
    },
    insideCamera: (dt) => {
      const model = ridden();
      const run = model?.run as Run | null | undefined;
      if (model && run) ride.placeView(model, run, dt);
      else bus.insideCamera(dt);
    },
  };
}
