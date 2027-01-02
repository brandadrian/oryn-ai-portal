import type { RailContent } from '../../content/schemas/rail';
import { nearestIndex, fitToGround, joinTrack, unpackTrack, type Track } from './track';
import {
  cellKey,
  pairTracks,
  singleSections,
  trackCells,
  type SingleSection,
  type TrackPair,
} from './track-pairs';
import { createPlan, createSchedule, type Schedule, type StopAt } from './timetable';

/** What the network needs to know about the city around it */
export interface RailSurroundings {
  /** True inside the old town, where its own ground counts */
  isInTown: (x: number, z: number) => boolean;
  groundAt: (x: number, z: number) => number;
}

/** Both tracks of the line with everything that follows from their shape and the stops */
export interface RailNetwork {
  tracks: Track[];
  pair: TrackPair;
  sections: SingleSection[];
  cells: Map<number, number>[];
  stops: StopAt[];
  schedule: Schedule;
  /** True where a track runs, for lamps, parked cars and trees */
  isOnRails: (x: number, z: number) => boolean;
}

/** The content names the stops, the timetable needs their places in the list. */
const stopNumber = (stops: readonly StopAt[], name: string): number =>
  Math.max(
    0,
    stops.findIndex((stop) => stop.name === name),
  );

export function createRailNetwork(content: RailContent, around: RailSurroundings): RailNetwork {
  const tracks = content.lines.map((line) => unpackTrack(line.points, line.kinds));
  for (const join of content.service.joins) {
    const index = content.lines.findIndex((line) => line.id === join.line);
    const track = tracks[index];
    if (track) joinTrack(track, join);
  }
  for (const track of tracks) fitToGround(track, around.isInTown, around.groundAt);
  const [east, west] = tracks;
  if (!east || !west) throw new Error('The line needs two tracks');
  const stops: StopAt[] = content.stops.map((stop) => ({
    name: stop.name,
    at: tracks.map((track) => nearestIndex(track, stop)),
  }));
  const pair = pairTracks(east, west);
  const { train, speeds, passing } = content.service;
  const plans = tracks.map((track, direction) => createPlan(track, stops, direction, train, speeds));
  const [stopOne, stopTwo] = passing.stops.map((name) => stops[stopNumber(stops, name)]?.at[0] ?? 0);
  const meeting = {
    points: [nearestIndex(east, passing.point), stopOne ?? 0, stopTwo ?? 0] as [number, number, number],
    restStop: content.service.restStop,
  };
  const cells = tracks.map(trackCells);
  return {
    tracks,
    pair,
    sections: singleSections(east.count, pair),
    cells,
    stops,
    schedule: createSchedule(pair.twin, plans, train, meeting),
    isOnRails: (x, z) => cells.some((cell) => cell.has(cellKey(x, z))),
  };
}
