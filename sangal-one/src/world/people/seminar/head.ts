import { Color, Group, Mesh, MeshBasicMaterial, type BufferGeometry } from 'three';
import { addBeard, addHair, FACE_M } from './hair';
import type { SeminarLook } from './looks';
import { shiny, type ModelKit, type ModelParts } from './model-kit';

const MOUTH_INSIDE = 0x5a2322;
const GLASS = 0x14171a;
const FRAME = 0x1b1d20;
const SIDES = [-1, 1] as const;
const QUARTER = Math.PI / 2;

const darker = (color: number) => new Color(color).multiplyScalar(0.82).getHex();

/** Neck, skull with its jaw and the double chin. */
function addSkull(parts: ModelParts, look: SeminarLook): void {
  const { belly = 0, skin } = look;
  const jaw = jawWidth(look);
  parts.loft(look.hasTurtleneck ? look.top : skin, [
    [-0.05, 0.062 + belly * 0.03, 0.06 + belly * 0.03, 0.064 + belly * 0.02],
    [0.03, 0.056 + belly * 0.035, 0.056 + belly * 0.035, 0.06 + belly * 0.02],
    [0.09, 0.055 + belly * 0.03, 0.055 + belly * 0.03, 0.06],
  ]);
  parts.loft(skin, [
    [FACE_M - 0.15, 0.045 * jaw, 0.07, 0.05, 0.012],
    [FACE_M - 0.13, 0.072 * jaw, 0.1, 0.07, 0.006],
    [FACE_M - 0.08, 0.093 * jaw, 0.112, 0.1],
    [FACE_M - 0.02, 0.104 * (1 + belly * 0.1), 0.116, 0.116],
    [FACE_M + 0.05, 0.106, 0.116, 0.124],
    [FACE_M + 0.1, 0.094, 0.1, 0.112],
    [FACE_M + 0.135, 0.065, 0.07, 0.08],
    [FACE_M + 0.15, 0.02, 0.02, 0.025],
  ]);
  if (belly) parts.ball(skin, [0, FACE_M - 0.14, 0.035], [0.17, 0.07, 0.15]);
}

export const jawWidth = ({ belly = 0 }: SeminarLook): number => 1 + belly * 0.25;

function addEye(parts: ModelParts, side: number, { iris = 0x4a3a2a, skin }: SeminarLook): void {
  const x = side * 0.041;
  parts.ball(0xf6f2ea, [x, FACE_M + 0.02, 0.1], [0.036, 0.024, 0.022]);
  parts.ball(iris, [x, FACE_M + 0.02, 0.109], [0.017, 0.018, 0.01]);
  parts.ball(0x0d0b0a, [x, FACE_M + 0.02, 0.1125], [0.008, 0.009, 0.006]);
  parts.ball(darker(skin), [x, FACE_M + 0.031, 0.1], [0.042, 0.012, 0.022]);
}

/** Ears, eyes, brows, nose and a light smile. */
function addFace(parts: ModelParts, look: SeminarLook): void {
  const { skin, isLady } = look;
  for (const side of SIDES) {
    parts.ball(skin, [side * 0.109, FACE_M - 0.005, -0.005], [0.022, 0.058, 0.036]);
    if (!look.hasSunglasses) addEye(parts, side, look);
    parts.rod(
      look.hair,
      [side * 0.043, FACE_M + 0.049, 0.108],
      [0.009, 0.046, 0.01],
      [0, side * 0.35, QUARTER + side * 0.02],
    );
    if (isLady) parts.ball(0xd98f80, [side * 0.056, FACE_M - 0.03, 0.093], [0.038, 0.026, 0.016]);
  }
  parts.ball(skin, [0, FACE_M - 0.004, 0.118], [0.024, 0.056, 0.032], [-0.25, 0, 0]);
  parts.ball(darker(skin), [0, FACE_M - 0.024, 0.125], [0.033, 0.022, 0.026]);
  for (let i = -3; i <= 3; i++)
    parts.ball(
      isLady ? 0xb8463f : 0xa85c4e,
      [i * 0.0085, FACE_M - 0.071 + i * i * 0.0011, 0.11 - i * i * 0.0009],
      [0.014, isLady ? 0.013 : 0.009, 0.014],
    );
}

function addSunglasses(parts: ModelParts): void {
  for (const side of SIDES) {
    parts.ball(
      shiny(GLASS),
      [side * 0.043, FACE_M + 0.02, 0.112],
      [0.066, 0.046, 0.024],
      [0, side * 0.22, 0],
    );
    parts.rod(FRAME, [side * 0.096, FACE_M + 0.03, 0.05], [0.008, 0.12, 0.008], [QUARTER, 0, side * -0.12]);
  }
  parts.rod(FRAME, [0, FACE_M + 0.03, 0.122], [0.007, 0.03, 0.007], [0, 0, QUARTER]);
}

export function createHead(kit: ModelKit, look: SeminarLook): Group {
  const head = new Group();
  head.position.set(0, 1.47, 0.005);
  const parts = kit.parts();
  addSkull(parts, look);
  addFace(parts, look);
  if (look.hasSunglasses) addSunglasses(parts);
  addHair(parts, look);
  addBeard(parts, look, jawWidth(look));
  parts.addTo(head);
  return head;
}

/** The open mouth, all figures share its material. */
export function createMouthBuilder(ball: BufferGeometry): () => Mesh {
  const material = new MeshBasicMaterial({ color: MOUTH_INSIDE });
  return () => {
    const mouth = new Mesh(ball, material);
    mouth.position.set(0, FACE_M - 0.07, 0.1135);
    mouth.scale.set(0.034, 0.004, 0.012);
    mouth.receiveShadow = true;
    return mouth;
  };
}
