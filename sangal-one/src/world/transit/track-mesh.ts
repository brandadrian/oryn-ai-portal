import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three';
import type { Position } from '../../shared/geometry';
import { trackBeside, TRACK_KIND, type Track } from '../../domain/transit/track';
import { marketHasTrack, type TrackPiece } from '../../domain/transit/track-tiles';
import type { PlatformDrawer } from './platform-mesh';
import { Pen } from './pen';
import type { RailMaterials } from './rail-materials';
import type { RailScene, RailTile } from './rail-scene';
import { addMast, isHidden, type Batch } from './track-batch';
import { drawMasts, drawWire } from './wire-mesh';
import { drawCrossing, drawTunnelMouth } from './tunnel-mesh';

/** Height of the rail top over the bed and the ground for the three kinds of bed: crossing, bridge, gravel */
const BED_ROWS = {
  crossing: [
    [-2.3, -0.1],
    [-1.3, -0.025],
    [1.3, -0.025],
    [2.3, -0.1],
  ],
  bridge: [
    [-1.5, -0.13],
    [-1.35, -0.12],
    [1.35, -0.12],
    [1.5, -0.13],
  ],
  gravel: [
    [-2.15, -0.5],
    [-1.4, -0.14],
    [1.4, -0.14],
    [2.15, -0.5],
  ],
} as const;
/** Across the bed: the share of the bed picture in which the gravel lies */
const BED_PICTURE = [0.02, 0.17, 0.83, 0.98] as const;

/** Draws the track of a tile or of the edge of the old town: rails, bed, overhead wire, masts, platforms, tunnel mouths and crossings. */
export class TrackBuilder {
  readonly #scene: RailScene;
  readonly #materials: RailMaterials;
  readonly #platforms: PlatformDrawer;

  constructor(scene: RailScene, materials: RailMaterials, platforms: PlatformDrawer) {
    this.#scene = scene;
    this.#materials = materials;
    this.#platforms = platforms;
  }

  build(
    pieces: readonly TrackPiece[],
    heightAt: (x: number, z: number) => number,
    tile: RailTile | null,
  ): Group {
    const batch: Batch = {
      group: new Group(),
      iron: new Pen(),
      inlay: new Pen(),
      bedPositions: [],
      bedUvs: [],
      tile,
      heightAt,
    };
    batch.group.matrixAutoUpdate = false;
    for (const piece of pieces) {
      this.#drawRails(batch, piece);
      drawWire(this.#scene, batch, piece);
      drawMasts(this.#scene, batch, piece);
    }
    this.#addBed(batch);
    const key = tile ? tile.key : 'core';
    const mast = (x: number, z: number): void => {
      addMast(this.#scene, batch, x, z);
    };
    for (const platform of this.#scene.platforms)
      if (platform.tile === key)
        this.#platforms.draw(platform, { pen: batch.iron, group: batch.group, mast });
    if (tile) this.#addFixtures(batch, tile, mast);
    batch.iron.mesh(this.#materials.iron, batch.group);
    batch.inlay.mesh(this.#materials.inlay, batch.group);
    return batch.group;
  }

  /** Tunnel mouths and crossings that lie in the tile */
  #addFixtures(batch: Batch, tile: RailTile, mast: (x: number, z: number) => void): void {
    const { tracks, mouths, world, crossings } = this.#scene;
    const east = tracks[0];
    if (!east) return;
    for (const mouth of mouths)
      if (world.tileKey(east.x[mouth[0]] ?? 0, east.z[mouth[0]] ?? 0) === tile.key)
        drawTunnelMouth(this.#scene, mouth, batch.iron, batch.group, this.#materials.night);
    for (const [x, z] of crossings)
      if (world.tileKey(x, z) === tile.key) drawCrossing(this.#scene, { x, z }, batch.iron, mast);
  }

  /** No rails where the second track falls together with the first, in tunnels and where the old town has them */
  #isNotDrawn(batch: Batch, spot: { track: Track; direction: number; index: number }): boolean {
    const { track, direction, index } = spot;
    return (
      isHidden(this.#scene, direction, index) ||
      track.kind[index] === TRACK_KIND.tunnel ||
      (!batch.tile && marketHasTrack(track, index, direction))
    );
  }

  #drawRails(batch: Batch, piece: TrackPiece): void {
    const track = this.#scene.tracks[piece.direction];
    const crossing = this.#scene.crossing[piece.direction];
    if (!track || !crossing) return;
    for (let i = piece.from; i < piece.until;) {
      const kind = track.kind[i];
      if (this.#isNotDrawn(batch, { track, direction: piece.direction, index: i })) {
        i++;
        continue;
      }
      let end = Math.min(piece.until, i + 2);
      while (end > i + 1 && (track.kind[end] !== kind || crossing[end] !== crossing[i])) end--;
      if (kind === TRACK_KIND.street) this.#drawGrooves(batch, track, i, end);
      else this.#drawBed(batch, { track, crossing: crossing[i] === 1, kind: kind ?? 0 }, i, end);
      i = end;
    }
  }

  /** Rails in a groove in the street */
  #drawGrooves(batch: Batch, track: Track, from: number, to: number): void {
    for (const side of [-0.5, 0.5])
      for (const [width, color] of [
        [0.13, 0x3d3c39],
        [0.065, 0xc3c6c7],
      ] as const) {
        const at = (index: number, offset: number): Position => {
          const point = trackBeside(track, index, offset);
          point[1] =
            Math.max(batch.heightAt(point[0], point[2]), (track.y[index] ?? 0) - 0.03) +
            (width < 0.1 ? 0.022 : 0.014);
          return point;
        };
        batch.inlay
          .col(color)
          .face(
            at(from, side - width / 2),
            at(from, side + width / 2),
            at(to, side + width / 2),
            at(to, side - width / 2),
          );
      }
  }

  /** Bed of gravel on sleepers with the two rails; at crossings asphalt up to the top of the rails */
  #drawBed(
    batch: Batch,
    part: { track: Track; crossing: boolean; kind: number },
    from: number,
    to: number,
  ): void {
    const { track, crossing, kind } = part;
    let row: readonly (readonly [number, number])[] = BED_ROWS.gravel;
    if (crossing) row = BED_ROWS.crossing;
    else if (kind === TRACK_KIND.bridge) row = BED_ROWS.bridge;
    const corner = (index: number, step: number): Position =>
      trackBeside(track, index, ...(row[step] ?? [0, 0]));
    for (let step = 1; step < 4; step++) {
      const corners: [Position, Position, Position, Position] = [
        corner(from, step - 1),
        corner(from, step),
        corner(to, step),
        corner(to, step - 1),
      ];
      if (crossing) batch.iron.col(0x66645f).face(...corners);
      else this.#addBedFace(batch, corners, step, from, to);
    }
    for (const side of [-0.53, 0.53]) {
      const start = trackBeside(track, from, side, -0.07);
      const end = trackBeside(track, to, side, -0.07);
      batch.iron.col(0x7a6a5b).beam(start, end, 0.1, 0.13);
      start[1] += 0.067;
      end[1] += 0.067;
      batch.iron.col(0xbfc2c2).beam(start, end, 0.06, 0.02);
    }
  }

  #addBedFace(
    batch: Batch,
    corners: [Position, Position, Position, Position],
    step: number,
    from: number,
    to: number,
  ): void {
    const [first, second, third, fourth] = corners;
    const start = (from / 1.28) % 16;
    const end = start + (to - from) / 1.28;
    const left = BED_PICTURE[step - 1] ?? 0;
    const right = BED_PICTURE[step] ?? 0;
    batch.bedPositions.push(...first, ...second, ...third, ...first, ...third, ...fourth);
    batch.bedUvs.push(left, start, right, start, right, end, left, start, right, end, left, end);
  }

  #addBed(batch: Batch): void {
    if (!batch.bedPositions.length) return;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(batch.bedPositions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(batch.bedUvs, 2));
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, this.#materials.bed);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    batch.group.add(mesh);
  }
}
