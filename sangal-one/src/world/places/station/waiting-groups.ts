import type { StationContent } from '../../../content/schemas/station';
import { waitingPeople } from '../../../domain/people/waiting';
import { createRandomFor } from '../../../shared/random';
import type { TrackGrid } from './track-grid';

export interface WaitingPerson {
  x: number;
  z: number;
  /** Direction of view, 0 looks to +z */
  angle: number;
  sits: boolean;
  hasSuitcase: boolean;
}

/** People who wait on one platform */
export interface WaitingGroup {
  x: number;
  z: number;
  pc: number;
  phone: number;
  people: (count: number) => WaitingPerson[];
}

const SEED = 1304;
/** Things farther across belong to another platform */
const NEAR_M = 4;
/** Things that hang above the heads are not in the way */
const HANGING = new Set<string>(['sector', 'loudspeaker']);

export function waitingGroups(
  { waiting, platformThings }: Pick<StationContent, 'waiting' | 'platformThings'>,
  grid: TrackGrid,
): WaitingGroup[] {
  const [startX, startZ] = grid.spot(0, 0);
  const [trackX, trackZ] = grid.spot(0, 1);
  const towardsTracks = Math.atan2(trackX - startX, trackZ - startZ);
  return waiting.map((strip, number) => {
    const inside = platformThings.filter(
      ({ kind, at: [along, across] }) =>
        !HANGING.has(kind) &&
        along > strip.from &&
        along < strip.to &&
        Math.abs(across - strip.near) < NEAR_M,
    );
    const things = inside.map(({ at }) => at);
    const benches = inside
      .filter(({ kind, turned }) => kind === 'bench' && Boolean(turned) === Boolean(strip.turned))
      .map(({ at }) => at);
    const ahead = towardsTracks + (strip.turned ? Math.PI : 0);
    const [x, z] = grid.spot((strip.from + strip.to) / 2, strip.near);
    const people = (count: number): WaitingPerson[] =>
      waitingPeople(strip, count, { benches, things }, createRandomFor(SEED + number)).map(
        ({ along, across, turn, ...person }) => {
          const [atX, atZ] = grid.spot(along, across);
          return { ...person, x: atX, z: atZ, angle: ahead + turn };
        },
      );
    return { x, z, pc: strip.pc, phone: strip.phone, people };
  });
}
