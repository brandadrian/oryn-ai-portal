import type { Position } from '../../../shared/geometry';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

const TRACKS_ON_PICTURE = 8;
const DARK_METAL = 0x4a5054;

/** Platforms with the numbers of their tracks, and where along them the signs hang */
const SIGN_ROWS: [across: number, first: number, second: number][] = [
  [30.6, 1, 1],
  [42.6, 2, 3],
  [57.6, 4, 5],
  [72.4, 6, 7],
];
const SIGNS_ALONG = [-116, -74, -34, -8];

interface SignPlace {
  along: number;
  across: number;
  top: number;
}

/** One number of a track, facing to side */
function drawTrackNumber(
  site: StationSite,
  look: StationLook,
  { along, across, top }: SignPlace,
  [track, middle, side]: [number, number, number],
): void {
  const at = (aside: number, y: number): Position =>
    site.grid.position(along + side * 0.09, across + side * aside, y);
  const left = (track - 1) / TRACKS_ON_PICTURE;
  const right = track / TRACKS_ON_PICTURE;
  const material = look.materials.trackNumbers;
  site.triangle(
    material,
    [at(middle - 0.45, top - 0.45), at(middle + 0.45, top - 0.45), at(middle + 0.45, top + 0.45)],
    [left, 0, right, 0, right, 1],
  );
  site.triangle(
    material,
    [at(middle - 0.45, top - 0.45), at(middle + 0.45, top + 0.45), at(middle - 0.45, top + 0.45)],
    [left, 0, right, 1, left, 1],
  );
}

function drawDepartures(site: StationSite, look: StationLook, [along, across]: [number, number]): void {
  const [x, z] = site.grid.spot(along - 6, across);
  const top = site.groundAt(x, z) + 3.5;
  for (const side of [-1, 1]) {
    const at = (aside: number, y: number): Position =>
      site.grid.position(along - 6 + side * 0.13, across + side * aside, top + y);
    site.quad(look.materials.departures, [at(-1.3, -0.35), at(1.3, -0.35), at(1.3, 0.35), at(-1.3, 0.35)]);
  }
  site.box([along - 6, across, 3.5], [0.22, 0.8, 2.75], 0x23282c);
  site.rod([x, top + 0.4, z], [x, top + 1.2, z], 0.08, DARK_METAL);
}

/** Numbers of the tracks above the platforms and the boards of the next trains */
export function drawTrackSigns(site: StationSite, look: StationLook): void {
  for (const [across, first, second] of SIGN_ROWS)
    for (const along of SIGNS_ALONG) {
      const [x, z] = site.grid.spot(along, across);
      if (!site.isMine(x, z)) continue;
      const place = { along, across, top: site.groundAt(x, z) + 3.7 };
      for (const side of [-1, 1]) {
        if (first === second) drawTrackNumber(site, look, place, [first, 0, side]);
        else {
          drawTrackNumber(site, look, place, [side > 0 ? first : second, -0.5, side]);
          drawTrackNumber(site, look, place, [side > 0 ? second : first, 0.5, side]);
        }
      }
      site.box([along, across, 3.7], [0.14, 0.94, first === second ? 0.94 : 1.94], 0x1d3f7c);
      site.rod([x, place.top + 0.4, z], [x, place.top + 1.1, z], 0.06, DARK_METAL);
      if (first > 1 || along === -34) drawDepartures(site, look, [along, across]);
    }
}
