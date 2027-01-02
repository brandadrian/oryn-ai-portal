// Gives the buses their models when they come close, and moves their doors and wheels (FR-087).
// Until they are loaded, and if a file is missing, the former shape stays
import type { Mesh } from 'three';
import type { BusTail } from '../../../world/vehicles/bus-fit';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { BusModel, type BusModelDetail } from '../../../world/vehicles/bus-model';
import { gameModels } from '../core/game-models';
import { parts } from '../parts';

/** The looks of the parts of each kind of bus, from the front */
const LOOKS: Record<string, readonly string[] | undefined> = {
  bus: ['bus-man-vbsg'],
  gelenk: ['bus-hess-front', 'bus-hess-tail'],
  doppel: ['bus-hess-front', 'bus-hess-mid', 'bus-hess-end'],
  post: ['bus-post'],
};
/** The part that carries the current collectors */
const POLES_ON: Record<string, number | undefined> = { gelenk: 0, doppel: 1 };
/** The files are loaded when the first bus is this close */
const LOAD_DETAILED_M = 150;
const LOAD_SIMPLE_M = 80;
const DETAILED: BusModelDetail = { hasExtras: true, near: 70 };
const SIMPLE: BusModelDetail = { hasExtras: false, near: 35 };
const STANDS = 0.05;

/** A bus or a part behind a joint, both are in the fleet */
export type BusPiece = RoadVehicle & { front?: BusTail['front'] };

const models = new WeakMap<RoadVehicle, BusModel | null>();

export interface BusScene {
  camera: { x: number; z: number };
  seconds: number;
  isDetailed: boolean;
  /** The bus of the player, as driver or passenger */
  ride: unknown;
}

async function dress(piece: BusPiece, look: string, detail: BusModelDetail): Promise<void> {
  // The former body is the first thing in the group, the signs and the shadow stay
  const former = piece.group.children[0] as Mesh;
  const model = await gameModels().create(look);
  if (!model) return;
  models.set(piece, new BusModel(model, detail));
  piece.group.add(model);
  parts.seated.seatPeople(model);
  former.removeFromParent();
}

const isAtStop = ({ line, v }: RoadVehicle): boolean =>
  Boolean(line?.served) && (line?.wait ?? 0) > 0 && Math.abs(v) < STANDS;

export function updateBusModels(fleet: readonly BusPiece[], scene: BusScene): void {
  const { camera, seconds, isDetailed, ride } = scene;
  const [detail, loadWithin] = isDetailed ? [DETAILED, LOAD_DETAILED_M] : [SIMPLE, LOAD_SIMPLE_M];
  for (const piece of fleet) {
    const { kind } = piece.type;
    const part = (piece.type as { part?: number }).part ?? 0;
    const look = LOOKS[kind]?.[part];
    if (!look || !piece.group.visible) continue;
    const distance = Math.hypot(piece.x - camera.x, piece.z - camera.z);
    const model = models.get(piece);
    if (model === undefined && distance < loadWithin) {
      models.set(piece, null);
      void dress(piece, look, { ...detail, hasPoles: POLES_ON[kind] === part });
    }
    // A part behind a joint does what the first part does
    const bus = piece.front ?? piece;
    model?.update({
      distance,
      speed: bus.v,
      seconds,
      isAtStop: isAtStop(bus),
      hasDriver: bus.ai !== null || bus === ride,
    });
  }
}
