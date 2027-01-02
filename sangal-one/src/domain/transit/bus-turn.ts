/** A piece of road as the traffic keeps it: points along it and what it allows */
export interface RoadPiece {
  x: ArrayLike<number>;
  z: ArrayLike<number>;
  n: number;
  len: number;
  /** A lane that can be driven on */
  lane: boolean;
  /** Bits of what the piece allows; bit 4 lets buses turn */
  ok: number;
  /** The piece ends in an exit out of the map's road network */
  exit?: unknown;
}

const TURN_BIT = 4;
/** A road further from the end of the route than this is no place to turn */
const TURN_REACH = 160;
/** A road that is not the way back of the line counts as this much further away */
const WRONG_WAY = 200;
/** The road must be longer than the bus by this much */
const ROOM = 4;

/** A lane that allows turning, does not lead out of the network, and is long enough for the bus */
const isTurnable = (road: RoadPiece, halfLength: number): boolean =>
  road.lane && !!(road.ok & TURN_BIT) && !road.exit && road.len > halfLength * 2 + ROOM;

/** What the choice of a road for turning round needs to know */
export interface TurnChoice<Road extends RoadPiece> {
  roads: Iterable<Road>;
  /** The last point of the road the bus is on */
  end: { x: number; z: number };
  halfLength: number;
  /** Is this piece a road of the line the other way? Only asked if the bus has a way back. */
  isWayBack: ((road: Road) => boolean) | null;
  /** Does another vehicle stand near this place? */
  isBusy: (x: number, z: number) => boolean;
}

/** The nearest road where the bus can turn round and drive back; roads of the way back are preferred. */
export function pickTurnRoad<Road extends RoadPiece>(choice: TurnChoice<Road>): Road | null {
  let best: Road | null = null;
  let least = 1e3;
  for (const road of choice.roads) {
    if (!isTurnable(road, choice.halfLength)) continue;
    const startX = road.x[0] ?? 0;
    const startZ = road.z[0] ?? 0;
    let gap = Math.hypot(startX - choice.end.x, startZ - choice.end.z);
    if (gap > TURN_REACH) continue;
    if (choice.isWayBack && !choice.isWayBack(road)) gap += WRONG_WAY;
    if (gap < least && !choice.isBusy(startX, startZ)) {
      least = gap;
      best = road;
    }
  }
  return best;
}
