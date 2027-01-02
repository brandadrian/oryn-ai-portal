import { CylinderGeometry } from 'three';
import { createPlacedSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import { findStreetWall, type OldTownSite } from '../old-town-site';
import type { Gables } from './gables';
import { HouseWall } from './house-wall';

/** Radius at the top and bottom, height of the middle, height and colour of each ring; 0 is the plaster */
const towerRings = (bottom: number, eave: number) =>
  [
    [1.5, 1.5, (bottom + eave) / 2, eave - bottom, 0],
    [1.5, 0.5, bottom - 0.4, 0.8, 0xc9bb98],
    [1.7, 1.7, eave, 0.3, 0xc9bb98],
    [1.05, 1.65, eave + 0.7, 1.2, 0x55504c],
    [0.5, 1.05, eave + 1.6, 0.6, 0x55504c],
    [0.03, 0.45, eave + 3, 2.2, 0x55504c],
  ] as const;

/** Goliathgasse 12: round corner tower with a hood */
function drawCornerTower(site: OldTownSite): void {
  const [wall] = findStreetWall(site, '404572396', -49, -287);
  const [x, z] = wall[1] > wall[3] ? [wall[0], wall[1]] : [wall[2], wall[3]];
  const eave = wall[5];
  const bottom = wall[4] + 3.4;
  const plaster = createPlacedSurface(site.tools.kit.plasters.get(16, false), 0xe9dfc2);
  for (const [top, foot, y, height, color] of towerRings(bottom, eave))
    addMesh(
      site.scene,
      new CylinderGeometry(top, foot, height, 16),
      color ? createPlacedSurface(null, color) : plaster,
      [x, y, z],
    );
  for (let floor = 0; floor < 3; floor++)
    for (let column = -2; column < 3; column++) {
      const turn = Math.atan2(-1, 0.25) + column * 0.55 + 0.75;
      const y = bottom + 1.7 + (floor * (eave - bottom - 0.6)) / 3;
      for (const kind of ['pane', 'frame', 'sash'])
        site.batch.part(
          kind,
          [x + 1.52 * Math.sin(turn), y, z + 1.52 * Math.cos(turn)],
          [0.6, 1.6, 1],
          [turn, 0],
          kind === 'frame' ? 0xc9bb98 : 0xffffff,
        );
    }
}

/** Goliathgasse 12, Metzgergasse 5 with a band of windows and a hoist gable, Engelgasse 13 with a pointed roof */
export function drawCornerHouses(site: OldTownSite, gables: Gables): void {
  drawCornerTower(site);
  const wall = new HouseWall(site, '311104319', -107, -239);
  const y = wall.groundFloor + 0.15 + wall.floorHeight * 0.5;
  wall.add('part', [0, y, 0.05], [wall.length - 0.3, 1.55, 0.1], 0x59554e);
  for (let pane = 0; pane < 9; pane++) {
    const along = ((pane - 4) * (wall.length - 0.5)) / 9;
    wall.add('pane', [along, y, 0.17], [0.52, 1.3, 1]);
    wall.add('sash', [along, y, 0.16], [0.54, 1.3, 1], 0x8a3038);
  }
  gables.draw(wall, { along: 0.4, width: 2, height: 2.3, color: 0xefe8da, beam: 0xb9ab96 });
  const tower = new HouseWall(site, '311073789', -182, -240);
  tower.add('hip', [0, tower.height, -3], [3, 5.6, 3.2], 0x59636c);
  tower.add('part', [0, tower.height + 5.9, -1.4], [0.07, 1.6, 0.07], 0x59636c);
}
