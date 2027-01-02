import { holdSign } from './sign-support';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

/** Blue name board at the platform, on both sides */
function hangNameBoard(
  site: StationSite,
  look: StationLook,
  [along, across, height]: [number, number, number],
): void {
  const [x, z] = site.grid.spot(along, across);
  if (!site.isMine(x, z)) return;
  const top = site.groundAt(x, z) + height;
  for (const side of [-1, 1]) {
    const at = (offset: number, y: number): [number, number, number] =>
      site.grid.position(along + side * offset, across + side * 0.07, top + y);
    site.quad(look.materials.stationName, [at(1.7, -0.32), at(-1.7, -0.32), at(-1.7, 0.32), at(1.7, 0.32)]);
  }
  site.box([along, across, height], [3.5, 0.68, 0.1], 0x1d3f7c);
  for (const side of [-1.5, 1.5]) holdSign(site, look, [along + side, across], { top: top + 0.3 });
}

/** Round clock at the platform, faces along the tracks */
function hangClock(
  site: StationSite,
  look: StationLook,
  [along, across, height]: [number, number, number],
): void {
  const [x, z] = site.grid.spot(along, across);
  if (!site.isMine(x, z)) return;
  const top = site.groundAt(x, z) + height;
  for (const side of [-1, 1]) {
    const at = (offset: number, y: number): [number, number, number] =>
      site.grid.position(along + side * 0.1, across + side * offset, top + y);
    site.quad(look.materials.clockWhite, [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)]);
  }
  site.box([along, across, height], [0.16, 0.9, 0.9], 0x2b2e31);
  holdSign(site, look, [along, across], { top: top + 0.4 });
}

/** Name boards and clocks under the platform roofs */
export function drawHangingSigns(site: StationSite, look: StationLook): void {
  for (const along of [-112, -66, -14, 18]) {
    hangNameBoard(site, look, [along, 27, 4.1]);
    hangNameBoard(site, look, [along - 8, 42.6, 4.4]);
    hangNameBoard(site, look, [along - 3, 57.6, 4]);
  }
  for (const along of [-95, -52, -12]) hangNameBoard(site, look, [along, 72.4, 3.5]);
  for (const along of [-80, -30, 10]) {
    hangClock(site, look, [along, 28, 3.9]);
    hangClock(site, look, [along, 42.6, 4.2]);
    hangClock(site, look, [along - 5, 58.4, 3.9]);
  }
}
