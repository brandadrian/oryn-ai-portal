// A platform between two tracks: two edges and a middle that is open where stairs come up
import type { PlatformSlab } from './platform-slab';

export interface PlatformIsland {
  /** Across the tracks: both edges */
  near: number;
  far: number;
  /** Strip in the middle that holds all stairs */
  middle: readonly [from: number, to: number];
  /** Absolute height of the top along the tracks */
  profile: readonly (readonly [along: number, top: number])[];
  /** Openings of the stairs in the middle strip: along the tracks, then across them */
  gaps: readonly (readonly [from: number, to: number, near: number, far: number])[];
}

type Profile = PlatformIsland['profile'];

function heightAt(profile: Profile, along: number): number {
  const next = profile.findIndex(([at]) => at >= along);
  const [endAt, end] = profile[Math.max(1, next)] ?? [along, 0];
  const [startAt, start] = profile[Math.max(1, next) - 1] ?? [along, 0];
  return start + ((end - start) * (along - startAt)) / (endAt - startAt || 1);
}

/** The part of a profile between two places */
const cut = (profile: Profile, from: number, to: number): Profile => [
  [from, heightAt(profile, from)],
  ...profile.filter(([along]) => along > from && along < to),
  [to, heightAt(profile, to)],
];

/** Foot and top are the same, such a platform has no slope */
const level = (profile: Profile): PlatformSlab['profile'] => profile.map(([along, top]) => [along, top, top]);

/** The halves with their edges and the pieces between the stairs. `overhang` is how far the edges jut out */
export function islandSlabs(
  { near, far, middle, profile, gaps }: PlatformIsland,
  overhang: number,
): PlatformSlab[] {
  const [low, high] = middle;
  const halves = [
    { foot: low, level: low, edge: near - overhang, profile: level(profile) },
    { foot: high, level: high, edge: far + overhang, profile: level(profile) },
  ];
  const [first, last] = [profile[0]?.[0] ?? 0, profile.at(-1)?.[0] ?? 0];
  const sorted = [...gaps].sort(([from], [other]) => from - other);
  const starts = [first, ...sorted.map(([, to]) => to)];
  const ends = [...sorted.map(([from]) => from), last];
  const pieces = starts.flatMap((from, i) => {
    const to = ends[i] ?? last;
    return to > from ? [cut(profile, from, to)] : [];
  });
  const inside = (piece: Profile, from: number, to: number): PlatformSlab => ({
    foot: from,
    level: from,
    edge: to,
    profile: level(piece),
    isInside: true,
  });
  // The stairs are narrower than the strip, beside them it goes on
  const beside = sorted.flatMap(([from, to, start, end]) =>
    (
      [
        [low, start],
        [end, high],
      ] as const
    ).flatMap(([one, other]) => (other > one ? [inside(cut(profile, from, to), one, other)] : [])),
  );
  return [...halves, ...pieces.map((piece) => inside(piece, low, high)), ...beside];
}
