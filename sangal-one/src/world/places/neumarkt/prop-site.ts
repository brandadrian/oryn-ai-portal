import { ExtrudeGeometry, Shape } from 'three';
import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import type { Position } from '../../../shared/geometry';
import type { BodyCollector } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import { drawPicture, type PictureArea } from '../../building-kit/picture-area';
import type { SignSheet } from '../../building-kit/sign-sheet';
import { colorNumber } from '../../building-kit/wall-frame';

export type Prop = NeumarktContent['props'][number];

export interface PropSite {
  batch: CityBatch;
  sheet: SignSheet;
  groundAt: (x: number, z: number) => number;
}

/** Draws around the origin of the prop and returns the radius that blocks the way */
export type DrawProp = (body: BodyCollector, prop: Prop, site: PropSite) => number;

export const CONCRETE = colorNumber('#a29d94');
export const STEEL = colorNumber('#8f9698');
export const DARK_STEEL = colorNumber('#25282b');
export const YELLOW = colorNumber('#e9c01f');

export function createPlate(
  outline: readonly (readonly [number, number])[],
  thickness = 0.06,
): ExtrudeGeometry {
  const shape = new Shape();
  outline.forEach(([x, y], index) => {
    if (index) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  });
  return new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
}

/** Words on a flat board that stands on the ground, readable from both sides */
export function drawStandingText(
  site: PropSite,
  { x, z, turn }: { x: number; z: number; turn: number },
  area: PictureArea,
  [height, width, boardHeight, offset]: [number, number, number, number],
): void {
  const level = site.groundAt(x, z);
  for (const side of [-1, 1]) {
    const point = (right: number, y: number): Position => [
      x + side * (right * Math.cos(turn) + offset * Math.sin(turn)),
      level + y,
      z + side * (-right * Math.sin(turn) + offset * Math.cos(turn)),
    ];
    drawPicture(site.batch, { material: site.sheet.material, area }, [
      point(-width / 2, height - boardHeight / 2),
      point(width / 2, height - boardHeight / 2),
      point(width / 2, height + boardHeight / 2),
      point(-width / 2, height + boardHeight / 2),
    ]);
  }
}

/** Shorter form of BodyCollector.add for boxes with size and turn around the three axes */
export function addCube(
  body: BodyCollector,
  color: number,
  at: Position,
  [width, height, depth, turn = 0, pitch = 0, roll = 0]: readonly number[],
): void {
  body.add('cube', color, at, { size: [width ?? 1, height ?? 1, depth ?? 1], turn, pitch, roll });
}
