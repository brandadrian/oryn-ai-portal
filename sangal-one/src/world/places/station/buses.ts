import type { Position } from '../../../shared/geometry';
import { drawRailCar } from './rail-car';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

/** What the display of a bus says */
export interface BusLine {
  line: string;
  destination: string;
}
/** Where an articulated bus waits: its middle, its front towards -z before it is turned */
export interface StandingBus extends BusLine {
  at: Position;
  turn: number;
  /** How far the front is raised by the slope of the street */
  pitch: number;
}

/** Lengths of the parts from the rear: the tail, the joint and the front */
const TAIL_M = 7.5;
const JOINT_M = 1.3;
export const BUS_LENGTH_M = 18.7;
const SIZE = { width: 2.5, height: 3.2 };
/** Wheels stand a little above the painted ground */
const STREET_M = 0.02;

/**
 * Articulated buses at the kerbs in their plain form. They stop the player on every tile they reach.
 * Returns the buses whose middle lies on this tile, for their models.
 */
export function drawBuses(site: StationSite, look: StationLook): StandingBus[] {
  const standing: StandingBus[] = [];
  const { bus } = look.materials.stock;
  for (const { from, across, line, destination } of look.place.buses) {
    const spot = (along: number): [number, number] => site.grid.spot(from + along, across);
    drawRailCar(site, bus, [spot(0), spot(TAIL_M)], { ...SIZE, hasTail: true });
    drawRailCar(site, bus, [spot(TAIL_M + JOINT_M), spot(BUS_LENGTH_M)], { ...SIZE, hasHead: true });
    site.box([from + TAIL_M + JOINT_M / 2, across, 1.75], [JOINT_M + 0.3, 2.3, 2.2], 0x2c3033);
    const [x, z] = spot(BUS_LENGTH_M / 2);
    if (!site.isMine(x, z)) continue;
    const [rear, front] = [spot(0), spot(BUS_LENGTH_M)].map((end) => site.groundAt(...end));
    const [low, high] = [rear ?? 0, front ?? 0];
    standing.push({
      line,
      destination,
      at: [x, (low + high) / 2 + STREET_M, z],
      turn: site.grid.turn - Math.PI / 2,
      pitch: Math.atan2(high - low, BUS_LENGTH_M),
    });
  }
  return standing;
}
