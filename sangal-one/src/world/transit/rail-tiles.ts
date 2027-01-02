import type { Group } from 'three';
import { trackBeside } from '../../domain/transit/track';
import { type TrackPiece } from '../../domain/transit/track-tiles';
import { clearTileTrack, followTerrain, shapeGround, type TileGrid } from '../../domain/transit/tile-shaping';
import type { RailScene, RailTile } from './rail-scene';
import type { TrackBuilder } from './track-mesh';

/** What the tiles of the railway know besides the scene */
export interface TileRules {
  /** The tiles that shape their ground along the own roadbed, with the points of the track near them */
  around: ReadonlyMap<string, ReadonlySet<number>>;
  /** Name of the tile of a point of a track */
  tileOfPoint: (direction: number, index: number) => string;
  isOutsideHill: (x: number, z: number) => boolean;
}

/** The lines of the painted track: width, colour, offsets from the middle and the kind of ground they lie on */
const PAINTED_LINES = [
  [3.2, '#64625e', [0], 0],
  [3.9, '#857c71', [0], 1],
  [0.2, '#454440', [-0.5, 0.5], 0],
  [0.11, '#b9bcbc', [-0.5, 0.5], 0],
] as const;

/** Shapes, builds and paints the track of one tile at a time. */
export class RailTiles {
  readonly #scene: RailScene;
  readonly #rules: TileRules;
  readonly #builder: TrackBuilder;

  constructor(scene: RailScene, rules: TileRules, builder: TrackBuilder) {
    this.#scene = scene;
    this.#rules = rules;
    this.#builder = builder;
  }

  /** Before the tile is built: ground along the roadbed, no trees on the rails, track height in the street. */
  prepare(tile: RailTile, grid: TileGrid, heightAt: (x: number, z: number) => number): void {
    const { tracks, crossing, pieces } = this.#scene;
    const roadbed = this.#rules.around.get(tile.key);
    if (roadbed) shapeGround(grid, roadbed, tracks, { crossing, isOutsideHill: this.#rules.isOutsideHill });
    const list = pieces.get(tile.key);
    if (!list) return;
    clearTileTrack(tile, this.#scene.isOnRails);
    for (const piece of list) {
      const track = tracks[piece.direction];
      if (track)
        followTerrain(
          track,
          piece,
          (index) => this.#rules.tileOfPoint(piece.direction, index) === tile.key,
          heightAt,
        );
    }
  }

  /** The track of the tile, or null if none runs through it */
  build(tile: RailTile, heightAt: (x: number, z: number) => number): Group | null {
    const list = this.#scene.pieces.get(tile.key);
    return list ? this.#builder.build(list, heightAt, tile) : null;
  }

  /** The pieces at the edge of the old town, not in a tile */
  buildCore(groundAt: (x: number, z: number) => number): Group | null {
    const list = this.#scene.pieces.get('core');
    return list ? this.#builder.build(list, groundAt, null) : null;
  }

  /** The track painted into the ground of the tile, visible from far away. */
  paint(tile: RailTile, context: CanvasRenderingContext2D): void {
    const list = this.#scene.pieces.get(tile.key);
    if (!list) return;
    for (const [width, color, offsets, kind] of PAINTED_LINES)
      for (const piece of list) this.#paintLine(tile, context, piece, { width, color, offsets, kind });
  }

  #paintLine(
    tile: RailTile,
    context: CanvasRenderingContext2D,
    piece: TrackPiece,
    line: { width: number; color: string; offsets: readonly number[]; kind: number },
  ): void {
    const track = this.#scene.tracks[piece.direction];
    if (!track) return;
    context.lineWidth = line.width;
    context.strokeStyle = line.color;
    context.lineCap = 'butt';
    const last = Math.min(track.count - 1, piece.until + 2);
    for (const offset of line.offsets) {
      let isOn = false;
      for (let i = Math.max(0, piece.from - 2); i <= last; i += 1) {
        const draws = track.kind[i] === line.kind && !(piece.direction && this.#scene.single[1][i]);
        if (draws) {
          if (!isOn) {
            context.beginPath();
            isOn = true;
          }
          const point = trackBeside(track, i, offset);
          context.lineTo(point[0] - tile.cx, point[2] - tile.cz);
        }
        if (isOn && (!draws || i >= last)) {
          context.stroke();
          isOn = false;
        }
      }
    }
  }
}
