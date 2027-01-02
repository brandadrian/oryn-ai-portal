import type { Material } from 'three';
import { createRandomFor, type Random } from '../../../shared/random';
import { Mason, type Opening } from '../../building-kit/masonry/mason';
import { FlatSurface, type Span } from '../../building-kit/masonry/wall-surface';
import type { LoungeSite } from './site';
import type { LoungeWall } from './wall-edge';

/** Front of a house with real openings, drawn in place of the measured wall */
export interface HandFront {
  mason: Mason;
  /** The same front for frames and other parts that are only seen from nearby */
  near: Mason;
  length: number;
  /** From the foot to the edge of the roof */
  height: number;
  random: Random;
}

interface FrontLook {
  material: Material;
  seed: number;
  /** Metres that the picture of the wall shows */
  pictureWidth?: number;
  /** Height from which the floors count, otherwise the foot of the wall */
  foot?: number;
}

export function createFront(
  { batch, near }: LoungeSite,
  [x = 0, z = 0, toX = 0, toZ = 0, base = 0, eave = 0]: LoungeWall,
  { material, seed, pictureWidth, foot = base }: FrontLook,
): HandFront {
  const surface = new FlatSurface({ x, z }, { x: toX, z: toZ }, foot);
  const mason = new Mason(batch, surface, material, pictureWidth);
  return {
    mason,
    near: mason.with(material, near),
    length: surface.ends[1],
    height: eave - foot,
    random: createRandomFor(seed),
  };
}

export interface WindowLook {
  /** Distance of the glass before the wall, below 0 inside */
  out: number;
  frame: number;
  frameWidth: number;
  glass: number;
  /** Without the bars at the top and at the bottom, where a slab covers them */
  isOpenEnded?: boolean;
}

/** Glass that fills an opening, with its frame */
export function drawGlazing(
  { mason, near }: HandFront,
  [along, up]: readonly [Span, Span],
  { out, frame, frameWidth, glass, isOpenEnded }: WindowLook,
): void {
  const [middle, height] = [(along[0] + along[1]) / 2, (up[0] + up[1]) / 2];
  const [width, tall] = [along[1] - along[0], up[1] - up[0]];
  mason.part('pane', [middle, height, out], [width, tall, 1], glass);
  const front = out + 0.06;
  for (const edge of [along[0] + frameWidth / 2, along[1] - frameWidth / 2])
    near.part('trim', [edge, height, front], [frameWidth, tall, 0.06], frame);
  if (isOpenEnded) return;
  for (const edge of [up[0] + frameWidth / 2, up[1] - frameWidth / 2])
    near.part('trim', [middle, edge, front], [width, frameWidth, 0.06], frame);
}

export const openingOf = (along: Span, up: Span, depth: number): Opening => ({ along, up, depth });
