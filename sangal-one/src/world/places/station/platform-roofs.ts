import type { Position } from '../../../shared/geometry';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

const GREEN = 0x5d6a62;
const GREY = 0x6b7073;
const SECTION_M = 10;

/** Flat roof over a platform: from and to along the tracks, near and far side, their heights */
interface Roof {
  from: number;
  to: number;
  near: number;
  far: number;
  nearHeight: number;
  farHeight: number;
  color: number;
}

function drawRoofSection(
  site: StationSite,
  look: StationLook,
  roof: Roof,
  [start, end]: [number, number],
): void {
  const { near, far, nearHeight, farHeight, color } = roof;
  const [x, z] = site.grid.spot((start + end) / 2, (near + far) / 2);
  if (!site.isMine(x, z)) return;
  const ground = site.groundAt(x, z);
  const at = (along: number, across: number, y: number): Position => {
    const [atX, atZ] = site.grid.spot(along, across);
    return [atX, ground + y, atZ];
  };
  const { hallRoof, roofGlass } = look.materials;
  site.quad(
    hallRoof,
    [
      at(start, near, nearHeight),
      at(end, near, nearHeight),
      at(end, far, farHeight),
      at(start, far, farHeight),
    ],
    5,
    3,
  );
  site.quad(
    roofGlass,
    [
      at(start, near, nearHeight - 0.16),
      at(end, near, nearHeight - 0.16),
      at(end, far, farHeight - 0.16),
      at(start, far, farHeight - 0.16),
    ],
    6,
    2,
  );
  for (const [across, y] of [
    [near, nearHeight],
    [far, farHeight],
  ] as const)
    site.part(
      'stBox',
      at((start + end) / 2, across, y - 0.08),
      [end - start, 0.3, 0.14],
      site.grid.turn,
      color,
    );
  site.later(() => {
    for (let along = start + 2.5; along < end; along += 5)
      site.rod(at(along, near, nearHeight - 0.3), at(along, far, farHeight - 0.3), 0.14, color);
  });
}

function drawRoof(site: StationSite, look: StationLook, roof: Roof): void {
  for (let start = roof.from; start < roof.to; start += SECTION_M)
    drawRoofSection(site, look, roof, [start, Math.min(start + SECTION_M, roof.to)]);
}

const ROOFS: [number, number, number, number, number, number, number][] = [
  [-124, -3, 22.8, 30.4, 5.4, 4.9, GREEN],
  [-3, 30, 20.5, 30.4, 5.2, 4.9, GREEN],
  [-126, -4, 54.6, 62.2, 5.9, 4.7, GREEN],
  [-150, -2, 69.2, 72.4, 4.7, 4.2, GREY],
  [-150, -2, 72.4, 75.8, 4.2, 4.7, GREY],
];

/** Flat roofs: platform 1 along the building, platforms 4/5 and 6/7, with their posts */
export function drawPlatformRoofs(site: StationSite, look: StationLook): void {
  for (const [from, to, near, far, nearHeight, farHeight, color] of ROOFS)
    drawRoof(site, look, { from, to, near, far, nearHeight, farHeight, color });
  for (let along = -146; along < 0; along += 8) site.post([along, 74.3], 4.3, GREY, 0.11);
  for (let along = 2; along < 30; along += 7) site.post([along, 29.8], 4.8, GREEN, 0.12);
}
