// Gives the standard buses their model when they come close, and moves its doors and wheels (FR-087).
// Until it is loaded, and if a file is missing, the former shape stays
import type { Mesh } from 'three';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { BusModel, type BusModelDetail } from '../../../world/vehicles/bus-model';
import { gameModels } from '../../models/game-models';

const KIND = 'bus';
const LOOK = 'bus-man-vbsg';
/** The files are loaded when the first bus is this close */
const LOAD_M = 150;
const DETAILED: BusModelDetail = { hasExtras: true, near: 70 };
const SIMPLE: BusModelDetail = { hasExtras: false, near: 35 };
const STANDS = 0.05;

const models = new WeakMap<RoadVehicle, BusModel | null>();

export interface BusScene {
  camera: { x: number; z: number };
  seconds: number;
  isDetailed: boolean;
  /** The bus of the player, as driver or passenger */
  ride: unknown;
}

async function dress(bus: RoadVehicle, isDetailed: boolean): Promise<void> {
  // The former body is the first thing in the group, the signs and the shadow stay
  const former = bus.group.children[0] as Mesh;
  const model = await gameModels().create(LOOK);
  if (!model) return;
  models.set(bus, new BusModel(model, isDetailed ? DETAILED : SIMPLE));
  bus.group.add(model);
  former.removeFromParent();
}

const isAtStop = ({ line, v }: RoadVehicle): boolean =>
  Boolean(line?.served) && (line?.wait ?? 0) > 0 && Math.abs(v) < STANDS;

export function updateBusModels(fleet: readonly RoadVehicle[], scene: BusScene): void {
  const { camera, seconds, isDetailed, ride } = scene;
  for (const bus of fleet) {
    if (bus.type.kind !== KIND || !bus.group.visible) continue;
    const distance = Math.hypot(bus.x - camera.x, bus.z - camera.z);
    const model = models.get(bus);
    if (model === undefined && distance < LOAD_M) {
      models.set(bus, null);
      void dress(bus, isDetailed);
    }
    model?.update({
      distance,
      speed: bus.v,
      seconds,
      isAtStop: isAtStop(bus),
      hasDriver: bus.ai !== null || bus === ride,
    });
  }
}
