import type { BridgePiece } from '../../../domain/city/bridge';
import { ROAD_LOOKS, UNKNOWN_ROAD } from '../../../domain/city/road-kinds';
import type { BridgeContent } from '../../../content/schemas/bridges';
import type { Position } from '../../../shared/geometry';
import type { BridgeFaces } from './bridge-faces';
import { bodyColorOf } from './bridge-piers';

const RAIL = { bed: 0x857b6f, rail: 0xb9b4ac, side: 0x6b5f54, sleeper: 0x5e5348 };
const WOOD = { wall: 0x6e5238, roof: 0x5a4634 };
const WALK_COLOR = { motorway: 0x8b8880, other: 0xc9c4ba, curb: 0xa7a196 };
const LINE_COLOR = 0xe9e6dc;
const EDGE_M = 0.28;

/** Place on a cross-section: distance from the middle line and height above the way */
type Place = readonly [across: number, above: number];

/** Draws one straight piece. All places are given on its cross-section. */
class DeckPiece {
  readonly #faces: BridgeFaces;
  readonly #piece: BridgePiece;
  readonly #startHeight: number;
  readonly #endHeight: number;

  constructor(faces: BridgeFaces, piece: BridgePiece, isBeside: boolean) {
    // Two bridges side by side overlap, the main one lies on top
    const above = isBeside ? 0.02 : 0.05;
    this.#faces = faces;
    this.#piece = piece;
    this.#startHeight = piece.start[2] + above;
    this.#endHeight = piece.end[2] + above;
  }

  atStart([across, above]: Place): Position {
    const { start, startMitre } = this.#piece;
    return [start[0] + startMitre.x * across, this.#startHeight + above, start[1] + startMitre.z * across];
  }

  atEnd([across, above]: Place): Position {
    const { end, endMitre } = this.#piece;
    return [end[0] + endMitre.x * across, this.#endHeight + above, end[1] + endMitre.z * across];
  }

  heightAt(along: number): number {
    return this.#startHeight + ((this.#endHeight - this.#startHeight) * along) / this.#piece.length;
  }

  strip(color: string | number, from: Place, to: Place, layer: 'body' | 'top' = 'body'): void {
    const corners = [this.atStart(from), this.atStart(to), this.atEnd(to), this.atEnd(from)] as const;
    this.#faces.face(color, corners, layer);
  }

  /** Flat mark on the way, straight across it */
  mark(color: number, [from, to]: Place, halfWidth: number, heightAt: (along: number) => number): void {
    const at = (along: number, across: number) => this.#piece.frame.at(along, across, heightAt(along));
    this.#faces.face(
      color,
      [at(from, -halfWidth), at(to, -halfWidth), at(to, halfWidth), at(from, halfWidth)],
      'top',
    );
  }
}

function drawTracks(deck: DeckPiece, { length }: BridgePiece, halfWidth: number): void {
  deck.strip(RAIL.bed, [-halfWidth, 0], [halfWidth, 0], 'top');
  for (const rail of [-0.75, 0.75]) {
    deck.strip(RAIL.rail, [rail - 0.05, 0.16], [rail + 0.05, 0.16], 'top');
    deck.strip(RAIL.side, [rail - 0.05, 0.16], [rail - 0.05, 0], 'top');
    deck.strip(RAIL.side, [rail + 0.05, 0.16], [rail + 0.05, 0], 'top');
  }
  for (let along = 0.4; along < length; along += 1.3) {
    const height = deck.heightAt(along) + 0.03;
    deck.mark(RAIL.sleeper, [along - 0.13, along + 0.13], 1.2, () => height);
  }
}

function drawRoad(deck: DeckPiece, { length }: BridgePiece, bridge: BridgeContent): void {
  const { kind, halfWidth, hasCentreLine } = bridge;
  const [width, color] = ROAD_LOOKS[kind] ?? UNKNOWN_ROAD;
  const hasWalks = halfWidth > width / 2 + 0.45;
  const edge = hasWalks ? width / 2 : halfWidth;
  deck.strip(color, [-edge, 0], [edge, 0], 'top');
  for (const side of hasWalks ? [-1, 1] : []) {
    const walkColor = kind === 'motorway' ? WALK_COLOR.motorway : WALK_COLOR.other;
    deck.strip(walkColor, [side * (edge + 0.18), 0.01], [side * halfWidth, 0.01], 'top');
    deck.strip(WALK_COLOR.curb, [side * edge, 0.03], [side * (edge + 0.18), 0.03], 'top');
  }
  if (!hasCentreLine) return;
  for (let along = 2; along + 3 < length + 2 && along < length; along += 7)
    deck.mark(LINE_COLOR, [along, Math.min(length, along + 3)], 0.08, (at) => deck.heightAt(at) + 0.02);
}

function drawEdges(
  faces: BridgeFaces,
  deck: DeckPiece,
  bridge: BridgeContent,
  index: number,
  piece: BridgePiece,
) {
  const { kind, style, halfWidth, thickness, railings } = bridge;
  const color = bodyColorOf(style);
  deck.strip(color, [-halfWidth, -thickness], [halfWidth, -thickness]);
  for (const side of [-1, 1]) {
    const edge = side * halfWidth;
    const inner = edge - side * EDGE_M;
    const isOpen = ((railings[index] ?? 0) & (side < 0 ? 1 : 2)) !== 0;
    const top = isOpen ? 0.14 : 0;
    deck.strip(color, [edge, top], [edge, -thickness]);
    if (!isOpen) continue;
    deck.strip(color, [edge, top], [inner, top]);
    deck.strip(color, [inner, top], [inner, 0]);
    if (kind === 'motorway' || style === 'stone') {
      deck.strip(color, [inner, 0.1], [inner, 0.95]);
      deck.strip(color, [edge, 0.1], [edge, 0.95]);
      deck.strip(color, [inner, 0.95], [edge, 0.95]);
    } else {
      const place = [edge - side * 0.12, top] as const;
      // Every picture reaches to the end of the whole bridge, so the posts stand closer at its beginning
      faces.railing(deck.atStart(place), deck.atEnd(place), piece.before / 2, piece.total / 2);
    }
  }
}

/** Old wooden bridge with walls and a roof */
function drawRoof(
  faces: BridgeFaces,
  deck: DeckPiece,
  { frame, length }: BridgePiece,
  halfWidth: number,
): void {
  const wall = halfWidth - 0.1;
  for (const side of [-1, 1]) {
    deck.strip(WOOD.wall, [side * wall, 0], [side * wall, 1.5]);
    deck.strip(WOOD.wall, [side * wall, 2.5], [side * wall, 2.9]);
    deck.strip(WOOD.roof, [side * (wall + 0.7), 2.7], [0, 4.3]);
    for (let along = 0; along <= length; along += 2.5) {
      const height = deck.heightAt(along);
      const at = (y: number) => frame.at(along, side * wall, y);
      faces.beam(at(height), at(height + 2.9), [0.2, 0.2], WOOD.wall);
    }
  }
}

export function drawDeckPiece(
  faces: BridgeFaces,
  bridge: BridgeContent,
  piece: BridgePiece,
  index: number,
): void {
  const deck = new DeckPiece(faces, piece, Boolean(bridge.isBeside));
  if (bridge.kind === 'rail') drawTracks(deck, piece, bridge.halfWidth);
  else drawRoad(deck, piece, bridge);
  drawEdges(faces, deck, bridge, index, piece);
  if (bridge.hasRoof) drawRoof(faces, deck, piece, bridge.halfWidth);
}
