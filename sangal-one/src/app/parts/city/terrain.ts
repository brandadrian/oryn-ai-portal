// Ground of the old town, see domain/city/ and world/city/old-town-ground.ts
import { drapeTriangles } from '../../../domain/city/drape';
import { isInHouse, type Footprints } from '../../../domain/city/footprints';
import { heightInGrid } from '../../../domain/city/height-grid';
import { isInOldTown } from '../../../domain/city/old-town-area';
import { addOldTownGround } from '../../../world/city/old-town-ground';
import { measured } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

let footprints: Footprints;
export const footprint = (x: number, z: number): boolean => isInHouse(footprints, x, z);
/** Lays flat triangles onto the ground */
export const drape = (
  positions: readonly number[],
  uvs: readonly number[],
  isDivided = false,
): [positions: number[], uvs: number[]] =>
  drapeTriangles(positions, uvs, isDivided, (x, z) => game.ground(x, z));

export function setup(): void {
  const [x0, , z0] = measured.area;
  const { terrain: heights, nx: columns, nz: rows, step } = measured;
  const grid = { heights, columns, rows, step, x0, z0 };
  footprints = { ...measured.foot, x0, z0 };
  game.ground = (x, z) => {
    const height = parts.districts.isReady && !isInOldTown(x, z) ? game.districtGround(x, z) : null;
    return height ?? heightInGrid(grid, x, z);
  };
  addOldTownGround(parts.renderer.S, grid, parts.districtBuild.withGrit(parts.renderer.stone));
}
