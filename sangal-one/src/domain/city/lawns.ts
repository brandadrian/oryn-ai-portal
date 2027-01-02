// Lawns of the loaded tiles and the ways across them
import type { Ring } from './ring';
import type { CityTile } from './tile';

/** Rings of the lawns of a tile in metres of the city */
export const lawnsOf = ({ areas, cx, cz }: Pick<CityTile, 'areas' | 'cx' | 'cz'>): Ring[] =>
  areas.flatMap(([kind, rings]) =>
    kind === 'grass' || kind === 'garden'
      ? rings.map((ring) =>
          Array.from({ length: ring.length / 2 }, (_, i): [number, number] => [
            cx + (ring[i * 2] ?? 0) / 100,
            cz + (ring[i * 2 + 1] ?? 0) / 100,
          ]),
        )
      : [],
  );

/** Half the width of a path with its edge, no blade grows there */
const PATH_M = 1.8;

interface TileWithRoads {
  cx: number;
  cz: number;
  roads: readonly (readonly [unknown, unknown, unknown, unknown, readonly number[], ...unknown[]])[];
}

/** Whether a point lies on a way, for points up to `radius` around the middle */
export function pathTest(
  tiles: readonly TileWithRoads[],
  middle: { x: number; z: number },
  radius: number,
): (x: number, z: number) => boolean {
  const segments = tiles.flatMap(({ roads, cx, cz }) =>
    roads.flatMap(([, , , , line]) => {
      const points: [number, number][] = [];
      for (let i = 0; i < line.length; i += 2)
        points.push([cx + (line[i] ?? 0) / 100, cz + (line[i + 1] ?? 0) / 100]);
      return points.slice(1).flatMap((to, i) => {
        const from = points[i] ?? to;
        const half = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
        const reach = radius + Math.hypot(to[0] - from[0], to[1] - from[1]) / 2;
        return Math.hypot(half[0] - middle.x, half[1] - middle.z) < reach ? [[from, to] as const] : [];
      });
    }),
  );
  return (x, z) =>
    segments.some(([[ax, az], [bx, bz]]) => {
      const [dx, dz] = [bx - ax, bz - az];
      const share = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - ax - share * dx, z - az - share * dz) < PATH_M;
    });
}
