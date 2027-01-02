// A raised platform beside the tracks: a gentle slope up from the ground, then a flat top to the edge.
// All places are in the grid of the tracks: along them and across them

export interface PlatformSlab {
  /** Across the tracks: where the slope begins, where the top begins, where the edge is */
  foot: number;
  level: number;
  /** May lie on either side of the top */
  edge: number;
  /** Between two other slabs: nothing juts out, no lines */
  isInside?: boolean;
  /** Absolute heights of foot and top along the tracks; straight in between */
  profile: readonly (readonly [along: number, foot: number, top: number])[];
}

export interface SlabPiece {
  from: number;
  to: number;
  /** Heights of foot and top at both ends */
  foot: readonly [number, number];
  top: readonly [number, number];
}

/** Straight piece to walk on, from one place to the other with a height at both */
export interface SlabStrip {
  from: readonly [along: number, across: number];
  to: readonly [along: number, across: number];
  startHeight: number;
  endHeight: number;
  halfWidth: number;
}

const mix = (start: number, end: number, share: number): number => start + (end - start) * share;
/** Strips overlap by this much, so that nobody falls between two of them */
const OVERLAP_M = 0.02;

/** The straight pieces between two heights, none longer than `longest` */
export function slabPieces({ profile }: PlatformSlab, longest = Infinity): SlabPiece[] {
  const pieces: SlabPiece[] = [];
  profile.slice(1).forEach(([to, footTo, topTo], i) => {
    const [from, footFrom, topFrom] = profile[i] ?? [to, footTo, topTo];
    const count = Math.ceil((to - from) / longest) || 1;
    for (let part = 0; part < count; part++) {
      const [start, end] = [part / count, (part + 1) / count];
      pieces.push({
        from: mix(from, to, start),
        to: mix(from, to, end),
        foot: [mix(footFrom, footTo, start), mix(footFrom, footTo, end)],
        top: [mix(topFrom, topTo, start), mix(topFrom, topTo, end)],
      });
    }
  });
  return pieces;
}

/** Height of the platform at a place, null beside it */
export function slabHeight(slab: PlatformSlab, along: number, across: number): number | null {
  const { foot, level, edge } = slab;
  if (across < Math.min(foot, edge) || across > Math.max(foot, edge)) return null;
  const piece = slabPieces(slab).find(({ from, to }) => along >= from && along <= to);
  if (!piece) return null;
  const share = (along - piece.from) / (piece.to - piece.from);
  const top = mix(...piece.top, share);
  const isOnTop = across >= Math.min(level, edge) && across <= Math.max(level, edge);
  return isOnTop ? top : mix(mix(...piece.foot, share), top, (across - foot) / (level - foot));
}

const SLOPE_STRIP_M = 2.5;

/** What can be walked on: the top in long strips, the slope in short ones across the tracks */
export function slabStrips(slab: PlatformSlab): SlabStrip[] {
  const { foot, level, edge } = slab;
  const tops = slabPieces(slab).map(({ from, to, top }) => ({
    from: [from, (level + edge) / 2] as const,
    to: [to, (level + edge) / 2] as const,
    startHeight: top[0],
    endHeight: top[1],
    halfWidth: Math.abs(edge - level) / 2 + OVERLAP_M,
  }));
  if (foot === level) return tops;
  const slopes = slabPieces(slab, SLOPE_STRIP_M).map(({ from, to, foot: low, top }) => ({
    from: [(from + to) / 2, foot] as const,
    to: [(from + to) / 2, level] as const,
    startHeight: mix(...low, 0.5),
    endHeight: mix(...top, 0.5),
    halfWidth: (to - from) / 2 + OVERLAP_M,
  }));
  return [...tops, ...slopes];
}
