// The terrace on the south side in the frame of the pitch: its edge is read from the aerial photo.
// The height data holds the terrace as if it were ground, so the street below it is levelled here.
import type { Spot } from './plan';

/** Heights above the sea of the game, in metres */
export const TERRACE_Y = -11.42;
export const STREET_Y = -17.5;
/** Ground of the terrace behind the deck, a little lower so that the deck covers it */
const TERRACE_GROUND_Y = -11.5;
/** The glass of the shops stands this far behind the edge */
export const SHOPS_BEHIND_EDGE_M = 4.5;
/** The deck reaches this far, below its end the ground rises to the terrace */
export const DECK_DEPTH_M = 17;
const STREET_DEPTH_M = 11;
const LEVELLED_BEFORE_EDGE_M = 30;
/** Small steps of the pavement before the edge stay */
const PAVEMENT_Y = -17.1;

/** Edge of the terrace from the building in the west to the furniture hall in the east */
export const TERRACE_EDGE: readonly Spot[] = [
  [-98.5, 14],
  [-97.5, 36.5],
  [-84.6, 43.8],
  [-79.6, 48.4],
  [-68.8, 55.7],
  [-57, 62],
  [-45.8, 67.3],
  [-36.5, 70.6],
  [-27.3, 73.3],
  [-10.4, 77.5],
  [3.1, 78.9],
  [15.1, 78.7],
  [27, 78],
  [40.4, 77],
  [54.7, 74.1],
  [66.6, 71.3],
  [79.3, 66.5],
  [91.6, 60.3],
  [99, 57.4],
];
/** Side wall beside the building in the west, no shops */
export const CLOSED_EDGES = 1;

/** Concrete wall along Zürcher Strasse, with the gaps for the ways in between */
export const STREET_WALLS: readonly (readonly Spot[])[] = [
  [
    [-79, 52.6],
    [-60, 62.2],
    [-42.3, 71.5],
    [-24, 80.5],
  ],
  [
    [-3, 91.2],
    [12, 98.4],
  ],
  [
    [18, 101.3],
    [26.6, 104.9],
    [37, 105.4],
  ],
];

/** Paved square between the edge and the streets */
export const FORECOURT: readonly Spot[] = [
  [-79, 52],
  [-42.3, 71],
  [-15.5, 84.5],
  [26.6, 104.6],
  [38.1, 105],
  [58.9, 95],
  [77.5, 79.9],
  [93.3, 65.9],
  [99, 60],
];

export interface EdgePiece {
  from: Spot;
  to: Spot;
  length: number;
  /** Direction into the terrace, length 1 */
  inward: Spot;
}

export const edgePieces = (line: readonly Spot[]): EdgePiece[] =>
  line.slice(1).map((to, i) => {
    const from = line[i] ?? to;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return { from, to, length, inward: [(to[1] - from[1]) / length, (from[0] - to[0]) / length] };
  });

const EDGE_PIECES = edgePieces(TERRACE_EDGE);

/** The edge moved into the terrace. Corners keep the same distance to both sides. */
export function edgeBehind(distance: number): Spot[] {
  return TERRACE_EDGE.map(([along, across], i): Spot => {
    const before = (EDGE_PIECES[i - 1] ?? EDGE_PIECES[i])?.inward ?? [0, -1];
    const after = (EDGE_PIECES[i] ?? EDGE_PIECES[i - 1])?.inward ?? [0, -1];
    const sum: Spot = [before[0] + after[0], before[1] + after[1]];
    const scale = (2 * distance) / (sum[0] ** 2 + sum[1] ** 2);
    return [along + sum[0] * scale, across + sum[1] * scale];
  });
}

/** How far a place is inside the edge, negative before it. Nothing beyond the ends of the edge. */
export function distanceBehindEdge([along, across]: Spot): number | null {
  let nearest = Infinity;
  let answer: number | null = null;
  EDGE_PIECES.forEach(({ from, to, length, inward }, i) => {
    const share =
      ((along - from[0]) * (to[0] - from[0]) + (across - from[1]) * (to[1] - from[1])) / length ** 2;
    const isBeyondEnds = (i === 0 && share < 0) || (i === EDGE_PIECES.length - 1 && share > 1);
    const at = Math.min(1, Math.max(0, share));
    const offset: Spot = [
      along - from[0] - (to[0] - from[0]) * at,
      across - from[1] - (to[1] - from[1]) * at,
    ];
    const distance = Math.hypot(...offset);
    if (distance >= nearest) return;
    nearest = distance;
    const isInside = offset[0] * inward[0] + offset[1] * inward[1] >= 0;
    answer = isBeyondEnds ? null : isInside ? distance : -distance;
  });
  return answer;
}

const isWestCourt = ([along, across]: Spot): boolean =>
  along > -98 && along < -82 && across > -56 && across < 30;

/** Height of the ground where the terrace and the street before it really are */
export function levelledHeight(place: Spot, height: number): number {
  const distance = distanceBehindEdge(place);
  if (isWestCourt(place) && (distance === null || distance > STREET_DEPTH_M)) return TERRACE_GROUND_Y;
  if (distance === null || distance < -LEVELLED_BEFORE_EDGE_M || place[1] < 14) return height;
  if (distance < 0) return height > PAVEMENT_Y ? STREET_Y : height;
  return distance < STREET_DEPTH_M ? Math.min(height, STREET_Y) : TERRACE_GROUND_Y;
}
