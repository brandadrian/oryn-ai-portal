// Cyclists of the traffic (FR-124). They drive like the other vehicles; this gives each one a rider and a bike,
// moves them and rings the bell
import type { Camera } from 'three';
import type { TrafficVehicle } from '../../../domain/traffic/traffic-world';
import { Cyclist, type RiderLook } from '../../../world/people/cyclist';
import type { BikeLook } from '../../../world/people/racing-bike';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { game } from '../core/state';
import { parts } from '../parts';

/** Seen up to this distance in metres */
const SIGHT_DETAILED_M = 110;
const SIGHT_SIMPLE_M = 60;
/** The bell is heard up to this distance */
const BELL_M = 30;

const RIDERS: readonly [RiderLook, BikeLook][] = [
  [
    { jersey: 0x1f6fb2, pants: 0x22252a, skin: 0xe3b08c, hair: 0x2b1d14, hat: 0xf2f2ee, isHelmet: true },
    { frame: 0x17191c, kind: 'racing' },
  ],
  [
    { jersey: 0x3f7d4a, pants: 0x3c4a63, skin: 0x9a6a48, hair: 0x14100d, hat: 0xd83a2e, isHelmet: true },
    { frame: 0x2d5480, kind: 'town' },
  ],
  [
    { jersey: 0xe0a526, pants: 0x4a4440, skin: 0xd9a27e, hair: 0xb98a4e, hat: 0x2b2e32, isHelmet: true },
    { frame: 0x2f7d6d, kind: 'town' },
  ],
];

const riders = new Map<RoadVehicle, Cyclist>();

function createRider(count: number): Cyclist {
  const { plainFace, kit } = parts.streetPeople.streetPeople;
  const { rod, round, cube } = kit.shapes;
  const [rider, bike] = RIDERS[count % RIDERS.length] ?? [];
  return new Cyclist(
    {
      parts: kit.parts,
      body: kit.body,
      bend: kit.bend,
      face: plainFace,
      shapes: { rod, ball: round, cube },
      addToScene: (object) => parts.renderer.S.add(object),
    },
    rider,
    bike,
  );
}

export function moveCyclists(fleet: readonly RoadVehicle[], seconds: number): void {
  const camera = (parts.renderer.C as Camera).position;
  const sight = parts.levels.DETAIL.big ? SIGHT_DETAILED_M : SIGHT_SIMPLE_M;
  for (const vehicle of fleet) {
    if (!vehicle.type.pedals) continue;
    let rider = riders.get(vehicle);
    const isShown =
      vehicle.ai !== null &&
      vehicle.group.visible &&
      Math.hypot(vehicle.x - camera.x, vehicle.z - camera.z) < sight;
    if (!rider && isShown) {
      rider = createRider(riders.size);
      riders.set(vehicle, rider);
    }
    rider?.setVisible(isShown);
    if (!isShown) continue;
    rider?.update(
      {
        x: vehicle.x,
        y: vehicle.group.position.y,
        z: vehicle.z,
        direction: Math.PI - vehicle.a,
        speed: vehicle.v,
        isTalking: false,
        isAngry: false,
      },
      seconds,
    );
  }
}

export function ring(vehicle: TrafficVehicle): void {
  if (Math.hypot(vehicle.x - game.x, vehicle.z - game.z) < BELL_M) parts.scooters.rentalScooters.ring();
}

export function setup(): void {
  riders.clear();
}
