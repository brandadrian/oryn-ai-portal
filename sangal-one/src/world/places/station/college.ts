import type { DrawStationPart } from './station-look';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane } from './wall-plane';

const FRAME = 0xbfb49c;

/** College of applied sciences: light grid, glass in the ground floor */
export const drawCollege: DrawStationPart = (site, look) => {
  const id = look.place.buildings.college;
  const { collegeGrid, flatGrey } = look.materials;
  drawShell(site, id, {
    wall: collegeGrid,
    roof: flatGrey,
    flat: flatGrey,
    wallPicture: (along, y) => [along / 5.8, y / 7.25],
  });
  for (const wall of wallsOf(site.tile, id)) {
    const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]);
    plane.add('part', [0, wall.eave - 0.3, 0.12], [wall.length + 0.2, 0.9, 0.3], 0xc3b89f);
    if (wall.base < 3 && wall.length > 15) {
      const count = Math.round(wall.length / 5.8);
      for (let i = 0; i < count; i++) {
        const along = ((i + 0.5) * wall.length) / count - wall.length / 2;
        const y = wall.base + 1.9;
        plane.add('pane', [along, y, 0.1], [(wall.length / count) * 0.82, 3.9, 1], 0xe3ecee);
        plane.add('part', [along - wall.length / count / 2, y, 0.1], [0.5, 4.2, 0.3], FRAME);
      }
      plane.add('part', [0, wall.base + 4.2, 0.25], [wall.length, 0.5, 0.6], FRAME);
    }
  }
};
