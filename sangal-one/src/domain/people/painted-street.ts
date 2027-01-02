// The painted road of a place that draws its own ground. It is wider than the lanes of buses and cars (FR-111)
import type { BlumenbergplatzContent, WallCorners } from '../../content/schemas/blumenbergplatz';
import { isInsideOutline } from './player-rules';

type Point = readonly [x: number, z: number];
type Outline = readonly Point[];
type Place = Pick<
  BlumenbergplatzContent,
  'asphalt' | 'pavement' | 'grass' | 'islands' | 'mainRoadWall' | 'railCut'
>;

function cornersOf(place: Place, { wall, edge, from = 0, reversed, shift = [0, 0] }: WallCorners): Point[] {
  // The edge of the rail cut is no road, a straight line between the neighbouring corners is enough there
  if (wall === 'railCut') return [];
  const corners = place.mainRoadWall[edge].slice(from).map(([x, z]): Point => [x + shift[0], z + shift[1]]);
  return reversed ? corners.reverse() : corners;
}

/** The strip to the left of a kerb, as the game draws it */
function besideKerb(line: Outline, width: number): Point[][] {
  const pairs = line.map((point, i): [Point, Point] => {
    const [[fromX, fromZ], [toX, toZ]] = [line[i - 1] ?? point, line[i + 1] ?? point];
    const length = Math.hypot(toX - fromX, toZ - fromZ) || 1;
    return [
      point,
      [point[0] + ((toZ - fromZ) / length) * width, point[1] - ((toX - fromX) / length) * width],
    ];
  });
  return pairs.slice(1).flatMap(([end, farEnd], i) => {
    const before = pairs[i];
    return before ? [[before[0], end, farEnd, before[1]]] : [];
  });
}

/** Is there painted road, up to the kerb? Pavements, grass and islands lie on top of it. */
export function createPaintedStreet(place: Place): (x: number, z: number) => boolean {
  const road = place.asphalt.map((outline) =>
    outline.flatMap((piece): Outline => ('wall' in piece ? cornersOf(place, piece) : [piece])),
  );
  const onTop: Outline[] = [
    ...place.pavement.flatMap((piece) => {
      if (piece.kind === 'kerb') return besideKerb(piece.line, piece.width);
      return piece.material === 'patch' ? [] : [piece.outline];
    }),
    ...place.grass,
    ...place.islands.flatMap((island) => ('outline' in island ? [island.outline] : [])),
  ];
  const isIn = (outlines: readonly Outline[], x: number, z: number) =>
    outlines.some((outline) => isInsideOutline(x, z, outline));
  return (x, z) => isIn(road, x, z) && !isIn(onTop, x, z);
}
