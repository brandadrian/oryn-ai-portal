import { CylinderGeometry, IcosahedronGeometry, MeshStandardMaterial, type Group } from 'three';
import type { Random } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { TileView } from '../../city/district/tile-view';
import { HandPlace } from '../south/hand-place';

/** What every thing of a park needs for drawing on its tile */
export interface ParkSite {
  tools: PlaceTools;
  batch: CityBatch;
  tile: TileView;
  /** For shapes of their own, such as the water */
  group: Group;
  /** Own numbers of the park, so that the rest of the city keeps its look */
  random: Random;
}

/** Names of the round bodies in the kit */
export const POST = 'parkPost';
/** The same with more corners, for wide discs */
export const DISC = 'parkDisc';
export const LEAF = 'parkLeaf';

const plain = new MeshStandardMaterial({ roughness: 0.85 });

/** The kit only has boxes, so the parks bring a round post and a leaf */
export function addParkParts({ kit }: PlaceTools): void {
  kit.parts[POST] ??= [new CylinderGeometry(0.5, 0.5, 1, 14), plain];
  kit.parts[DISC] ??= [new CylinderGeometry(0.5, 0.5, 1, 32), plain];
  kit.parts[LEAF] ??= [new IcosahedronGeometry(0.5, 0), plain];
}

/** Place in its own direction together with the height of its ground */
export function placeOn(
  { batch, tools }: ParkSite,
  [x, z]: readonly [number, number],
  turn: number,
): { place: HandPlace; ground: number } {
  return { place: new HandPlace(batch, x, z, turn), ground: tools.groundAt(x, z) };
}

export const colorOf = (hex: string): number => Number.parseInt(hex.slice(1), 16);
