import type { Position } from '../../shared/geometry';
import { trackBeside, TRACK_KIND, type Track } from '../../domain/transit/track';
import { marketHasWire, type TrackPiece } from '../../domain/transit/track-tiles';
import type { RailScene, RailTile } from './rail-scene';
import { addMast, isHidden, isSolid, type Batch } from './track-batch';

const WIRE_COLOR = 0x2b2f31;
const CARRIER_HEIGHT = 6.45;
const SPAN = 6;
const MAST_GAP = 32;

const pointAbove = (track: Track, index: number, height: number): Position => [
  track.x[index] ?? 0,
  (track.y[index] ?? 0) + height,
  track.z[index] ?? 0,
];

/** Contact wire; outside the street a carrier wire above it */
export function drawWire(scene: RailScene, batch: Batch, piece: TrackPiece): void {
  const track = scene.tracks[piece.direction];
  if (!track) return;
  const { wireHeight } = scene;
  for (let i = piece.from; i < piece.until;) {
    const end = Math.min(piece.until, i + SPAN);
    const hidden =
      track.kind[i] === TRACK_KIND.tunnel ||
      track.kind[end] === TRACK_KIND.tunnel ||
      isHidden(scene, piece.direction, i) ||
      (!batch.tile && marketHasWire(track, i));
    if (!hidden) {
      batch.iron
        .col(WIRE_COLOR)
        .beam(pointAbove(track, i, wireHeight), pointAbove(track, end, wireHeight), 0.024);
      if (track.kind[i]) {
        batch.iron.beam(pointAbove(track, i, CARRIER_HEIGHT), pointAbove(track, end, CARRIER_HEIGHT), 0.022);
        batch.iron.beam(pointAbove(track, i, wireHeight), pointAbove(track, i, CARRIER_HEIGHT), 0.016);
      }
    }
    i = end;
  }
}

function hasNoMast(scene: RailScene, batch: Batch, direction: number, index: number): boolean {
  const track = scene.tracks[direction];
  if (!track) return true;
  const tunnel = (point: number): boolean => track.kind[point] === TRACK_KIND.tunnel;
  return (
    tunnel(index) ||
    tunnel(Math.max(0, index - 12)) ||
    tunnel(Math.min(track.count - 1, index + 12)) ||
    isHidden(scene, direction, index) ||
    scene.crossing[direction]?.[index] === 1 ||
    (!batch.tile && marketHasWire(track, index))
  );
}

/** Masts every 32 points: beside the track outside the street, with cross wires in the street */
export function drawMasts(scene: RailScene, batch: Batch, piece: TrackPiece): void {
  const track = scene.tracks[piece.direction];
  if (!track) return;
  for (let i = Math.ceil(piece.from / MAST_GAP) * MAST_GAP; i < piece.until; i += MAST_GAP) {
    if (hasNoMast(scene, batch, piece.direction, i)) continue;
    if (track.kind[i]) drawSideMast(scene, batch, { direction: piece.direction, track, index: i });
    else if (piece.direction === 0) drawCrossWire(scene, batch, track, i);
  }
}

interface MastSpot {
  direction: number;
  track: Track;
  index: number;
}

/** A mast at the side of the track; on the other side if a house or a high platform is in the way */
function drawSideMast(scene: RailScene, batch: Batch, spot: MastSpot): void {
  const { direction, track, index } = spot;
  const offset = track.kind[index] === TRACK_KIND.bridge ? 2.3 : 2.55;
  let side = 1;
  let place = trackBeside(track, index, offset);
  const onHighPlatform =
    scene.stops.some((stop) => stop.kind === 2 && Math.abs(index - (stop.at[direction] ?? 0)) < 34) &&
    scene.platforms.some(
      (item) => item.direction === direction && item.side === 1 && index >= item.from && index <= item.until,
    );
  if (isSolid(scene, batch, place[0], place[2]) || onHighPlatform) {
    side = -1;
    place = trackBeside(track, index, -offset);
  }
  if (scene.isOnRails(place[0], place[2]) && !(scene.single[0][index] && direction === 0))
    place = trackBeside(track, index, side * offset);
  const y = track.y[index] ?? 0;
  batch.iron.col(0x7f888a).beam([place[0], y - 0.6, place[2]], [place[0], y + 7.2, place[2]], 0.17);
  batch.iron.beam(
    [place[0], y + 6.75, place[2]],
    trackBeside(track, index, -side * 0.1, CARRIER_HEIGHT),
    0.06,
  );
  batch.iron.beam([place[0], y + 5.7, place[2]], trackBeside(track, index, side * 0.5, 5.62), 0.05);
  batch.iron.beam([place[0], y + 5.75, place[2]], trackBeside(track, index, side * 0.9, 6.6), 0.035);
  addMast(scene, batch, place[0], place[2]);
}

/** The end of a cross wire: a wall (not a mast) or a place for a slim mast */
type WireEnd = [place: Position, isMast: boolean];

/** At the pavement: next to all roads of the tile, but not in a house */
function isKerbside(scene: RailScene, tile: RailTile, x: number, z: number): boolean {
  const localX = (x - tile.cx) * 100;
  const localZ = (z - tile.cz) * 100;
  for (const road of tile.roads) {
    const width = scene.world.roadWidth(road[1]) * 50 + 35;
    const path = road[4];
    for (let i = 2; i < path.length; i += 2) {
      const segment = [path[i - 2] ?? 0, path[i - 1] ?? 0, path[i] ?? 0, path[i + 1] ?? 0] as const;
      if (scene.world.lineGap(segment, localX, localZ) < width) return false;
    }
  }
  return true;
}

function findWireEnd(
  scene: RailScene,
  batch: Batch,
  spot: { track: Track; index: number; side: number },
): WireEnd | null {
  let pole: Position | null = null;
  for (let offset = spot.side > 0 ? 2.4 : 5; offset < 17; offset += 0.5) {
    const place = trackBeside(spot.track, spot.index, offset * spot.side);
    if (
      isSolid(scene, batch, place[0], place[2]) ||
      (!batch.tile && scene.world.isInFootprint(place[0], place[2]))
    )
      return [place, false];
    const free = !scene.isOnRails(place[0], place[2]);
    if (!pole && offset > 3 && free && batch.tile && isKerbside(scene, batch.tile, place[0], place[2]))
      pole = place;
  }
  return pole ? [pole, true] : null;
}

/** Cross wire: to the next house wall, otherwise to a slim mast at the edge of the street */
function drawCrossWire(scene: RailScene, batch: Batch, track: Track, index: number): void {
  const first = findWireEnd(scene, batch, { track, index, side: 1 });
  const second = findWireEnd(scene, batch, { track, index, side: -1 });
  if (!first || !second) return;
  const y = (track.y[index] ?? 0) + 7.3;
  const tip = ([place, isMast]: WireEnd): Position => {
    if (isMast) {
      batch.iron
        .col(0x6d7678)
        .beam([place[0], batch.heightAt(place[0], place[2]), place[2]], [place[0], y + 0.5, place[2]], 0.15);
      addMast(scene, batch, place[0], place[2]);
    }
    return [place[0], y + 0.3, place[2]];
  };
  const tips = [tip(first), tip(second)] as const;
  const centre = pointAbove(track, index, y - (track.y[index] ?? 0));
  batch.iron.col(WIRE_COLOR).beam(tips[0], centre, 0.02);
  batch.iron.beam(centre, tips[1], 0.02);
  batch.iron.beam(centre, pointAbove(track, index, scene.wireHeight), 0.016);
}
