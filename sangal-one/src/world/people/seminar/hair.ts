import type { HairStyle, SeminarLook } from './looks';
import { shiny, type ModelParts } from './model-kit';

/** Height of the middle of the face above the neck. */
export const FACE_M = 0.135;
const SIDES = [-1, 1] as const;

/** Combed back with a lot of gel, in strands. */
function addSlickHair(parts: ModelParts, { hair, gel = hair }: SeminarLook): void {
  parts.loft(shiny(hair), [
    [FACE_M + 0.02, 0.1, -0.01, 0.13],
    [FACE_M + 0.07, 0.113, 0.085, 0.136],
    [FACE_M + 0.11, 0.106, 0.115, 0.13],
    [FACE_M + 0.15, 0.08, 0.1, 0.1],
    [FACE_M + 0.17, 0.03, 0.05, 0.05],
  ]);
  for (let i = -4; i <= 4; i++)
    parts.ball(
      shiny(gel),
      [i * 0.02, FACE_M + 0.145 - Math.abs(i) * 0.008, 0.02],
      [0.012, 0.03, 0.2],
      [-0.1, i * 0.07, 0],
    );
  parts.ball(shiny(hair), [0, FACE_M - 0.02, -0.09], [0.17, 0.16, 0.1]);
}

function addShortHair(parts: ModelParts, { hair }: SeminarLook): void {
  parts.loft(hair, [
    [FACE_M - 0.02, 0.1, -0.03, 0.126],
    [FACE_M + 0.05, 0.114, 0.05, 0.136],
    [FACE_M + 0.095, 0.11, 0.1, 0.13],
    [FACE_M + 0.14, 0.085, 0.09, 0.1],
    [FACE_M + 0.16, 0.03, 0.04, 0.04],
  ]);
}

/** Half long, parted at the side. */
function addBob(parts: ModelParts, { hair }: SeminarLook): void {
  parts.loft(hair, [
    [FACE_M - 0.1, 0.118, -0.035, 0.125],
    [FACE_M - 0.04, 0.126, -0.02, 0.138],
    [FACE_M + 0.05, 0.125, 0.05, 0.142],
    [FACE_M + 0.1, 0.115, 0.105, 0.132],
    [FACE_M + 0.15, 0.085, 0.09, 0.1],
    [FACE_M + 0.17, 0.03, 0.04, 0.04],
  ]);
  for (const side of SIDES)
    parts.ball(hair, [side * 0.106, FACE_M - 0.03, 0.045], [0.046, 0.2, 0.1], [0, side * 0.3, side * 0.06]);
  parts.ball(hair, [-0.045, FACE_M + 0.098, 0.085], [0.13, 0.055, 0.07], [0.2, 0, -0.35]);
  parts.ball(hair, [0.06, FACE_M + 0.098, 0.08], [0.1, 0.05, 0.07], [0.2, 0, 0.4]);
}

function addPonytail(parts: ModelParts, { hair }: SeminarLook): void {
  parts.loft(hair, [
    [FACE_M, 0.1, -0.02, 0.126],
    [FACE_M + 0.06, 0.113, 0.06, 0.134],
    [FACE_M + 0.11, 0.105, 0.108, 0.126],
    [FACE_M + 0.15, 0.07, 0.08, 0.085],
    [FACE_M + 0.165, 0.03, 0.03, 0.03],
  ]);
  parts.ball(hair, [0, FACE_M + 0.07, -0.16], [0.08, 0.09, 0.09]);
  parts.ball(hair, [0, FACE_M - 0.05, -0.19], [0.075, 0.22, 0.07], [0.2, 0, 0]);
}

const STYLES: Readonly<Record<HairStyle, (parts: ModelParts, look: SeminarLook) => void>> = {
  slick: addSlickHair,
  short: addShortHair,
  bob: addBob,
  ponytail: addPonytail,
};

export function addHair(parts: ModelParts, look: SeminarLook): void {
  STYLES[look.hairStyle](parts, look);
}

/** Full beard along the jaw, with moustache and whiskers. */
export function addBeard(parts: ModelParts, { beard }: SeminarLook, jaw: number): void {
  if (beard === undefined) return;
  for (let i = -5; i <= 5; i++)
    parts.ball(
      beard,
      [i * 0.0165 * jaw, FACE_M - 0.088 - 0.035 * (1 - (i / 5) ** 2) + 0.02, 0.1 - i * i * 0.0025],
      [0.034, 0.062, 0.034],
    );
  for (const side of SIDES) {
    parts.ball(beard, [side * 0.02, FACE_M - 0.049, 0.116], [0.04, 0.014, 0.018], [0, 0, side * -0.15]);
    parts.ball(beard, [side * 0.098 * jaw, FACE_M - 0.05, 0.03], [0.026, 0.09, 0.05]);
  }
}
