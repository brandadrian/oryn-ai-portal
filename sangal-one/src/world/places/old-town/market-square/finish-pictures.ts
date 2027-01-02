// Pictures of rough plaster, streaks and stains that lie over the walls (FR-134)
import type { MeshStandardMaterial } from 'three';
import { plasterRelief } from '../../../../domain/city/plaster-relief';
import { createRandomFor, type Random } from '../../../../shared/random';
import type { PictureArea } from '../../../building-kit/picture-area';
import { paintTexture, type Context } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';

const SEED = 134;
const PLASTER = { px: 512, strength: 0.34, strongest: 0.4 };
/** Side of the wall that one picture of the plaster covers */
export const PLASTER_M = 3;
const SHEET_PX = { width: 512, height: 256 };
const STREAK_PX = 64;
const STREAKS = 3;
const DIRT = '74,67,56';

/** Pictures that lie over the walls, shared by all fronts */
export interface FinishMaterials {
  plaster: MeshStandardMaterial;
  stains: MeshStandardMaterial;
}

/** Columns of the sheet from the left: streaks, a fading band for the foot and the eave, and one large stain */
const columnArea = (left: number, width: number): PictureArea => ({
  left: (left + 1) / SHEET_PX.width,
  right: (left + width - 1) / SHEET_PX.width,
  top: 1,
  bottom: 0,
});
export const STREAK_AREAS = Array.from({ length: STREAKS }, (_, i) => columnArea(i * STREAK_PX, STREAK_PX));
export const BAND_AREA = columnArea(STREAKS * STREAK_PX, STREAK_PX);
export const STAIN_AREA = columnArea(SHEET_PX.height, SHEET_PX.height);
export const upsideDown = ({ top, bottom, ...sides }: PictureArea): PictureArea => ({
  ...sides,
  top: bottom,
  bottom: top,
});
export const mirrored = ({ left, right, ...ends }: PictureArea): PictureArea => ({
  ...ends,
  left: right,
  right: left,
});

function paintPlaster(context: Context): void {
  const picture = context.createImageData(PLASTER.px, PLASTER.px);
  for (const [index, light] of plasterRelief(PLASTER.px, createRandomFor(SEED)).entries()) {
    const tone = light > 0 ? 255 : 40;
    const strength = Math.min(PLASTER.strongest, Math.abs(light) * PLASTER.strength);
    picture.data.set([tone, tone, tone, 255 * strength], index * 4);
  }
  context.putImageData(picture, 0, 0);
}

/** Fine lines of water that start at the top and dry up at different heights */
function paintStreak(context: Context, left: number, random: Random): void {
  for (let i = 0; i < 16; i++) {
    const width = 2 + random() * 9;
    const x = left + 2 + random() * (STREAK_PX - width - 4);
    const length = SHEET_PX.height * (0.3 + random() * 0.65);
    const fading = context.createLinearGradient(0, 0, 0, length);
    fading.addColorStop(0, `rgba(${DIRT},${0.05 + random() * 0.1})`);
    fading.addColorStop(1, `rgba(${DIRT},0)`);
    context.fillStyle = fading;
    context.fillRect(x, 0, width, length);
  }
}

/** Dark at the bottom, where the rain splashes up */
function paintBand(context: Context, left: number): void {
  const fading = context.createLinearGradient(0, SHEET_PX.height, 0, 0);
  fading.addColorStop(0, `rgba(${DIRT},0.34)`);
  fading.addColorStop(0.35, `rgba(${DIRT},0.11)`);
  fading.addColorStop(1, `rgba(${DIRT},0)`);
  context.fillStyle = fading;
  context.fillRect(left, 0, STREAK_PX, SHEET_PX.height);
}

function paintStain(context: Context, left: number, random: Random): void {
  const size = SHEET_PX.height;
  for (let i = 0; i < 30; i++) {
    const radius = size * (0.08 + random() * 0.16);
    const reach = size / 2 - radius - 2;
    // The root spreads the spots evenly instead of heaping them in the middle
    const [angle, far] = [random() * 2 * Math.PI, Math.sqrt(random()) * reach];
    const [x, y] = [left + size / 2 + Math.cos(angle) * far, size / 2 + Math.sin(angle) * far];
    const fading = context.createRadialGradient(x, y, 0, x, y, radius);
    fading.addColorStop(0, `rgba(${DIRT},0.045)`);
    fading.addColorStop(0.7, `rgba(${DIRT},0.03)`);
    fading.addColorStop(1, `rgba(${DIRT},0)`);
    context.fillStyle = fading;
    context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
}

function createOverlay(
  width: number,
  height: number,
  paint: (context: Context) => void,
): MeshStandardMaterial {
  const material = createPlacedSurface(paintTexture(width, height, paint));
  material.transparent = true;
  material.depthWrite = false;
  // Millimetres before the wall are too little for the depth buffer from afar
  material.polygonOffset = true;
  material.polygonOffsetFactor = 0;
  material.polygonOffsetUnits = -2;
  material.userData.isOverlay = true;
  return material;
}

export function createFinishMaterials(): FinishMaterials {
  const random = createRandomFor(SEED);
  return {
    plaster: createOverlay(PLASTER.px, PLASTER.px, paintPlaster),
    stains: createOverlay(SHEET_PX.width, SHEET_PX.height, (context) => {
      for (let i = 0; i < STREAKS; i++) paintStreak(context, i * STREAK_PX, random);
      paintBand(context, STREAKS * STREAK_PX);
      paintStain(context, SHEET_PX.height, random);
    }),
  };
}
