import { placeAt, type SouthSite } from './site';

type Spot = readonly [number, number];

/** Planks, posts and rails: a jetty along a line, walkable above the water */
export function drawBoardwalk(
  site: SouthSite,
  [first, second]: readonly [Spot, Spot],
  y: number,
  wid: number,
  hasBlocks = false,
): void {
  const length = Math.hypot(second[0] - first[0], second[1] - first[1]);
  const place = placeAt(
    site,
    (first[0] + second[0]) / 2,
    (first[1] + second[1]) / 2,
    Math.atan2(-(second[1] - first[1]), second[0] - first[0]),
  );
  const rise = length / 2;
  place.quad(
    site.materials.deckAcross,
    [
      [-rise, y, wid / 2],
      [rise, y, wid / 2],
      [rise, y, -wid / 2],
      [-rise, y, -wid / 2],
    ],
    length / 2.2,
    wid / 2.2,
  );
  for (const sign of [-1, 1]) {
    place.box([0, y - 0.06, (sign * wid) / 2], [length, 0.12, 0.08], 0xa9a192);
    for (let along2 = -rise + 0.5; along2 < rise; along2 += 3)
      place.box([along2, y - 0.75, sign * (wid / 2 - 0.15)], [0.16, 1.3, 0.16], 0x4f4232);
  }
  if (hasBlocks)
    for (let along3 = -rise + 2.5; along3 < rise - 1; along3 += 5)
      for (const sign2 of [-1, 1]) {
        place.box([along3, y + 0.33, sign2 * (wid / 2 - 0.3)], [0.5, 0.6, 0.5], 0x3a3833);
        place.box([along3, y + 0.66, sign2 * (wid / 2 - 0.28)], [0.56, 0.05, 0.56], 0xb9b3a4);
      }
  site.water.addDeck(site.tile, [place.x, place.z], [rise + 0.3, wid / 2], place.turn, y);
}
