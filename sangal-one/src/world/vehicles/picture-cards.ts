import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Position } from '../../shared/geometry';

/** Piece of the picture of a vehicle: left, top, right, bottom in pixels */
export type PictureArea = readonly [left: number, top: number, right: number, bottom: number];
/** A small sign: the four corners, lower left first, and the part of the picture shown on it */
export type Card = readonly [Position, Position, Position, Position, PictureArea];

/** Width and height of the picture that every vehicle paints its lettering on */
export const PICTURE_SIZE = { width: 1024, height: 512 } as const;

/** Signs above the body made of two triangles each; the picture is cut to each sign. */
export function createCards(cards: readonly Card[]): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const [first, second, third, fourth, [left, top, right, bottom]] of cards) {
    const across = (pixel: number): number => pixel / PICTURE_SIZE.width;
    const up = (pixel: number): number => 1 - pixel / PICTURE_SIZE.height;
    const corners: [Position, number, number][] = [
      [first, across(left), up(bottom)],
      [second, across(right), up(bottom)],
      [third, across(right), up(top)],
      [first, across(left), up(bottom)],
      [third, across(right), up(top)],
      [fourth, across(left), up(top)],
    ];
    for (const [corner, cu, cv] of corners) {
      positions.push(...corner);
      uvs.push(cu, cv);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}
