import type { District } from './district-ground';
import type { RoadLine } from './passers-by';

/** The straight pieces of all roads and paths of a tile, in metres. Every tile is worked out once. */
export function createRoadLines(widthOf: (kind: string) => number): (tile: District) => RoadLine[] {
  const known = new WeakMap<District, RoadLine[]>();
  const linesOf = (tile: District): RoadLine[] =>
    tile.roads.flatMap(([name, kind, bridge, , points]) => {
      const lines: RoadLine[] = [];
      const xAt = (i: number) => tile.cx + (points[i] ?? 0) / 100;
      const zAt = (i: number) => tile.cz + (points[i] ?? 0) / 100;
      for (let i = 2; i < points.length; i += 2)
        lines.push([xAt(i - 2), zAt(i - 1), xAt(i), zAt(i + 1), widthOf(kind) / 2, kind, name, bridge]);
      return lines;
    });
  return (tile) => {
    const lines = known.get(tile) ?? linesOf(tile);
    known.set(tile, lines);
    return lines;
  };
}
