import type { Position } from '../../../shared/geometry';
import type { DrawStationPart } from './station-look';
import type { StationSite } from './station-site';
import type { Spot } from './track-grid';

const STEEL = 0x737b7c;
const WIRE = 0x2e3234;
const HANGER = 0x3c4143;
const RAIL = 0x8d8479;

/** Yokes over the tracks: along, first and last post across */
const YOKES: [along: number, near: number, far: number][] = [
  [-200, 30.2, 80.9],
  [-164, 30.2, 80.9],
  [-138, 30.2, 80.9],
  [14, 30.2, 66.5],
  [48, 30.2, 66],
  [84, 29.6, 63.5],
];
const WIRES_ACROSS = [32.9, 37.3, 48, 52.3, 63, 67, 77.9];

const onYoke = (site: StationSite, along: number, across: number, y: number): Position =>
  site.grid.position(along, across, y + 0.05);

/** Lattice girder between two posts, with hangers to the wires */
function drawYoke(site: StationSite, [along, near, far]: [number, number, number]): void {
  if (![near, far].every((across) => site.post([along, across], 9, STEEL, 0.2)))
    for (const across of [near, far]) site.box([along, across, 4.5], [0.34, 9, 0.34], STEEL);
  const pieces = Math.round((far - near) / 3);
  for (let i = 0; i < pieces; i++) {
    const start = near + ((far - near) * i) / pieces;
    const end = near + ((far - near) * (i + 1)) / pieces;
    site.rod(onYoke(site, along, start, 8.8), onYoke(site, along, end, 8.8), 0.1, STEEL);
    site.rod(onYoke(site, along, start, 8), onYoke(site, along, end, 8), 0.1, STEEL);
    site.rod(
      onYoke(site, along, start, i % 2 ? 8 : 8.8),
      onYoke(site, along, end, i % 2 ? 8.8 : 8),
      0.06,
      STEEL,
    );
  }
  for (const across of WIRES_ACROSS)
    if (across < far)
      site.rod(onYoke(site, along, across, 8), onYoke(site, along, across, 5.9), 0.06, HANGER);
}

interface RailPiece {
  from: Spot;
  to: Spot;
  length: number;
}

const onRail = (site: StationSite, { from, to }: RailPiece, share: number, y: number): Position => {
  const x = from[0] + (to[0] - from[0]) * share;
  const z = from[1] + (to[1] - from[1]) * share;
  return [x, site.groundAt(x, z) + y, z];
};

/** Both rails of steel, only beside the roads */
function drawRails(site: StationSite, piece: RailPiece): void {
  const { from, to, length } = piece;
  const count = Math.max(1, Math.round(length / 5));
  const outX = (-(to[1] - from[1]) / length) * 0.74;
  const outZ = ((to[0] - from[0]) / length) * 0.74;
  for (let j = 0; j < count; j++)
    for (const side of [-1, 1]) {
      const at = (share: number): Position => {
        const [x, y, z] = onRail(site, piece, share, 0.1);
        return [x + side * outX, y, z + side * outZ];
      };
      site.rod(at(j / count), at((j + 1) / count), 0.13, RAIL);
    }
}

/** Contact wire over one piece of track, a second wire over the main lines */
function drawContactWire(site: StationSite, piece: RailPiece): void {
  const { from, to, length } = piece;
  const count = Math.max(1, Math.round(length / 24));
  const [along, across] = site.grid.trackSpot((from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
  const isMain = across > 28 || along < -150;
  if (length < 1) return;
  for (let j = 0; j < count; j++) {
    site.rod(onRail(site, piece, j / count, 5.45), onRail(site, piece, (j + 1) / count, 5.45), 0.022, WIRE);
    if (isMain) {
      site.rod(onRail(site, piece, j / count, 6.5), onRail(site, piece, (j + 1) / count, 6.5), 0.025, WIRE);
      site.rod(
        onRail(site, piece, (j + 0.5) / count, 5.45),
        onRail(site, piece, (j + 0.5) / count, 6.5),
        0.02,
        WIRE,
      );
    }
  }
  if (isMain)
    site.later(() => {
      drawRails(site, piece);
    });
}

/** Yokes and contact wires over the tracks, rails close by */
export const drawOverhead: DrawStationPart = (site) => {
  for (const yoke of YOKES) drawYoke(site, yoke);
  const { cx, cz } = site.tile;
  for (const [, line] of site.tile.rails)
    for (let i = 2; i < line.length; i += 2) {
      const from: Spot = [cx + (line[i - 2] ?? 0) / 100, cz + (line[i - 1] ?? 0) / 100];
      const to: Spot = [cx + (line[i] ?? 0) / 100, cz + (line[i + 1] ?? 0) / 100];
      drawContactWire(site, { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) });
    }
};
