import type { Position } from '../../../shared/geometry';
import type { DrawStationPart } from './station-look';
import type { StationSite } from './station-site';
import { WallPlane } from './wall-plane';

const ROOFS: [number, number, number, number][] = [
  [-7.2, -9.9, 4.3, 3.8],
  [-9.9, -12.2, 3.8, 4.2],
];

/** Platform with a yellow safety line and posts along the two tracks */
function drawPlatform(site: StationSite): void {
  for (let along = -190; along < -146; along += 4) {
    site.box([along + 2, -7.6, 0.1], [4.02, 0.28, 0.4], 0xcfcabe);
    site.box([along + 2, -8.5, 0.05], [4, 0.05, 0.12], 0xe8b92c);
  }
  for (let along = -186; along < -150; along += 7) site.post([along, -9.9], 3.9, 0x6b7073, 0.12);
}

/** Station of the Appenzeller Bahnen beside the main station */
export const drawAnnex: DrawStationPart = (site, look) => {
  const { annexLetters, hallRoof, roofGlass, stationName } = look.materials;
  const front = new WallPlane(site, [-596.1, 240.8, -607.9, 230.7]);
  front.quad(annexLetters, [-3.6, 3.6], [5.2, 5.95], 0.14);
  front.add('stArch', [0, 2.7, -0.55], [15.6, 2, 0.6], 0xbfb6a2);
  front.add('part', [0, 5, 0.12], [front.length, 0.22, 0.24], 0xcfc6b0);
  drawPlatform(site);
  const at = (along: number, across: number, y: number): Position => site.grid.position(along, across, y);
  const [roofX, roofZ] = site.grid.spot(-168, -9);
  if (site.isMine(roofX, roofZ))
    for (const [near, far, nearY, farY] of ROOFS) {
      site.quad(
        hallRoof,
        [at(-188, near, nearY), at(-148, near, nearY), at(-148, far, farY), at(-188, far, farY)],
        20,
        1,
      );
      site.quad(
        roofGlass,
        [
          at(-188, near, nearY - 0.15),
          at(-148, near, nearY - 0.15),
          at(-148, far, farY - 0.15),
          at(-188, far, farY - 0.15),
        ],
        20,
        1,
      );
    }
  const [x, z] = site.grid.spot(-168, -9.9);
  if (site.isMine(x, z))
    for (const face of [-1, 1]) {
      const sign = (along: number, lift: number): Position => {
        const [signX, signZ] = site.grid.spot(-168 + face * along, -9.9 + face * 0.08);
        return [signX, 3 + lift, signZ];
      };
      site.quad(stationName, [sign(1.7, -0.32), sign(-1.7, -0.32), sign(-1.7, 0.32), sign(1.7, 0.32)]);
    }
};
