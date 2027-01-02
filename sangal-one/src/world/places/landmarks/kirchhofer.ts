import type { LandmarksContent } from '../../../content/schemas/landmarks';
import type { DistrictHouse, DistrictTile } from '../place-kit/district-tile';
import { drawMeasuredRoof } from '../place-kit/measured-walls';
import { PlaceWall } from '../place-kit/place-wall';
import { Facade } from './facade';
import type { Site } from './site';
import { drawClassicWindow } from './windows';

type Content = LandmarksContent['kirchhofer'];
type Front = Content['walls'][number];

const SANDSTONE = 0xd8cfb6;
const DARKER = 0xc9c0a8;
const LIGHTER = 0xe0d8c1;
const FOOT_Y = -6.9;
const EAVE_Y = 5.75;
const WINDOW_WOOD = 0x6b4b35;

const facadeOf = (site: Site, { from, to }: Front): Facade =>
  new Facade(
    new PlaceWall({
      from: { x: from[0], z: from[1] },
      to: { x: to[0], z: to[1] },
      base: FOOT_Y,
      eave: EAVE_Y,
    }),
    site,
    { shift: 0.25 },
  );

/** Barred cellar window below, two classical windows above; the last bay of the long front has the door */
function drawBay(
  facade: Facade,
  middle: number,
  { isDoor, isCorner }: { isDoor: boolean; isCorner: boolean },
): void {
  const look = { color: SANDSTONE, style: 'sims', wood: WINDOW_WOOD } as const;
  if (isDoor) {
    facade.put('tor', [middle, -4.9, 0.36], [1.9, 3.5, 1], 0x9a6a48);
    facade.put('rund', [middle, -4.9, 0.28], [1.9, 3.5, 1.4], SANDSTONE);
  } else {
    facade.put('pane', [middle, -5.45, 0.16], [1.15, 0.8, 1], 0x39424a);
    facade.put('sturz', [middle, -4.95, 0.16], [1.5, 0.25, 0.3], SANDSTONE);
    for (const off of [-0.4, -0.2, 0, 0.2, 0.4])
      facade.put('part', [middle + off, -5.45, 0.22], [0.04, 0.8, 0.05], 0x23272a);
    drawClassicWindow(facade, [middle, -2.3], [isCorner ? 1.45 : 1.2, 2.5], look);
  }
  drawClassicWindow(facade, [middle, 2.25], [isCorner ? 1.45 : 1.15, 2.6], look);
}

function drawFront(site: Site, front: Front, index: number): void {
  const facade = facadeOf(site, front);
  const { length } = facade;
  const { rustication, plaster } = site.materials;
  const width = length / front.bays;
  facade.skin([FOOT_Y, -4.4], { material: rustication, color: DARKER, out: 0.12, across: 2.6, up: 1.3 });
  facade.skin([-4.4, 0], { material: rustication, color: SANDSTONE, out: 0.06, across: 3.2, up: 1.1 });
  facade.skin([0, EAVE_Y], { material: plaster, color: LIGHTER, out: 0.03 });
  for (const [y, height, depth] of [
    [-4.45, 0.28, 0.3],
    [0, 0.3, 0.34],
    [0.45, 0.12, 0.16],
    [4.55, 0.16, 0.18],
    [5.25, 0.2, 0.3],
    [5.7, 0.34, 0.75],
  ] as const)
    facade.cornice(y, height, depth, SANDSTONE);
  facade.row(0.55, (middle) => {
    facade.put('part', [middle, 5.44, 0.2], [0.24, 0.2, 0.36], LIGHTER);
  });
  for (let i = 0; i < front.bays; i++)
    drawBay(facade, (i + 0.5) * width - length / 2, {
      isDoor: index === 2 && i === front.bays - 1,
      isCorner: index === 1,
    });
  for (const side of [-1, 1]) {
    facade.put('part', [side * (length / 2 - 0.02), -3.3, -0.02], [0.62, 7.2, 0.34], DARKER);
    facade.put('part', [side * (length / 2 - 0.02), 2.8, -0.04], [0.56, 5.7, 0.28], LIGHTER);
  }
}

/** Name on two of the fronts */
function drawNames(site: Site, walls: Content['walls']): void {
  for (const [index, middle, half] of [
    [0, 2.98, 0.8],
    [2, -11.73, 0.85],
  ] as const) {
    const front = walls[index];
    if (!front) continue;
    const facade = facadeOf(site, front);
    site.faces.quad(site.materials.museum, 0xffffff, [
      facade.at(middle - half, 4.05, 0.13),
      facade.at(middle + half, 4.05, 0.13),
      facade.at(middle + half, 4.6, 0.13),
      facade.at(middle - half, 4.6, 0.13),
    ]);
  }
}

/** Steep slate before the set back top floor */
function drawSlateSlope(site: Site, corners: Content['slateSlope']): void {
  let along = 0;
  for (let index = 1; index < corners.length; index++) {
    const from = corners[index - 1];
    const to = corners[index];
    if (!from || !to) continue;
    const next = along + Math.hypot(to.foot[0] - from.foot[0], to.foot[1] - from.foot[1]) / 2.4;
    site.faces.quad(
      site.materials.slabs,
      0x6a6462,
      [[from.foot[0], 5.86, from.foot[1]], [to.foot[0], 5.86, to.foot[1]], [...to.head], [...from.head]],
      [
        [along, 0],
        [next, 0],
        [next, 1.2],
        [along, 1.2],
      ],
    );
    along = next;
  }
}

/** The house is only a part of a row: its walls lose the standard facade, the rest of the row keeps it */
function takeOver(tile: DistrictTile, id: string): DistrictHouse | null {
  const house = tile.houses.find(
    (one) =>
      String(one.id) === id &&
      one.p.some(
        (corner) =>
          Math.hypot((corner[0] ?? 0) / 100 + tile.cx - 255.7, (corner[1] ?? 0) / 100 + tile.cz + 359.8) < 1,
      ),
  );
  if (!house) return null;
  const isFront = (corner: number[]): boolean => {
    const x = ((corner[0] ?? 0) + (corner[2] ?? 0)) / 200 + tile.cx;
    const z = ((corner[1] ?? 0) + (corner[3] ?? 0)) / 200 + tile.cz;
    return z > -366 && x < 289 && !(x > 266.5 && z < -368);
  };
  const rest = house.p.filter((corner) => !isFront(corner));
  if (rest.length === house.p.length) return null;
  house.p = rest;
  return house;
}

/** Kirchhoferhaus: sandstone, slanted corner, rusticated ground floor, barred cellar windows */
export function drawKirchhoferHouse(site: Site, content: Content): void {
  const house = takeOver(site.tile, content.house);
  if (!house) return;
  content.walls.forEach((front, index) => {
    drawFront(site, front, index);
  });
  drawNames(site, content.walls);
  drawMeasuredRoof(site.tile, house, site.faces, (normal, height) =>
    normal[1] > 0.15 && height > 5 ? [site.materials.slabs, 0x6a6462] : null,
  );
  drawSlateSlope(site, content.slateSlope);
}
