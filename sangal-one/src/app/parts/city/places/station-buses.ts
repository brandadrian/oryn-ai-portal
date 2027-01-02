// Brings the models of the buses to the station square (FR-087). If a file is missing, the plain buses stay
import { MeshBasicMaterial, type Group } from 'three';
import type { BusLine, StandingBus } from '../../../../world/places/station/buses';
import { PLATE_COUNT } from '../../../../world/vehicles/bodywork';
import { paintBusSigns } from '../../../../world/vehicles/bus-signs';
import { StandingBuses } from '../../../../world/vehicles/standing-buses';
import { gameModels } from '../../core/game-models';
import { parts } from '../../parts';
import { createSignTexture } from '../../traffic/vehicle-signs';

/** Fleet numbers and plates that the driving buses do not use */
const FIRST_NUMBER = 190;
const FIRST_PLATE = 25;
const DETAILED = { hasExtras: true, near: 70 };
const SIMPLE = { hasExtras: false, near: 35 };

let shapes: Promise<StandingBuses | null> | null = null;
const signs = new Map<string, MeshBasicMaterial>();

async function loadShapes(): Promise<StandingBuses | null> {
  const [front, tail] = await Promise.all(
    ['bus-hess-front', 'bus-hess-tail'].map((look) => gameModels().create(look)),
  );
  return front && tail
    ? new StandingBuses({ front, tail }, parts.levels.DETAIL.big ? DETAILED : SIMPLE)
    : null;
}

/** The picture with the display of a bus, painted once for each line */
function signOf({ line, destination }: BusLine): MeshBasicMaterial {
  const key = `${line} ${destination}`;
  const known = signs.get(key);
  if (known) return known;
  const index = signs.size;
  const plates = parts.vehicles.paintwork.map?.image as HTMLCanvasElement;
  const map = createSignTexture();
  map.repaint((pen) => {
    paintBusSigns(pen, {
      kind: 'gelenk',
      line: { ref: line, destination },
      number: String(FIRST_NUMBER + index),
      plate: FIRST_PLATE + index,
      plateCount: PLATE_COUNT,
      plates,
      platesWidth: plates.width,
    });
  });
  const sign = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  signs.set(key, sign);
  return sign;
}

export async function dressBuses(plain: Group, buses: readonly StandingBus[]): Promise<void> {
  const standing = await (shapes ??= loadShapes());
  if (!standing) return;
  const waiting = standing.create(buses.map((bus) => ({ ...bus, sign: signOf(bus) })));
  plain.parent?.add(waiting);
  plain.visible = false;
  parts.seated.seatPeople(waiting);
  parts.renderer.R.shadowMap.needsUpdate = true;
}
