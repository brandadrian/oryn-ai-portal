import { Color } from 'three';
import type { SeminarLook } from './looks';
import { shiny, silk, type ModelParts, type Paint, type Ring } from './model-kit';

const BELT = 0x2a2320;
const DARK_SOLE = 0x2b2420;
const SHIRT = 0xf4f1ea;
const GOLD = 0xe0b24c;
const SIDES = [-1, 1] as const;

/** 1 at the height of the belly button, less above and below. */
const bellyAt = (belly: number, height: number) => belly * Math.exp(-(((height - 1.05) / 0.22) ** 2));

/** Creates the rings of the body, with room for the belly. */
const ringsFor =
  ({ belly = 0, width = 1 }: SeminarLook) =>
  (height: number, half: number, front: number, back: number): Ring => {
    const bulge = bellyAt(belly, height);
    return [height, (half + bulge * 0.13) * width, front + bulge * 0.2, back + bulge * 0.04];
  };

/** Suits are of a fine cloth. */
export const clothOf = (look: SeminarLook, color: number): Paint => (look.suit ? silk(color) : color);

/** Legs and shoes, they never move. */
export function addLegs(parts: ModelParts, look: SeminarLook): void {
  const { belly = 0 } = look;
  for (const side of SIDES) {
    const rings: Ring[] = [
      [0.06, 0.066, 0.07, 0.08],
      [0.3, 0.072 + belly * 0.02, 0.078],
      [0.48, 0.08 + belly * 0.02, 0.085],
      [0.72, 0.098 + belly * 0.035, 0.105],
      [0.9, 0.115 + belly * 0.05, 0.12 + belly * 0.03],
    ];
    const foot = side * (0.105 + belly * 0.05);
    parts.loft(clothOf(look, look.legs), rings, [side * (0.1 + belly * 0.045), 0, 0]);
    parts.ball(look.shoe, [foot, 0.055, 0.045], [0.11, 0.1, 0.29]);
    parts.cube(look.sole ?? DARK_SOLE, [foot, 0.012, 0.045], [0.1, 0.024, 0.27]);
  }
}

export function addTorso(parts: ModelParts, look: SeminarLook): void {
  const { belly = 0, width = 1, isLady = false } = look;
  const ring = ringsFor(look);
  parts.loft(clothOf(look, look.top), [
    ring(0.84, 0.18, 0.12, 0.125),
    ring(0.92, isLady ? 0.19 : 0.185, 0.13, 0.13),
    ring(1.05, isLady ? 0.155 : 0.18, 0.125, 0.115),
    ring(1.2, 0.19, 0.14, 0.125),
    ring(1.3, 0.2, 0.13, 0.125),
    [1.37, 0.19 * width, 0.105, 0.11],
    [1.42, 0.13 * width, 0.085, 0.095],
    [1.45, 0.075 + belly * 0.02, 0.068, 0.07],
  ]);
  parts.loft(clothOf(look, look.legs), [
    ring(0.8, 0.17, 0.118, 0.122),
    ring(0.85, 0.188, 0.13, 0.134),
    ring(0.9, 0.189, 0.134, 0.134),
  ]);
  parts.loft(BELT, [ring(0.885, 0.19, 0.135, 0.135), ring(0.915, 0.191, 0.136, 0.136)]);
  if (look.vest) addVest(parts, look, look.vest);
  if (look.suit) addSuit(parts, belly, look.suit);
  if (look.hasTurtleneck) addTurtleneck(parts, look.top);
  if (look.backpack !== undefined) addBackpack(parts, look.backpack);
}

/** Quilted vest: a little wider than the shirt, open at the front. */
function addVest(parts: ModelParts, look: SeminarLook, { color, shirt }: NonNullable<SeminarLook['vest']>) {
  const ring = ringsFor(look);
  for (let y = 0.94; y < 1.34; y += 0.062)
    parts.loft(color, [
      ring(y, 0.186, 0.142, 0.136),
      ring(y + 0.031, 0.2, 0.158, 0.15),
      ring(y + 0.062, 0.186, 0.142, 0.136),
    ]);
  parts.loft(color, [
    [1.34, 0.2, 0.14, 0.135],
    [1.41, 0.15, 0.1, 0.105],
    [1.475, 0.1, 0.085, 0.095],
    [1.48, 0.085, 0.07, 0.08],
  ]);
  parts.cube(shirt, [0, 1.2, 0.15], [0.075, 0.44, 0.022], [-0.04, 0, 0]);
  parts.cube(shirt, [0, 1.42, 0.085], [0.09, 0.1, 0.03], [-0.5, 0, 0]);
  for (let i = 0; i < 4; i++)
    parts.ball(0xffffff, [0, 1.0 + i * 0.11, 0.164 - i * 0.004], [0.014, 0.014, 0.01]);
}

/** Shirt, tie, lapels, button and pin follow the curve of the belly. */
function addSuit(parts: ModelParts, belly: number, { lapel, tie }: NonNullable<SeminarLook['suit']>) {
  const frontAt = (y: number) => 0.135 + bellyAt(belly, y) * 0.2;
  for (let i = 0; i < 20; i++) {
    const y = 1.02 + i * 0.0185;
    const front = frontAt(y);
    const slope = Math.atan((frontAt(y + 0.01) - frontAt(y - 0.01)) / 0.02);
    parts.cube(SHIRT, [0, y, front - 0.005], [0.05 + i * 0.0055, 0.032, 0.03], [slope, 0, 0]);
    parts.cube(tie, [0, y, front + 0.012], [0.052 - i * 0.001, 0.032, 0.016], [slope, 0, 0]);
  }
  for (const side of SIDES)
    parts.cube(
      silk(lapel),
      [side * 0.082, 1.26, frontAt(1.26) - 0.01],
      [0.055, 0.27, 0.02],
      [-0.45 * belly, side * 0.3, side * -0.3],
    );
  parts.ball(shiny(GOLD), [0, 0.95, frontAt(0.95) + 0.01], [0.025, 0.025, 0.015]);
  parts.cube(shiny(GOLD), [-0.12, 1.27, frontAt(1.27) - 0.03], [0.05, 0.03, 0.012], [-0.3, -0.3, 0]);
}

function addTurtleneck(parts: ModelParts, color: number) {
  const lightEdge = new Color(color).multiplyScalar(1.5).getHex();
  for (let i = 0; i < 4; i++)
    parts.loft(i === 3 ? lightEdge : color, [
      [1.43 + i * 0.021, 0.07, 0.066, 0.066, 0.006],
      [1.441 + i * 0.021, 0.083 - i * 0.003, 0.082 - i * 0.002, 0.08, 0.006],
      [1.452 + i * 0.021, 0.07, 0.066, 0.066, 0.006],
    ]);
}

function addBackpack(parts: ModelParts, color: number) {
  parts.ball(color, [0, 1.17, -0.19], [0.32, 0.48, 0.2]);
  for (const side of SIDES) parts.cube(color, [side * 0.12, 1.24, 0.12], [0.045, 0.36, 0.03], [-0.1, 0, 0]);
}
