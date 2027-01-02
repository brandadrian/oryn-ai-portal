import type { Position } from '../../../shared/geometry';
import { drawLatticeMast } from './lattice-mast';
import { drawSignals } from './signals';
import type { DrawStationPart } from './station-look';
import type { StationSite } from './station-site';
import { drawRails, drawTrackBed, type RailPiece } from './track-bed';
import type { Spot } from './track-grid';

const STEEL = 0x737b7c;
const WIRE = 0x2e3234;
const HANGER = 0x3c4143;
const INSULATOR = 0x5b3a2a;
/** Tracks that run into each other lie on top of each other */
const LAYERS = 5;
const LAYER_M = 0.007;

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
  for (const across of [near, far]) drawLatticeMast(site, [along, across], 9, STEEL);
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
  for (const across of WIRES_ACROSS) {
    if (across > far) continue;
    site.rod(onYoke(site, along, across, 8), onYoke(site, along, across, 5.9), 0.06, HANGER);
    site.later(() => {
      for (const y of [7.5, 7.38, 7.26, 6.3, 6.18])
        site.rod(onYoke(site, along, across, y), onYoke(site, along, across, y - 0.06), 0.17, INSULATOR);
    });
  }
}

const onRail = (site: StationSite, { from, to }: RailPiece, share: number, y: number): Position => {
  const x = from[0] + (to[0] - from[0]) * share;
  const z = from[1] + (to[1] - from[1]) * share;
  return [x, site.groundAt(x, z) + y, z];
};

/** The tracks of the station, not those in the streets */
function isMainLine(site: StationSite, { from, to }: RailPiece): boolean {
  const [along, across] = site.grid.trackSpot((from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
  return across > 28 || along < -150;
}

/** Contact wire over one piece of track, a second wire over the main lines */
function drawContactWire(site: StationSite, piece: RailPiece): void {
  const { length } = piece;
  const count = Math.max(1, Math.round(length / 24));
  const isMain = isMainLine(site, piece);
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
}

/** The straight pieces of a line of this tile */
function piecesOf({ cx, cz }: StationSite['tile'], line: ArrayLike<number>): RailPiece[] {
  const pieces: RailPiece[] = [];
  let start = 0;
  for (let i = 2; i < line.length; i += 2) {
    const from: Spot = [cx + (line[i - 2] ?? 0) / 100, cz + (line[i - 1] ?? 0) / 100];
    const to: Spot = [cx + (line[i] ?? 0) / 100, cz + (line[i + 1] ?? 0) / 100];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    pieces.push({ from, to, length, start });
    start += length;
  }
  return pieces;
}

/** Yokes and contact wires over the tracks, ballast and sleepers, rails close by, signals */
export const drawOverhead: DrawStationPart = (site, look) => {
  for (const yoke of YOKES) drawYoke(site, yoke);
  site.tile.rails.forEach(([, line], number) => {
    for (const piece of piecesOf(site.tile, line)) {
      drawContactWire(site, piece);
      if (!piece.length || !isMainLine(site, piece)) continue;
      drawTrackBed(site, look, piece, (number % LAYERS) * LAYER_M);
      site.later(() => {
        drawRails(site, piece);
      });
    }
  });
  drawSignals(site, look);
};
