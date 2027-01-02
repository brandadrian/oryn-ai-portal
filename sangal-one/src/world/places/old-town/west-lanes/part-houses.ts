import { lengthOf, type MeasuredWall } from '../measured-city';
import { distanceTo, findWall, type WestSite } from './west-site';

/** Built together in the data: [building, part house, middles of its walls] */
const PART_HOUSES: readonly (readonly [string, string, ...(readonly [number, number])[]])[] = [
  ['404569203', '4045692032', [-98.5, 58.4]],
  ['131849443', '1318494432', [-80.5, 129.5], [-80.8, 135.1], [-84.9, 136.4], [-87.2, 136.2]],
  ['131849443', '1318494433', [-80.5, 124.2], [-80.2, 118.7]],
  ['242696315', '2426963152', [-92.9, 166]],
  ['242696312', '2426963152', [-91.5, 169]],
  ['242696315', '2426963162', [-101, 152.5]],
  ['242696316', '2426963162', [-102.9, 149.5]],
  ['242696294', '2426962942', [-85.8, 184.9], [-88.2, 180.8]],
  ['242696322', '2426963222', [-101.8, 200.8], [-106.7, 202.9], [-100.6, 193.8], [-108, 190.5]],
  ['309651708', '3096517082', [-76.4, 255.7], [-75.7, 259.2]],
  ['309651708', '3096517083', [-72.6, 264.4], [-62.5, 261.8], [-60.3, 256.7], [-68.7, 265.5], [-72.5, 260.7]],
  ['242791355', '2427913552', [-98, 238.6]],
  ['242696308', '2426963082', [-90.6, 247.3], [-89.7, 249.7]],
  ['242696306', '2426963062', [-115.5, 217]],
  ['315435927', '3154359272', [-189, 139]],
  ['404569177', '4045691772', [-143.1, 41.7], [-140, 39]],
  ['404569184', '4045691842', [-174.9, -63], [-177.6, -58.3]],
  ['290512537', '2905125372', [-183.5, -46.5], [-179.2, -48.8]],
  ['290512540', '2905125402', [-188.1, -38.1]],
  ['290512536', '2905125362', [-192, -30.3], [-194.6, -22.8]],
  ['290512535', '2905125352', [-197, -16.8]],
];
const MAX_DISTANCE_M = 1.2;
const GAP_M = 0.05;
/** Part houses along the Graben whose sides count as street sides */
const AT_GRABEN = /^(40456918|29051253|29051254)\d2$/;

/** Gives a wall to a part house and moves it a little back, so that the neighbours do not flicker */
function giveTo(wall: MeasuredWall, id: string): void {
  const length = lengthOf(wall) || 1;
  const dx = ((wall[3] - wall[1]) / length) * -GAP_M;
  const dz = ((wall[2] - wall[0]) / length) * GAP_M;
  wall[0] += dx;
  wall[2] += dx;
  wall[1] += dz;
  wall[3] += dz;
  wall[10] = id;
}

/** Splits houses that are built together into their part houses */
export function splitPartHouses(site: WestSite): void {
  for (const [id, part, ...middles] of PART_HOUSES)
    for (const [x, z] of middles) {
      const found = findWall(site, id, x, z);
      if (!found) continue;
      if (distanceTo(found, x, z) < MAX_DISTANCE_M) giveTo(found[0], part);
    }
  for (const [wall] of site.walls) if (AT_GRABEN.test(wall[10] ?? '')) wall[7] = 1;
}
