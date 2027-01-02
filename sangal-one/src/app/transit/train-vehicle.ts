// A train in the eyes of the traffic: the shape of a vehicle and a driver that the traffic leaves alone
import type { Ai } from '../../domain/traffic/traffic-world';
import type { VehicleType } from '../../domain/traffic/vehicle';
import { HALF_WIDTH } from '../../world/vehicles/train-model';

/** For the traffic a piece of a train is a vehicle like a bus. Its length is that of the piece */
export const TRAIN_TYPE: Omit<VehicleType, 'len' | 'hl'> = {
  key: 'bus',
  bit: 4,
  kind: 'tango',
  name: 'Zug der Appenzeller Bahnen',
  wid: HALF_WIDTH * 2,
  hw: HALF_WIDTH,
  hgt: 3.7,
  wb: 4,
  acc: 1,
  top: 17,
  turn: 0,
  bite: 0,
  quick: 1,
  grip: 6,
  brake: 3,
  cam: 16,
  tone: 0.3,
  rear: 5,
};
/** Marks a train as driven, so that the traffic leaves it alone */
export const DRIVER: Partial<Ai> = {
  path: [],
  hold: [],
  stuck: 0,
  wait: 0,
  from: 0,
  to: 0,
  at: 0,
  back: 0,
  rub: 0,
};
