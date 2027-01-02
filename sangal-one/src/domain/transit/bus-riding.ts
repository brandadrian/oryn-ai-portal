import type { BusesContent } from '../../content/schemas/buses';
import type { BusLine, LineStop } from './bus-route';

/** A bus part that is pulled behind the one in front */
export interface BusPart {
  x: number;
  z: number;
  /** Direction: 0 looks south */
  a: number;
  v: number;
  halfLength: number;
}

/** A trailing part with the place of its hitch and of its axle */
export interface TailPart extends BusPart {
  hitchX: number;
  hitchZ: number;
  axleX: number;
  axleZ: number;
  /** Distance from the hitch to the axle */
  axle: number;
}

/** Gap between two parts of a bus, in metres */
export const JOINT = 0.65;
/** A tail may turn this far against the part in front, in radians */
const MAX_BEND = 0.95;
/** A hitch that moved further than this jumped, so the tail starts straight */
const JUMP = 4;

/** Every trailing part is pulled at its hitch, the axle follows. `front` is the first part. */
export function pullTails(front: BusPart, tails: readonly TailPart[]): void {
  let leader: BusPart = front;
  for (const tail of tails) {
    const x = leader.x - Math.sin(leader.a) * (leader.halfLength + JOINT);
    const z = leader.z + Math.cos(leader.a) * (leader.halfLength + JOINT);
    if (Math.hypot(x - tail.hitchX, z - tail.hitchZ) > JUMP) tail.a = leader.a;
    else {
      const along = Math.atan2(x - tail.axleX, -(z - tail.axleZ));
      const bend = Math.atan2(Math.sin(along - leader.a), Math.cos(along - leader.a));
      tail.a = leader.a + Math.max(-MAX_BEND, Math.min(MAX_BEND, bend));
    }
    tail.hitchX = x;
    tail.hitchZ = z;
    tail.axleX = x - Math.sin(tail.a) * tail.axle;
    tail.axleZ = z + Math.cos(tail.a) * tail.axle;
    tail.x = x - Math.sin(tail.a) * (JOINT + tail.halfLength);
    tail.z = z + Math.cos(tail.a) * (JOINT + tail.halfLength);
    tail.v = front.v;
    leader = tail;
  }
}

/** Places at the side of the bus where a passenger can step out, the best first: along the bus and away from it. */
export function exitSpots(halfLength: number, halfWidth: number): [along: number, across: number][] {
  const out = halfWidth + 0.75;
  return [
    [halfLength - 1.55, out],
    [halfLength - 5.6, out],
    [halfLength - 3, out],
    [-halfLength + 0.5, out],
    [halfLength - 1.55, out + 0.9],
    [halfLength - 5.6, out + 0.9],
    [halfLength + 0.9, 0.6],
    [halfLength - 1.55, -out],
    [0, -out],
  ];
}

/** What the bus knows about its line while it drives */
export interface RideState {
  line: BusLine;
  ref: string;
  destination: string;
  wait: number;
  served: LineStop | null;
  astray: boolean;
}

/** The three lines of the small display: number, goal, and what comes next */
export interface RideText {
  tag: string;
  goal: string;
  next: string;
}

/** Text for the display: a bus without a line is on a service trip; a passenger who asked to get off sees that. */
export function describeRide(
  ride: RideState | null,
  situation: { name: string; asksToGetOff: boolean; nextStop: LineStop | undefined },
  texts: BusesContent['texts'],
): RideText {
  if (!ride) return { tag: '', goal: situation.name, next: texts.service };
  const served = ride.wait > 0 ? ride.served : null;
  const stop = served ?? situation.nextStop;
  let next = texts.nextStop;
  if (situation.asksToGetOff) next = texts.asksToGetOff;
  else if (ride.astray) next = texts.detour;
  else if (!stop) next = texts.terminus;
  else if (served) next = texts.atStop;
  return {
    tag: ride.ref,
    goal: ride.destination,
    next: next.replace('{stop}', stop ? stop.name : ''),
  };
}
