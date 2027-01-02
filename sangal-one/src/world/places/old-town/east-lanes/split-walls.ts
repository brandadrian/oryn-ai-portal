import { findStreetWall, type OldTownSite } from '../old-town-site';
import type { MeasuredWall } from '../measured-city';

/** Part house and its share of the wall, from left to right */
type Part = readonly [id: string, share: number];

/** Rows of houses that are one building in the data are split into their parts at the wall nearest to x, z */
function splitWall(
  site: OldTownSite,
  [id, x, z]: readonly [string, number, number],
  parts: readonly Part[],
  out = 0.04,
): void {
  const [wall, house] = findStreetWall(site, id, x, z);
  const [fromX, fromZ, toX, toZ] = wall;
  const length = Math.hypot(toX - fromX, toZ - fromZ);
  const dx = ((fromZ - toZ) / length) * out;
  const dz = ((toX - fromX) / length) * out;
  let done = 0;
  const pieces = parts.map(([part, share]) => {
    const start = done;
    const piece = wall.slice() as MeasuredWall;
    done += share;
    piece[0] = fromX + (toX - fromX) * start + dx;
    piece[1] = fromZ + (toZ - fromZ) * start + dz;
    piece[2] = fromX + (toX - fromX) * done + dx;
    piece[3] = fromZ + (toZ - fromZ) * done + dz;
    piece[9] = '';
    piece[10] = part;
    return piece;
  });
  house[6].splice(house[6].indexOf(wall), 1, ...pieces);
}

/** Garages and workshops on the north side of the Zeughausgasse */
const ZEUGHAUSGASSE_NORTH = [
  [81, 22.5],
  [93.5, 26],
  [102, 28],
  [111, 30.5],
  [123, 34],
  [132, 36],
] as const;

export function splitWalls(site: OldTownSite): void {
  splitWall(
    site,
    ['311107333', -34, -70],
    [
      ['3111073331', 0.35],
      ['3111073332', 0.65],
    ],
  );
  splitWall(site, ['396666857', -21, -11], [['3966668571', 1]]);
  splitWall(site, ['396666857', -5, -10], [['3966668572', 1]]);
  splitWall(site, ['404540517', 36, -122.7], [['4045405171', 1]]);
  splitWall(site, ['404547815', 38, 7], [['4045478151', 1]]);
  splitWall(site, ['311073772', -180, -227], [['3110737721', 1]]);
  splitWall(site, ['311107320', -68.6, -244], [['311107320', 1]]);
  ZEUGHAUSGASSE_NORTH.forEach(([x, z], index) => {
    splitWall(site, ['131608041', x, z], [['131608041' + String(index + 1), 1]]);
  });
  // Marktgasse 28: the measured front is uneven, so a straight one stands before it
  splitWall(site, ['396666851', -21, 28], [['396666851', 1]], 0.45);
}
