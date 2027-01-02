import type { Position } from '../../../../shared/geometry';
import type { PictureArea } from '../../../building-kit/picture-area';
import { ARIAL, drawArea, type PhotoKit } from './photo-kit';

const CENTRE = { x: -56.45, z: -226.75 };
const BAND_UP = 0.75;

/** Lettering bent around the turret, in eight slices */
function drawBentSign(kit: PhotoKit, text: string, [from, to]: [number, number]): void {
  const { area } = kit.sheet.addText({ text, color: '#ffffff', font: ARIAL, board: '' });
  const radius = 2.38;
  const height = 0.9;
  const width = area.right - area.left;
  for (let j = 0; j < 8; j++) {
    const start = from + ((to - from) * j) / 8;
    const end = from + ((to - from) * (j + 1)) / 8;
    const corner = (angle: number, up: number): Position => [
      CENTRE.x + radius * Math.sin(angle),
      BAND_UP + up,
      CENTRE.z + radius * Math.cos(angle),
    ];
    const slice: PictureArea = {
      left: area.left + (width * j) / 8,
      right: area.left + (width * j) / 8 + width / 8,
      top: area.top,
      bottom: area.bottom,
    };
    drawArea(kit, slice, [
      corner(start, -height / 2),
      corner(end, -height / 2),
      corner(end, height / 2),
      corner(start, height / 2),
    ]);
  }
}

/** Turret: the lit band of the cinema around the entrance */
export function drawBohl1Tower(kit: PhotoKit): void {
  const { lumps, bodies } = kit.site;
  for (const [up, size, color] of [
    [BAND_UP, [4.7, 0.95, 4.7], 0x1238d8],
    [BAND_UP + 0.5, [4.9, 0.08, 4.9], 0xd5dae0],
    [BAND_UP - 0.5, [4.9, 0.08, 4.9], 0xd5dae0],
  ] as const)
    lumps.add('hecht', bodies.cylinder, [[CENTRE.x, up, CENTRE.z], size], color);
  drawBentSign(kit, 'blue Cinema', [-1.55, -0.15]);
  drawBentSign(kit, 'SCALA', [0.05, 0.75]);
}
