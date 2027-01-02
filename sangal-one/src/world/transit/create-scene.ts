import type { RailContent } from '../../content/schemas/rail';
import type { RailNetwork } from '../../domain/transit/rail-network';
import { platformSide } from '../../domain/transit/rail-rules';
import { crossingFlags, planPieces, tunnelMouths, type TileAt } from '../../domain/transit/track-tiles';
import { planPlatforms } from './platform-mesh';
import type { RailScene, RailStop, RailWorld } from './rail-scene';

/** Height of the overhead wire above the rails in metres */
const WIRE_HEIGHT = 5.5;

/** The scene of the railway: the network with everything the drawing needs. Adds the walkable platform strips to the world. */
export function createRailScene(
  network: RailNetwork,
  content: RailContent,
  world: RailWorld,
  tileAt: TileAt,
): RailScene {
  const { tracks } = network;
  const [east] = tracks;
  if (!east) throw new Error('The line needs a track');
  const stops: RailStop[] = network.stops.map((stop, index) => ({
    ...stop,
    kind: content.stops[index]?.kind ?? 0,
    outer: content.stops[index]?.outer ?? 0,
  }));
  return {
    tracks,
    single: network.pair.single,
    twin: network.pair.twin,
    crossing: crossingFlags(tracks, content.crossings),
    stops,
    platforms: planPlatforms({
      tracks,
      stops,
      single: network.pair.single,
      world,
      sideOf: (name, direction) => platformSide(content.service, name, direction),
      tileOf: (track, index) => tileAt(track.x[index] ?? 0, track.z[index] ?? 0),
    }),
    mouths: tunnelMouths(east),
    pieces: planPieces(tracks, tileAt),
    crossings: content.crossings,
    world,
    wireHeight: WIRE_HEIGHT,
    isOnRails: network.isOnRails,
  };
}
