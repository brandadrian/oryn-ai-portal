import { BLUE, drawBathHouse, type BathHouse } from './bath-house';
import { drawBoardwalk } from './boardwalk';
import { drawMeasuredShape, onlyRoof } from './measured-shape';
import { placeAt, type SouthSite } from './site';

const HOUSE_IN_WATER = '125682190';
const HOUSE_ON_SHORE = '100300377';
const WATER_M = 105.8;
const POST = 0xe4e2cd;

const SHORE_WINGS = {
  W: 4.4,
  f: 107.2,
  e: 110.3,
  top: 111.2,
  lv: WATER_M,
  frame: BLUE,
  post: POST,
  axis: 2.4,
};

/** The house between the wings with the entrance */
function drawMiddle(site: SouthSite, sign: string): void {
  const place = placeAt(site, 1088.1, 206.3, Math.atan2(-0.321, -0.947));
  const { mint } = site.materials;
  for (const sign2 of [-1, 1]) {
    place.wall(mint, [-7.6, 7.6], [106.2, 112], sign2 * 3.6);
    place.side(mint, sign2 * 7.6, [106.2, 112], [-3.6, 3.6]);
    for (let along = -7.6; along < 7.7; along += 1.9)
      place.box([along, 109.3, sign2 * 3.65], [0.15, 5.4, 0.1], BLUE);
    for (const y of [107.2, 109.6, 111.9]) place.box([0, y, sign2 * 3.65], [15.2, 0.15, 0.1], BLUE);
    for (let along2 = -6.6; along2 < 7; along2 += 1.9)
      if (Math.abs(along2) > 1)
        place.part('pane', [along2, 110.7, sign2 * 3.68], [1.1, 1.5, 1], 0xffffff, sign2 > 0 ? 0 : Math.PI);
  }
  place.box([0, 108.3, 3.7], [1.7, 2.3, 0.1], 0x2b3a3a);
  const board = site.labels.get(sign, '#1f4f8f', '#ffffff');
  place.wall(board, [-1.4, 1.4], [109.75, 110.35], 3.8, 99);
  place.quad(site.labels.get(sign, '#1f4f8f', '#ffffff'), [
    [-1.4, 109.75, 3.82],
    [1.4, 109.75, 3.82],
    [1.4, 110.35, 3.82],
    [-1.4, 110.35, 3.82],
  ]);
}

function drawPoolWings(site: SouthSite): void {
  const wing = {
    f: 106.6,
    e: 110,
    top: 111.3,
    lv: WATER_M,
    frame: BLUE,
    post: POST,
    land: true,
    board: site.materials.mint,
  };
  const wings: BathHouse[] = [
    {
      ...wing,
      x: 1071.5,
      z: 224.4,
      n: [-0.26, -0.966],
      L: 12.2,
      W: 5.7,
      curt: [0, 2.2],
      ends: [1, 1],
      tief: 1.9,
    },
    {
      ...wing,
      x: 1089,
      z: 229.8,
      n: [0.797, -0.604],
      L: 12.4,
      W: 5.3,
      curt: [2.2, 0],
      ends: [1, 1],
      tief: 1.9,
    },
    {
      ...wing,
      x: 1081.2,
      z: 224.2,
      n: [0.321, -0.947],
      L: 7.6,
      W: 7.4,
      e: 111,
      ends: [0, 0],
      tief: 2.6,
      top: 112.7,
    },
  ];
  for (const house of wings) drawBathHouse(site, house);
}

/** Women's bath: the bath house on the shore and the house in the water, both with wings around a pool */
export function drawWomenBath(site: SouthSite, sign: string): void {
  drawMeasuredShape(site.batch, site.tile, {
    id: HOUSE_IN_WATER,
    pick: onlyRoof(site.materials.tileAged),
    metres: 2.6,
  });
  drawMeasuredShape(site.batch, site.tile, {
    id: HOUSE_ON_SHORE,
    pick: onlyRoof(site.materials.tileAged),
    metres: 2.6,
  });
  drawBathHouse(site, { ...SHORE_WINGS, x: 1069, z: 206.3, n: [-0.26, -0.966], L: 16.4, ends: [0, 1] });
  drawBathHouse(site, { ...SHORE_WINGS, x: 1102, z: 217.6, n: [0.797, -0.604], L: 16, ends: [1, 0] });
  drawMiddle(site, sign);
  drawPoolWings(site);
  drawBoardwalk(
    site,
    [
      [1083.5, 220],
      [1086.4, 210.6],
    ],
    106.6,
    1.8,
  );
}
