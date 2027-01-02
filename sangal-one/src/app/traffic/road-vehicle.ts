import type { InstancedMesh, Object3D } from 'three';
import type { Ai, TrafficVehicle } from '../../domain/traffic/traffic-world';
import type { BusVehicle } from '../../world/vehicles/bus-fit';
import type { TrainModel } from '../../world/vehicles/train-types';
import type { BusCar } from '../transit/bus-types';

type BusRiding = Pick<BusCar, 'line' | 'off' | 'skip' | 'seek' | 'edge'>;
type BusLook = Pick<BusVehicle, 'plate' | 'number' | 'sign' | 'tails'>;

/** A vehicle of the fleet with everything that traffic, buses, trains and scooters keep about it */
export interface RoadVehicle extends TrafficVehicle, BusRiding, BusLook {
  /** Look of models.json, paint and number plate of a car or van */
  shape?: string;
  colour?: string;
  plateNumber?: number;
  group: Object3D;
  ai: Ai | null;
  line?: BusCar['line'];
  front?: RoadVehicle;
  /** Bellows before a part of an articulated bus */
  folds?: InstancedMesh;
  /** The train this vehicle is a piece of */
  rail?: TrainModel;
}
