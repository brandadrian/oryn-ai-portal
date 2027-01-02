import { Group, Mesh, MeshBasicMaterial } from 'three';
import type { Position } from '../../shared/geometry';
import { trackBeside, type Track } from '../../domain/transit/track';
import { createCards } from '../vehicles/picture-cards';
import { paintTexture } from '../rendering/canvas-texture';
import type { Pen } from './pen';
import type { RailMaterials } from './rail-materials';
import type { PlatformPiece, RailStop, RailWorld } from './rail-scene';

/** Pieces of 4 points each, so that the platform follows the curve and can be walked on */
const PIECE = 4;
/** Points on both sides of the middle of the stop that a platform reaches */
const HALF_LENGTH = 28;
const TOP = 0.3;

/** Where the drawing puts its parts */
export interface PlatformTarget {
  pen: Pen;
  group: Group;
  /** A mast that the player cannot walk through */
  mast: (x: number, z: number) => void;
}

/** What is needed to lay out the platforms */
export interface PlatformPlan {
  tracks: readonly Track[];
  stops: readonly RailStop[];
  single: readonly [Uint8Array, Uint8Array];
  world: RailWorld;
  /** 1 right, -1 left in the direction of travel */
  sideOf: (stopName: string, direction: number) => number;
  /** Name of the tile that holds a point of a track */
  tileOf: (track: Track, index: number) => string;
}

/** Widths of the platform at a stop */
function platformWidths(stop: RailStop, direction: number): { inner: number; outer: number } {
  const isLow = stop.kind === 1;
  const isEndStop = stop.name === 'Notkersegg' && direction === 0;
  return { inner: 1.36, outer: isEndStop ? 3.7 : isLow ? 2.9 : 3.9 };
}

/** One piece of a platform that starts at a point of the track */
function createPiece(
  plan: PlatformPlan,
  stop: RailStop,
  direction: number,
  start: number,
): PlatformPiece | null {
  const track = plan.tracks[direction];
  if (!track) return null;
  const centre = stop.at[direction] ?? 0;
  const { inner, outer } = platformWidths(stop, direction);
  const from = Math.max(0, Math.min(track.count - 5, start));
  const isLow = stop.kind === 1;
  const isEndStop = stop.name === 'Notkersegg' && direction === 0;
  let end = 0;
  if (start === centre - HALF_LENGTH) end = -1;
  else if (start + PIECE >= centre + HALF_LENGTH) end = 1;
  return {
    stop,
    direction,
    side: plan.sideOf(stop.name, direction),
    from,
    until: from + PIECE,
    inner,
    outer,
    isLow,
    isMiddle: Math.abs(start - centre) < PIECE && start <= centre,
    hasRoof: !isLow && !isEndStop && start >= centre - 8 && start < centre + 8,
    end,
    tile: plan.tileOf(track, from + 2),
    hasSign: start === centre - 20 || start === centre + 16,
  };
}

/** The walkable strip of a platform piece */
function addPlatformStrip(plan: PlatformPlan, piece: PlatformPiece): void {
  const track = plan.tracks[piece.direction];
  if (!track) return;
  const { from, inner, outer } = piece;
  const middle = (piece.side * (inner + outer)) / 2;
  const one = trackBeside(track, from, middle);
  const two = trackBeside(track, from + PIECE, middle);
  plan.world.addStrip({
    from: [one[0], one[2]],
    to: [two[0], two[2]],
    heights: [(track.y[from] ?? 0) + TOP, (track.y[from + PIECE] ?? 0) + TOP],
    halfWidth: (outer - inner) / 2,
  });
}

/** The pieces of all platforms. Every piece also gets its walkable strip in the world. */
export function planPlatforms(plan: PlatformPlan): PlatformPiece[] {
  const pieces: PlatformPiece[] = [];
  for (const stop of plan.stops) {
    if (!stop.kind) continue;
    for (const direction of [0, 1]) {
      const centre = stop.at[direction] ?? 0;
      if (direction && plan.single[1][centre]) continue;
      for (let start = centre - HALF_LENGTH; start < centre + HALF_LENGTH; start += PIECE) {
        const piece = createPiece(plan, stop, direction, start);
        if (!piece) continue;
        pieces.push(piece);
        addPlatformStrip(plan, piece);
      }
    }
  }
  return pieces;
}

/** Draws the platforms: surface, edge, name signs and shelters. Keeps the name signs it painted. */
export class PlatformDrawer {
  readonly #tracks: readonly Track[];
  readonly #materials: RailMaterials;
  readonly #signs = new Map<string, MeshBasicMaterial>();

  constructor(tracks: readonly Track[], materials: RailMaterials) {
    this.#tracks = tracks;
    this.#materials = materials;
  }

  /** The name signs painted so far, for the checks */
  get signs(): ReadonlyMap<string, MeshBasicMaterial> {
    return this.#signs;
  }

  draw(piece: PlatformPiece, target: PlatformTarget): void {
    const track = this.#tracks[piece.direction];
    if (!track) return;
    const at = (index: number, offset: number, height = TOP): Position =>
      trackBeside(track, index, piece.side * offset, height);
    this.#drawSurface(piece, at, target.pen);
    if (piece.hasSign) this.#drawSign(piece, { track, at }, target);
    if (piece.hasRoof) this.#drawShelter(piece, at, target);
  }

  #drawSurface(piece: PlatformPiece, at: (i: number, o: number, h?: number) => Position, pen: Pen): void {
    const { from, until, inner, outer } = piece;
    const top = TOP + 0.008;
    pen.col(0x8f8c86).face(at(from, inner), at(from, outer), at(until, outer), at(until, inner));
    pen.col(0xd2cdc2).face(at(from, inner, -0.5), at(from, inner), at(until, inner), at(until, inner, -0.5));
    pen.face(
      at(from, inner, top),
      at(from, inner + 0.3, top),
      at(until, inner + 0.3, top),
      at(until, inner, top),
    );
    pen
      .col(0xf1efe8)
      .face(
        at(from, inner + 0.62, top),
        at(from, inner + 0.72, top),
        at(until, inner + 0.72, top),
        at(until, inner + 0.62, top),
      );
    pen.col(0xa9a49a).face(at(from, outer, -0.9), at(from, outer), at(until, outer), at(until, outer, -0.9));
    for (const [index, side] of [
      [from, -1],
      [until, 1],
    ] as const)
      if (piece.end === side)
        pen.face(at(index, inner, -0.6), at(index, outer, -0.6), at(index, outer), at(index, inner));
  }

  #signMaterial(name: string): MeshBasicMaterial {
    const known = this.#signs.get(name);
    if (known) return known;
    const material = new MeshBasicMaterial({
      map: paintTexture(512, 128, (context, fill) => {
        fill(0, 0, 512, 128, '#22283a');
        fill(0, 0, 512, 8, '#d8232a');
        context.fillStyle = '#fff';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.font = 'bold 64px Arial';
        context.fillText(name, 256, 70, 480);
      }),
    });
    this.#signs.set(name, material);
    return material;
  }

  /** Name sign on two posts, readable from both sides */
  #drawSign(
    piece: PlatformPiece,
    view: { track: Track; at: (i: number, o: number, h?: number) => Position },
    target: PlatformTarget,
  ): void {
    const { from, outer } = piece;
    const { track, at } = view;
    const material = this.#signMaterial(piece.stop.name);
    const offset = outer - 0.25;
    const first = at(from + 1, offset);
    const second = at(from + 3, offset);
    target.pen.col(0x565d60).beam(at(from + 1, offset), at(from + 1, offset, 3.1), 0.09);
    target.pen.beam(at(from + 3, offset), at(from + 3, offset, 3.1), 0.09);
    target.mast(first[0], first[2]);
    target.mast(second[0], second[2]);
    for (const side of [-1, 1]) {
      const line = (index: number): ((height: number) => Position) => {
        const place = at(index, offset + side * 0.06, 0);
        return (height) => [place[0], (track.y[index] ?? 0) + height, place[2]];
      };
      const start = side * piece.side < 0 ? from + 3 : from + 1;
      const stop = side * piece.side < 0 ? from + 1 : from + 3;
      const low = line(start);
      const high = line(stop);
      target.group.add(
        new Mesh(createCards([[low(2.5), high(2.5), high(3), low(3), [0, 0, 1024, 512]]]), material),
      );
    }
  }

  /** Shelter: glass back wall, flat roof, bench */
  #drawShelter(
    piece: PlatformPiece,
    at: (i: number, o: number, h?: number) => Position,
    target: PlatformTarget,
  ): void {
    const { from, until, inner, outer } = piece;
    const { pen } = target;
    const offset = outer - 0.2;
    pen.col(0x3d4447);
    for (const index of [from, until]) pen.beam(at(index, offset), at(index, offset, 2.75), 0.09);
    pen
      .col(0x4a5154)
      .face(
        at(from, inner + 0.7, 2.85),
        at(from, outer + 0.1, 2.72),
        at(until, outer + 0.1, 2.72),
        at(until, inner + 0.7, 2.85),
      );
    pen.face(
      at(from, inner + 0.7, 2.97),
      at(from, outer + 0.1, 2.84),
      at(until, outer + 0.1, 2.84),
      at(until, inner + 0.7, 2.97),
    );
    pen
      .col(0xd8232a)
      .face(
        at(from, inner + 0.7, 2.83),
        at(from, inner + 0.7, 2.98),
        at(until, inner + 0.7, 2.98),
        at(until, inner + 0.7, 2.83),
      );
    pen.col(0x9a7448).beam(at(from + 0.0, offset - 0.4, 0.76), at(until, offset - 0.4, 0.76), 0.42, 0.07);
    pen.col(0x565d60);
    for (const index of [from + 1, until - 1])
      pen.beam(at(index, offset - 0.4, 0.3), at(index, offset - 0.4, 0.74), 0.1);
    for (const index of [from, from + 2, until]) {
      const place = at(index, offset);
      target.mast(place[0], place[2]);
    }
    const wall = createCards([
      [
        at(from, offset, 0.6),
        at(until, offset, 0.6),
        at(until, offset, 2.5),
        at(from, offset, 2.5),
        [0, 0, 1024, 512],
      ],
    ]);
    target.group.add(new Mesh(wall, this.#materials.pane));
  }
}
