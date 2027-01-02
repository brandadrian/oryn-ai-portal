import type { BufferGeometry } from 'three';
import type { Position } from '../../shared/geometry';
import { createCards, type Card, type PictureArea } from './picture-cards';

/** The parts of a bus that carry signs */
export interface BusCardType {
  kind: string;
  /** Half the length of the part */
  hl: number;
  tails?: readonly unknown[];
}

const DEST: PictureArea = [0, 0, 768, 126];
const NUMBER: PictureArea = [768, 0, 1024, 126];
const BRAND: PictureArea = [0, 130, 512, 254];
const PALE: PictureArea = [512, 130, 1024, 254];
const NAME: PictureArea = [0, 262, 280, 382];
const FLEET: PictureArea = [290, 272, 480, 372];
const PLATE_FRONT: PictureArea = [294, 449, 506, 511];
const PLATE_BACK: PictureArea = [0, 449, 290, 511];
const RIGHT_PLATE: PictureArea = [512, 140, 1024, 244];
/** Half the width of the body at the signs */
const HALF = 1.25;
const SIDE_GAP = 0.028;

/** Places of a sign on one side of the bus: middle along the bus, height, length and height of the sign */
type SideSign = [
  along: number,
  height: number,
  length: number,
  size: number,
  area: PictureArea,
  gap?: number,
];

function sideCard(side: number, sign: SideSign): Card {
  const [along, height, length, size, area, gap = SIDE_GAP] = sign;
  const front = along + (side * length) / 2;
  const back = along - (side * length) / 2;
  const low = height - size / 2;
  const high = height + size / 2;
  const out = side * (HALF + gap);
  const outTop = side * (HALF + gap - 0.01);
  return [[out, low, front], [out, low, back], [outTop, high, back], [outTop, high, front], area];
}

/** Signs on the front of the first part: destination, the pale sign, the small plate */
function frontCards(hl: number, isHess: boolean): Card[] {
  const low = isHess ? 2.42 : 2.56;
  const high = isHess ? 2.76 : 2.88;
  const depth = (height: number): number =>
    -hl - 0.03 + (isHess ? 0.04 + (height - 1.36) * 0.13 * 0.86 : 0.05 + (height - 1.3) * 0.068);
  const corner = (x: number, y: number, z: number): Position => [x, y, z];
  const plateY = 0.5;
  return [
    [
      corner(1, low, depth(low)),
      corner(-1, low, depth(low)),
      corner(-1, high, depth(high)),
      corner(1, high, depth(high)),
      DEST,
    ],
    [
      corner(0.38, 1.13, -hl - 0.03),
      corner(-0.38, 1.13, -hl - 0.03),
      corner(-0.38, 1.3, -hl - 0.01),
      corner(0.38, 1.3, -hl - 0.01),
      PALE,
    ],
    [
      corner(0.2, plateY - 0.055, -hl - 0.05),
      corner(-0.2, plateY - 0.055, -hl - 0.05),
      corner(-0.2, plateY + 0.055, -hl - 0.05),
      corner(0.2, plateY + 0.055, -hl - 0.05),
      PLATE_FRONT,
    ],
  ];
}

/** Signs at the side of the first part */
function firstPartSides(type: BusCardType, isHess: boolean): Card[] {
  const { hl, kind } = type;
  const out: Card[] = [];
  for (const side of [-1, 1]) {
    const right = side > 0;
    out.push(sideCard(side, [-hl + 3.75, isHess ? 2.24 : 2.42, 1.5, 0.25, DEST, 0.005]));
    if (kind === 'post') out.push(sideCard(side, [-hl + (right ? 7.1 : 5.6), 1.5, 1.9, 0.46, BRAND]));
    else {
      out.push(sideCard(side, [-hl + (right || isHess ? 7.1 : 5.4), 0.76, 1.55, 0.375, BRAND]));
      out.push(sideCard(side, [-hl + (right ? 3.85 : 1.55), isHess ? 1.17 : 1.14, 0.62, 0.265, NAME]));
    }
    out.push(sideCard(side, [-hl + (right ? 3.7 : 1.5), 0.76, 0.34, 0.18, FLEET]));
  }
  return out;
}

/** Signs on the back of the last part: the number, the right-hand plate and the plate */
function backCards(hl: number): Card[] {
  const z = hl + 0.068;
  return [
    [[-0.9, 2.34, z], [-0.36, 2.34, z], [-0.36, 2.62, z], [-0.9, 2.62, z], NUMBER],
    [[-0.1, 1.33, z], [0.9, 1.33, z], [0.9, 1.49, z], [-0.1, 1.49, z], RIGHT_PLATE],
    [
      [-0.25, 0.62, z + 0.02],
      [0.25, 0.62, z + 0.02],
      [0.25, 0.73, z + 0.02],
      [-0.25, 0.73, z + 0.02],
      PLATE_BACK,
    ],
  ];
}

/**
 * The small signs above the body of a bus part (part 0 is the first): destination, plates and names.
 * `isHess` is for the bus of the other builder, whose body is a little different.
 */
export function createBusCards(type: BusCardType, part: number, isHess: boolean): BufferGeometry {
  let out: Card[];
  if (part === 0) out = [...frontCards(type.hl, isHess), ...firstPartSides(type, isHess)];
  else
    out = [-1, 1].map((side) =>
      sideCard(side, [side > 0 ? 0.9 : -type.hl + 1.3, 2.24, 1.5, 0.25, DEST, 0.005]),
    );
  if (part === (type.tails?.length ?? 0)) out.push(...backCards(type.hl));
  return createCards(out);
}
