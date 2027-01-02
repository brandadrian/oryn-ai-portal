// SANGAL ONE · Ground of the old town. Former names for domain/city/ and world/city/old-town-ground.ts
import { parts } from '../parts';
import { drapeTriangles } from '../../../domain/city/drape';
import { isInHouse } from '../../../domain/city/footprints';
import { heightInGrid } from '../../../domain/city/height-grid';
import { isInOldTown } from '../../../domain/city/old-town-area';
import { addOldTownGround } from '../../../world/city/old-town-ground';
import { measured } from '../core/loaded-data';
import { game } from '../core/state';

let footprints;
export const footprint = (x, z) => isInHouse(footprints, x, z);
export const drape = (positions, uvs, isDivided) =>
  drapeTriangles(positions, uvs, !!isDivided, (x, z) => game.ground(x, z));

export function setup() {
  const [x0, , z0] = measured.area;
  const { terrain: heights, nx: columns, nz: rows, step } = measured;
  const grid = { heights, columns, rows, step, x0, z0 };
  footprints = { ...measured.foot, x0, z0 };
  game.ground = (x, z) => {
    const height = measured.districtsReady && !isInOldTown(x, z) ? game.districtGround(x, z) : null;
    return height ?? heightInGrid(grid, x, z);
  };
  addOldTownGround(parts.renderer.S, grid, parts.renderer.stone);
}
