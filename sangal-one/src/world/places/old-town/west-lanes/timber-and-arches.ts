import { colorNumber, type WallFrame } from '../../../building-kit/wall-frame';
import type { MeasuredWall } from '../measured-city';
import { frameOn, type HouseDescription, type WallOfHouse } from '../old-town-site';
import { findTopOfWall, type RoofTriangles } from './roof-edges';
import { ownerOfWall, type WestSite } from './west-site';

const FRAMING_STEP_M = 1.5;
const POST_M = 1.25;
const SCAN_M = 0.15;

/** Timber framing in the gable above the eave, where the measured roof rises */
function drawGableFraming(
  site: WestSite,
  triangles: RoofTriangles,
  [wall, house]: WallOfHouse,
  beam?: number,
): void {
  const frame = frameOn(site.batch, wall);
  const { length } = frame;
  const top = findTopOfWall(site.city, triangles, wall, house);
  const eave = wall[5] - wall[4];
  for (let y = eave + FRAMING_STEP_M; y < wall[6] - wall[4] - 0.6; y += FRAMING_STEP_M) {
    let [left, right]: [number | null, number | null] = [null, null];
    for (let along = -length / 2; along <= length / 2; along += SCAN_M)
      if (top(along) - wall[4] > y + 0.1) {
        left ??= along;
        right = along;
      }
    if (right !== null && left !== null && right - left > 0.6)
      frame.part('part', [(left + right) / 2, y, 0.1], [right - left, 0.17, 0.1], beam);
  }
  for (let along = -length / 2 + 1; along < length / 2 - 0.5; along += length / Math.round(length / POST_M)) {
    const postTop = top(along) - wall[4] - 0.15;
    if (postTop > eave + 0.5)
      frame.part('part', [along, (eave + postTop) / 2, 0.09], [0.15, postTop - eave, 0.08], beam);
  }
}

/** Round arches in the ground floor, as many as fit up to the given number */
function drawArches(
  frame: WallFrame,
  house: HouseDescription,
  [count, color]: readonly [number, string],
): void {
  const { length, height } = frame;
  const arches = Math.min(count, Math.floor(length / 2));
  const step = length / arches;
  const groundFloor =
    house.hasShop === false ? Math.min(3.5, height * 0.36) : Math.min(4.3, height * 0.4) - 0.95;
  const width = Math.min(step * 0.62, groundFloor * 0.56, 1.9);
  for (let index = 0; index < arches; index++) {
    const along = (index + 0.5) * step - length / 2;
    const y = groundFloor * 0.46;
    frame.part('arch', [along, y, 0.3], [width, (groundFloor * 0.86) / 1.9, 1], 0xaab2b8);
    frame.part(
      'ring',
      [along, y, 0.14],
      [width * 1.02, (groundFloor * 0.86) / 1.88, 1.4],
      colorNumber(color),
    );
    frame.part('part', [along, y, 0.33], [0.06, groundFloor * 0.8, 0.04], 0x4a4238);
    frame.part('part', [along, y + 0.2, 0.33], [width * 0.96, 0.06, 0.04], 0x4a4238);
  }
}

const isFront = (wall: MeasuredWall) => !!wall[7] || !!wall[8];
const archesOf = (house: HouseDescription) => ('arches' in house ? house.arches : undefined);
const beamOf = ({ beam }: HouseDescription) => (beam === undefined ? undefined : colorNumber(beam));

function drawWall(site: WestSite, triangles: RoofTriangles, wallOfHouse: WallOfHouse): void {
  const [wall] = wallOfHouse;
  const house = site.houses.get(ownerOfWall(wallOfHouse));
  if (!house || !isFront(wall)) return;
  const arches = archesOf(house);
  if (!arches && house.kind !== 'timber') return;
  const frame = frameOn(site.batch, wall);
  const hasGable = wall[6] - wall[5] > 1.6 && frame.length > 4;
  if (house.kind === 'timber' && hasGable) drawGableFraming(site, triangles, wallOfHouse, beamOf(house));
  const isGroundFront = !!wall[7] && !wall[8] && frame.length > 3;
  if (arches && isGroundFront) drawArches(frame, house, arches);
}

/** Timber framing in the gables and round arches in the ground floors of all houses that ask for them */
export function drawTimberAndArches(site: WestSite, triangles: RoofTriangles): void {
  for (const wallOfHouse of site.walls) drawWall(site, triangles, wallOfHouse);
}
