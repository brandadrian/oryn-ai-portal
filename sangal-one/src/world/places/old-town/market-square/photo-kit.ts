import type { MeshStandardMaterial } from 'three';
import type { FacadesContent } from '../../../../content/schemas/facades';
import { createRandomFor, type Random } from '../../../../shared/random';
import { LetterSheet, type Lettering } from '../../../building-kit/letter-sheet';
import { drawPicture, type PictureArea } from '../../../building-kit/picture-area';
import type { Triangle } from '../../../city/measured-triangles';
import type { Corners } from '../../../building-kit/face-batch';
import { createFinishMaterials, type FinishMaterials } from './finish-pictures';
import type { FaceLine, MarketFace } from './market-face';
import type { MarketSite } from './market-site';

export const ARIAL = 'bold 56px Arial';
export const GEORGIA = 'bold 56px Georgia';

/** What the fronts drawn after photos share: one picture for all letters, awnings and posters */
export interface PhotoKit {
  site: MarketSite;
  sheet: LetterSheet;
  random: Random;
  slateRoof: MeshStandardMaterial;
  /** Walls that have a front of their own and get none of the building kit */
  fronts: FaceLine[];
  finish?: MarketFacades & FinishMaterials;
}

/** Looks of the fronts by name */
export interface MarketFacades {
  houses: Partial<FacadesContent['houses']>;
  /** Triangles of the measured walls, which the plaster has to follow */
  walls: readonly Triangle[];
}

export const createPhotoKit = (
  site: MarketSite,
  slateRoof: MeshStandardMaterial,
  facades?: MarketFacades,
): PhotoKit => ({
  site,
  sheet: new LetterSheet(),
  random: createRandomFor(2026),
  slateRoof,
  fronts: [],
  finish: facades && { ...createFinishMaterials(), ...facades },
});

/** Text with its height in metres; `longest` keeps it narrow enough */
export interface SignText extends Lettering {
  longest?: number;
}

/** Picture of the sheet, flat between four corners */
export const drawArea = (kit: PhotoKit, area: PictureArea, corners: Corners): void => {
  drawPicture(kit.site.batch, { material: kit.sheet.material, area }, corners);
};

/** Picture of the sheet on a wall, `place` is its middle */
export function drawOnFace(
  kit: PhotoKit,
  face: MarketFace,
  area: PictureArea,
  [along, up, out]: readonly [number, number, number],
  [width, height]: readonly [number, number],
): void {
  drawArea(kit, area, [
    face.at(along - width / 2, up - height / 2, out),
    face.at(along + width / 2, up - height / 2, out),
    face.at(along + width / 2, up + height / 2, out),
    face.at(along - width / 2, up + height / 2, out),
  ]);
}

/** Lettering on a wall: its height gives its width */
export function drawSign(
  kit: PhotoKit,
  face: MarketFace,
  { text, color, font = ARIAL, board = '', longest = 99 }: SignText,
  [along, up, out = 0.1]: readonly [number, number, number?],
  height: number,
): void {
  const { area, ratio } = kit.sheet.addText({ text, color, font, board });
  const width = Math.min(longest, height * ratio);
  drawOnFace(kit, face, area, [along, up, out], [width, width / ratio]);
}

/** The golden arches of McDonald's */
export const goldenM = (kit: PhotoKit): PictureArea =>
  kit.sheet.add('M', 84, (context, width, height) => {
    context.strokeStyle = '#ffc21c';
    context.lineWidth = 11;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.ellipse(width / 2 + side * 17, height + 4, 17, 66, 0, Math.PI, 2 * Math.PI);
      context.stroke();
    }
  }).area;
