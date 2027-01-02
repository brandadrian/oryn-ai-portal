import type { BufferGeometry } from 'three';
import type { SkinLook } from './looks';
import type { PartTaker } from './part-collector';

const EYE = { x: 0.043, y: 0.022, z: 0.103 };
const EYE_WHITE = 0xf4efe6;
const PUPIL = 0x0d0b0a;
const BROW_HAIRS = 7;
const BOTH_SIDES = [-1, 1];

/** Eyes, brows, ears and nose. */
export function addFace(parts: PartTaker, ball: BufferGeometry, look: SkinLook): void {
  for (const side of BOTH_SIDES) {
    addEye(parts, ball, look, side);
    addBrow(parts, ball, look, side);
    parts
      .add(ball, look.skin, [side * 0.116, -0.002, -0.008], [0.02, 0.062, 0.04], {
        turn: [0, side * -0.35, 0],
      })
      .add(ball, look.flush, [side * 0.121, -0.004, -0.004], [0.01, 0.036, 0.022], {
        turn: [0, side * -0.35, 0],
      });
  }
  parts
    .add(ball, look.skin, [0, 0.004, 0.118], [0.026, 0.06, 0.03], { turn: [-0.28, 0, 0] })
    .add(ball, look.skin, [0, -0.022, 0.128], [0.037, 0.03, 0.036])
    .add(ball, look.skin, [-0.017, -0.027, 0.119], [0.022, 0.021, 0.024])
    .add(ball, look.skin, [0.017, -0.027, 0.119], [0.022, 0.021, 0.024]);
}

function addEye(parts: PartTaker, ball: BufferGeometry, look: SkinLook, side: number): void {
  const { y, z } = EYE;
  const x = side * EYE.x;
  parts
    .add(ball, EYE_WHITE, [x, y, z], [0.034, 0.022, 0.02])
    .add(ball, look.iris, [x, y - 0.001, z + 0.0078], [0.0155, 0.0165, 0.008])
    .add(ball, PUPIL, [x, y - 0.001, z + 0.0108], [0.0075, 0.0085, 0.004])
    // Lid and bag under the eye
    .add(ball, look.lid, [x, y + 0.009, z - 0.001], [0.041, 0.016, 0.026], { turn: [0.25, 0, 0] })
    .add(ball, look.lid, [x, y - 0.0135, z - 0.003], [0.038, 0.011, 0.02]);
}

function addBrow(parts: PartTaker, ball: BufferGeometry, look: SkinLook, side: number): void {
  for (let i = 0; i < BROW_HAIRS; i++) {
    const out = i / (BROW_HAIRS - 1);
    parts.add(
      ball,
      look.brow,
      [
        side * (0.018 + out * 0.05),
        EYE.y + 0.034 + Math.sin(out * Math.PI) * 0.0055 - out * 0.003,
        EYE.z + 0.008 - out * out * 0.022,
      ],
      [0.0165, 0.0105, 0.012],
      { turn: [0, 0, side * (0.22 - out * 0.62)] },
    );
  }
}
