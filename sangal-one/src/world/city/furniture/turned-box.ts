import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { Size } from '../../building-kit/shape-builder';
import type { BufferGeometry } from 'three';

/** East, south and direction */
export type TurnedPlace = readonly [x: number, z: number, turn: number];
/** Draws a box at a place that is given to the right, upwards and to the front */
export type DrawPart = (at: Readonly<Position>, size: Size, color: number, body?: BufferGeometry) => void;

/** For things made of boxes that all turn together. */
export const createPartDrawer =
  (batch: CityBatch, [x, z, turn]: TurnedPlace): DrawPart =>
  ([right, up, front], size, color, body) => {
    const [sine, cosine] = [Math.sin(turn), Math.cos(turn)];
    batch.box(
      [x + right * cosine + front * sine, up, z - right * sine + front * cosine],
      size,
      color,
      turn,
      body,
    );
  };
