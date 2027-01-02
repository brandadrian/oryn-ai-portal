// Traces of weather and life on a front drawn after a photo (FR-134): rough plaster, stains, shutters and flower boxes
import { Color, type Material } from 'three';
import type { FacadeLook } from '../../../../content/schemas/facades';
import { shuttersBeside, type Opening } from '../../../../domain/city/front-openings';
import { followWall, wallPiecesBehind } from '../../../../domain/city/wall-profile';
import { pickFrom, type Random } from '../../../../shared/random';
import { drawPicture, type PictureArea } from '../../../building-kit/picture-area';
import { drawStains, WEATHER_OUT_M } from '../../../building-kit/weather';
import { PLASTER_M, type WeatherMaterials } from '../../../building-kit/weather-pictures';
import type { PhotoFront } from './photo-front';

const SHUTTER_OUT_M = 0.06;
const LEAF_GREENS = [0x4d7a35, 0x3f6a2e, 0x5f8a42] as const;
const BOX_COLOR = 0x6b4a3a;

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

/** Plaster and stains follow the measured wall behind the front */
function drawWeather(front: PhotoFront, look: FacadeLook, { plaster, stains }: WeatherMaterials): void {
  const { length, height, random, kit } = front;
  const pieces = wallPiecesBehind(front.line, kit.facades?.walls ?? []);
  const drawOnWall = (
    material: Material,
    area: PictureArea,
    out: number,
    { along, up, ...size }: Opening,
  ) => {
    const [left, low, high] = [along - size.width / 2, up - size.height / 2, up + size.height / 2];
    const pictureAt = (at: number) => area.left + ((at - left) / size.width) * (area.right - area.left);
    for (const { from, to, outFrom, outTo } of followWall(pieces, left, left + size.width))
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
    drawOnWall(plaster, area, WEATHER_OUT_M.plaster, { along: 0, up: height / 2, width: length, height });
  }
  const wall = { length, height, bottom: 0, openings: front.rows.flat() };
  drawStains(wall, look, random, (area, place) => {
    drawOnWall(stains, area, WEATHER_OUT_M.stain, place);
  });
}

/** To be called once all windows of the front are drawn. Fronts without a look in the content stay clean. */
export function finishFront(front: PhotoFront): void {
  const { look, kit, random } = front;
  if (!look) return;
  const { weather } = kit.site.tools.kit;
  if (weather) drawWeather(front, look, weather);
  if (look.shutters) drawShutters(front, look.shutters);
  if (!look.flowers) return;
  const colors = look.flowers.colors.map((color) => new Color(color).getHex());
  for (const index of look.flowers.rows)
    for (const opening of front.rows[index] ?? []) drawFlowerBox(front, opening, colors, random);
}
