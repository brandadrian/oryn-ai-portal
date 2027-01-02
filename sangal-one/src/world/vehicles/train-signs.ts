import type { BufferGeometry } from 'three';
import { createCards, type Card, type PictureArea } from './picture-cards';
import { setBack, widthAt, PARTS, type BodyBuilder } from './train-model';

/** Where the lettering of a train lies in its picture */
export const FRONT: PictureArea = [0, 0, 700, 128];
export const MARK: PictureArea = [768, 0, 1024, 128];
export const LOGO: PictureArea = [0, 130, 768, 254];
export const SIDE: PictureArea = [0, 258, 512, 382];
export const NAME: PictureArea = [512, 258, 1024, 382];
export const NUMBERS: readonly PictureArea[] = [
  [0, 390, 200, 510],
  [256, 390, 456, 510],
];

/** Open door: dark entrance, leaf pushed aside. `side` is the side of the train, 1 or -1. */
export function drawOpenDoor(part: number, side: number, body: BodyBuilder, grey: number): void {
  const info = PARTS[part];
  if (!info?.door) throw new Error('This part has no door');
  const z = info.door - info.len / 2;
  const panel = (
    color: number,
    heights: readonly [number, number],
    span: readonly [number, number],
    offset: number,
  ): void => {
    const [low, high] = heights;
    const [from, to] = span;
    body.side(
      color,
      [
        [from, low, widthAt(low) + offset],
        [from, high, widthAt(high) + offset],
        [to, high, widthAt(high) + offset],
        [to, low, widthAt(low) + offset],
      ],
      side,
    );
  };
  panel(0x2a2f33, [0.42, 2.6], [z - 0.78, z + 0.78], 0.02);
  panel(0xfff0cf, [2.42, 2.56], [z - 0.7, z + 0.7], 0.024);
  panel(0x6b6e70, [0.42, 0.52], [z - 0.78, z + 0.78], 0.03);
  for (const shift of [-1.14, 1.14]) {
    panel(grey, [0.44, 2.58], [z + shift - 0.38, z + shift + 0.38], 0.05);
    panel(0x2a363e, [0.64, 2.48], [z + shift - 0.28, z + shift + 0.28], 0.056);
  }
}

/** A sign on the side of a part: along, height, length, height of the sign and the picture part */
function sideCard(
  half: number,
  side: number,
  spec: { along: number; height: number; length: number; size: number; area: PictureArea },
): Card {
  const { along, height, length, size, area } = spec;
  const z = along - half;
  const from = z + (side * length) / 2;
  const to = z - (side * length) / 2;
  const low = height - size / 2;
  const high = height + size / 2;
  const offset = 0.016;
  return [
    [side * (widthAt(low) + offset), low, from],
    [side * (widthAt(low) + offset), low, to],
    [side * (widthAt(high) + offset), high, to],
    [side * (widthAt(high) + offset), high, from],
    area,
  ];
}

type Nose = readonly (readonly [height: number, back: number])[];

/** A sign on the front of the head part */
function frontCard(
  half: number,
  spec: { width: number; low: number; high: number; area: PictureArea; x?: number },
  nose: Nose | undefined,
): Card {
  const { width, low, high, area, x = 0 } = spec;
  const z = (height: number): number => -half + setBack(height, nose) - 0.03;
  return [
    [x + width / 2, low, z(low)],
    [x - width / 2, low, z(low)],
    [x - width / 2, high, z(high)],
    [x + width / 2, high, z(high)],
    area,
  ];
}

/** Lettering of a part: line and name on the sides, destination and number on the front `nose`. */
export function createTrainSigns(part: number, yellow: boolean, nose?: Nose): BufferGeometry {
  const info = PARTS[part];
  if (!info) throw new Error('No such part of the train');
  const half = info.len / 2;
  const cards: Card[] = [];
  for (const side of [-1, 1]) {
    if (part === 1) {
      cards.push(sideCard(half, side, { along: 2.8, height: 2.34, length: 1.15, size: 0.28, area: SIDE }));
      continue;
    }
    cards.push(
      sideCard(half, side, { along: part ? 7 : 5.1, height: 1, length: 2.5, size: 0.4, area: LOGO }),
    );
    if (!part)
      cards.push(sideCard(half, side, { along: 2.35, height: 0.98, length: 0.95, size: 0.23, area: NAME }));
  }
  if (!part) {
    cards.push(frontCard(half, { width: 1.35, low: 2.84, high: 3.1, area: FRONT }, nose));
    cards.push(frontCard(half, { width: 0.58, low: 0.62, high: 0.9, area: MARK }, nose));
    cards.push(
      frontCard(
        half,
        {
          width: 0.34,
          low: 0.74,
          high: 0.94,
          area: NUMBERS[Number(yellow)] ?? FRONT,
          x: 0.74,
        },
        nose,
      ),
    );
  }
  return createCards(cards);
}
