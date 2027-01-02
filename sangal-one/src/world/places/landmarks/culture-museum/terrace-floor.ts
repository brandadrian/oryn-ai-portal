import type { CultureMuseumContent } from '../../../../content/schemas/landmarks';
import type { Solid } from '../../../../domain/city/tile';
import type { Stage } from '../../../../domain/city/water';
import { LineFrame } from '../../../../shared/geometry';
import { PlaceWall } from '../../place-kit/place-wall';
import { solidOf, type Obstacles } from '../obstacles';
import { ORDER_OUT_M, TREAD_M } from './museum-look';

export type Range = readonly [from: number, to: number];

/** Nobody walks through the front. Behind the wall the measured house is not solid in every tile. */
const BEHIND_FRONT_M = 15;
export const WALL_M = 0.35;
const PORCH_M = 0.3;
/** Neighbouring areas overlap, so that nobody falls through a seam */
const OVERLAP_M = 0.02;

export interface Step {
  /** Distance before the front */
  tread: Range;
  height: number;
}

/** Steps that rise towards the house, the lowest one ends at `far` */
const flightOf = (far: number, [low, high]: Range, count: number): Step[] =>
  Array.from({ length: count }, (_, i) => ({
    tread: [far - (i + 1) * TREAD_M, far - i * TREAD_M],
    height: low + ((i + 1) * (high - low)) / count,
  }));

/** Measures of the terrace, for drawing and for walking */
export function terracePlan({ heights, terrace, columns }: CultureMuseumContent) {
  const { depthM, steps, halfLengthM, lowerStairsM, upperStairsM } = terrace;
  const upperFront = ORDER_OUT_M + PORCH_M + steps * TREAD_M;
  const lowest = heights.terrace - (heights.floor - heights.terrace);
  return {
    /** Where the upper stairs begin */
    upperFront,
    /** Where the porch before the columns ends */
    porchFront: ORDER_OUT_M + PORCH_M,
    /** Where the lower stairs end */
    lowerBack: depthM - steps * TREAD_M,
    upper: flightOf(upperFront, [heights.terrace, heights.floor], steps),
    lower: flightOf(depthM, [lowest, heights.terrace], steps),
    halfLengthM,
    halfLowerM: lowerStairsM / 2,
    halfUpperM: upperStairsM / 2,
    /** Half the length of the row of columns with the plinths before it */
    halfPorchM: (columns.count * columns.stepM) / 2,
  };
}

/** Stairs, terrace and porch to stand on, plinths and edges that stop people */
export function terraceObstacles(museum: CultureMuseumContent): Obstacles {
  const { frontFrom, frontTo, heights, terrace } = museum;
  const wall = new PlaceWall({
    from: { x: frontFrom[0], z: frontFrom[1] },
    to: { x: frontTo[0], z: frontTo[1] },
    base: 0,
    eave: 0,
  });
  const stages: Stage[] = [];
  const solids: Solid[] = [];
  const walkable = ([left, right]: Range, [near, far]: Range, height: number): void => {
    const [x, , z] = wall.at((left + right) / 2, 0, (near + far) / 2);
    const [nextX, , nextZ] = wall.at((left + right) / 2 + 1, 0, (near + far) / 2);
    const frame = LineFrame.between({ x, z }, { x: nextX, z: nextZ });
    stages.push({ frame, halfLength: (right - left) / 2, halfWidth: (far - near) / 2 + OVERLAP_M, height });
  };
  const solid = ([left, right]: Range, [near, far]: Range): void => {
    const corners = [
      [left, near],
      [right, near],
      [right, far],
      [left, far],
    ] as const;
    solids.push(
      solidOf(
        corners.map(([along, out]) => {
          const [x, , z] = wall.at(along, 0, out);
          return [x, z];
        }),
      ),
    );
  };

  const plan = terracePlan(museum);
  const { upperFront, porchFront, halfLengthM: half, halfPorchM: porch } = plan;
  const { halfUpperM: upper, halfLowerM: lower } = plan;
  // The stairs come first, because the first walkable area at a place counts
  for (const { tread, height } of plan.upper) walkable([-upper, upper], tread, height);
  for (const { tread, height } of plan.lower) walkable([-lower, lower], tread, height);
  walkable([-upper, upper], [ORDER_OUT_M, porchFront], heights.floor);
  walkable([-half, half], [upperFront, terrace.depthM], heights.terrace);
  walkable([-half, -porch], [ORDER_OUT_M, upperFront], heights.terrace);
  walkable([porch, half], [ORDER_OUT_M, upperFront], heights.terrace);

  solid([-wall.length / 2, wall.length / 2], [-BEHIND_FRONT_M, ORDER_OUT_M]);
  solid([-porch, -upper], [ORDER_OUT_M, upperFront]);
  solid([upper, porch], [ORDER_OUT_M, upperFront]);
  const edge: Range = [terrace.depthM, terrace.depthM + WALL_M];
  solid([-half, -lower], edge);
  solid([lower, half], edge);
  solid([-half - WALL_M, -half], [0, edge[1]]);
  solid([half, half + WALL_M], [0, edge[1]]);
  return { stages, solids };
}
