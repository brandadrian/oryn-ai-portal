// Traces of weather and life on a front drawn after a photo (FR-134): rough plaster, stains, shutters and flower boxes
import { Color, type Material } from 'three';
import type { FacadeLook } from '../../../../content/schemas/facades';
import { shuttersBeside, type Opening } from '../../../../domain/city/front-openings';
import { followWall, wallPiecesBehind } from '../../../../domain/city/wall-profile';
import { pickFrom, type Random } from '../../../../shared/random';
import { drawPicture, type PictureArea } from '../../../building-kit/picture-area';
import { BAND_AREA, mirrored, PLASTER_M, STAIN_AREA, STREAK_AREAS, upsideDown } from './finish-pictures';
import type { PhotoFront } from './photo-front';

/** The plaster lies on the wall, the stains on the plaster, and both behind the windows */
const OUT_M = { plaster: 0.004, stain: 0.007 };
const SHUTTER_OUT_M = 0.06;
const LEAF_GREENS = [0x4d7a35, 0x3f6a2e, 0x5f8a42] as const;
const BOX_COLOR = 0x6b4a3a;

type Draw = (area: PictureArea, place: Opening) => void;

function drawWeather(front: PhotoFront, look: FacadeLook, random: Random, draw: Draw): void {
  const { length, height } = front;
  draw(BAND_AREA, { along: 0, up: 0.6, width: length, height: 1.2 });
  draw(upsideDown(BAND_AREA), { along: 0, up: height - 0.8, width: length, height: 1.6 });
  for (let i = 0; i < look.stains; i++) {
    const width = Math.min(length * 0.6, 2.5 + random() * 2.5);
    const tall = 2 + random() * 3;
    const along = ((i + 0.5) / look.stains - 0.5) * (length - width);
    const up = tall / 2 + random() * (height - tall);
    draw(random() < 0.5 ? STAIN_AREA : mirrored(STAIN_AREA), { along, up, width, height: tall });
  }
  for (const { along, up, width, height: tall } of front.rows.flat()) {
    const isStreaked = random() < look.streaks;
    const streak = 0.8 + random() * 1.1;
    const area = STREAK_AREAS[Math.floor(random() * STREAK_AREAS.length)];
    if (isStreaked && area)
      draw(area, { along, up: up - (tall + streak) / 2, width: width + 0.15, height: streak });
  }
}

function drawShutters(front: PhotoFront, { color, rows }: NonNullable<FacadeLook['shutters']>): void {
  const tone = new Color(color).getHex();
  for (const row of rows.map((index) => front.rows[index] ?? []))
    for (const opening of row)
      for (const { along, width } of shuttersBeside(opening, row, front.length))
        for (const kind of ['shutter', 'shutterFar'])
          front.part([along, opening.up, SHUTTER_OUT_M], [width, opening.height * 1.03, 1], tone, 0, kind);
}

/** Wooden box below the window with leaves and blossoms hanging over its edge */
function drawFlowerBox(front: PhotoFront, opening: Opening, colors: readonly number[], random: Random): void {
  const { leaf } = front.kit.site.tools.shapes;
  const [width, sill] = [opening.width + 0.1, opening.up - opening.height / 2];
  front.part([opening.along, sill - 0.05, 0.26], [width, 0.18, 0.2], BOX_COLOR);
  const plants = Math.max(5, Math.round(width / 0.13));
  for (let i = 0; i < plants; i++) {
    const along = opening.along + ((i + 0.5) / plants - 0.5) * width;
    const isBlossom = i % 2 === 1;
    const size = isBlossom ? 0.13 + random() * 0.06 : 0.22 + random() * 0.1;
    const color = isBlossom ? colors[Math.floor(random() * colors.length)] : pickFrom(LEAF_GREENS, random);
    const up = sill + (isBlossom ? 0.08 : 0.02) + random() * 0.1;
    front.lump(leaf, [along, up, 0.2 + random() * 0.1], [size, size, size], color ?? BOX_COLOR);
  }
}

/** To be called once all windows of the front are drawn. Fronts without a look in the content stay clean. */
export function finishFront(front: PhotoFront): void {
  const { look, kit } = front;
  if (!look || !kit.finish) return;
  const { plaster, stains } = kit.finish;
  const { length, height, random } = front;
  const pieces = wallPiecesBehind(front.line, kit.finish.walls);
  const drawOnWall = (
    material: Material,
    area: PictureArea,
    out: number,
    { along, up, width, height }: Opening,
  ) => {
    const [left, low, high] = [along - width / 2, up - height / 2, up + height / 2];
    const pictureAt = (at: number) => area.left + ((at - left) / width) * (area.right - area.left);
    for (const { from, to, outFrom, outTo } of followWall(pieces, left, left + width))
      drawPicture(
        kit.site.batch,
        { material, area: { ...area, left: pictureAt(from), right: pictureAt(to) } },
        [
          front.at(from, low, outFrom + out),
          front.at(to, low, outTo + out),
          front.at(to, high, outTo + out),
          front.at(from, high, outFrom + out),
        ],
      );
  };
  if (look.hasPlaster) {
    const area = { left: 0, right: length / PLASTER_M, top: height / PLASTER_M, bottom: 0 };
    drawOnWall(plaster, area, OUT_M.plaster, { along: 0, up: height / 2, width: length, height });
  }
  drawWeather(front, look, random, (area, place) => {
    drawOnWall(stains, area, OUT_M.stain, place);
  });
  if (look.shutters) drawShutters(front, look.shutters);
  if (!look.flowers) return;
  const colors = look.flowers.colors.map((color) => new Color(color).getHex());
  for (const index of look.flowers.rows)
    for (const opening of front.rows[index] ?? []) drawFlowerBox(front, opening, colors, random);
}
