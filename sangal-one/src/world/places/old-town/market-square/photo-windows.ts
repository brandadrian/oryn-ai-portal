import { Color } from 'three';
import type { Opening } from '../../../../domain/city/front-openings';
import type { PhotoFront, Pixels } from './photo-front';

export interface WindowLook {
  /** Bars of a modern window; left out for a traditional one with wooden frames */
  bars?: number;
  sash?: number;
  shutters?: number;
  out?: number;
  glass?: number;
  /** Small roof above */
  hood?: number;
  /** Box with geraniums below */
  flowers?: boolean;
}

function drawBars(
  front: PhotoFront,
  { along, up, width, height }: Opening,
  color: number,
  bars: number,
  { sash = 0xffffff, out = 0.03 }: WindowLook,
): void {
  front.part([along, up + height / 2, out + 0.02], [width + 0.08, 0.07, 0.1], sash);
  front.part([along, up - height / 2, out + 0.03], [width + 0.12, 0.07, 0.14], color);
  for (let i = 0; i <= bars + 1; i++) {
    const inner = i > 0 && i <= bars;
    front.part(
      [along + (i / (bars + 1) - 0.5) * width, up, out + 0.02],
      [inner ? 0.06 : 0.08, height, 0.08],
      sash,
      0,
      inner ? 'trim' : 'part',
    );
  }
}

/** Some windows of a front with a look of its own have light behind them instead. */
function drawGlass(
  front: PhotoFront,
  [along, up, out]: readonly [number, number, number],
  [width, height]: readonly [number, number],
  [kind, tint]: readonly [string, number],
): void {
  if (!front.isNextLit()) {
    front.part([along, up, out], [width, height, 1], tint, 0, kind);
    return;
  }
  const { lit } = front.kit.site.tools.kit.materials;
  front.face.quad(lit, [along - width / 2, along + width / 2], [up - height / 2, up + height / 2], out);
}

function drawFittings(
  front: PhotoFront,
  { along, up, width, height }: Opening,
  color: number,
  look: WindowLook,
): void {
  const { hood, shutters, flowers } = look;
  const { leaf } = front.kit.site.tools.shapes;
  if (hood) front.part([along, up + height / 2 + 0.24, 0.12], [width + 0.5, 0.1, 0.24], color);
  if (shutters)
    for (const side of [-1, 1])
      for (const kind of ['shutter', 'shutterFar'])
        front.part(
          [along + side * (width * 0.78 + 0.06), up, 0.03],
          [width * 0.5, height * 1.03, 1],
          shutters,
          0,
          kind,
        );
  if (!flowers) return;
  front.part([along, up - height / 2 - 0.05, 0.2], [width + 0.1, 0.18, 0.22], 0x6b4a3a);
  for (let i = -2; i < 3; i++)
    front.lump(
      leaf,
      [along + (i * width) / 5, up - height / 2 + 0.12, 0.24],
      [0.3, 0.3, 0.3],
      i % 2 ? 0xc22f2f : 0x4d7a35,
    );
}

/** Row of windows: the pixels of their middles and their width, their top and bottom */
export function drawWindows(
  front: PhotoFront,
  [centres, widthPx]: [readonly number[], number],
  [top, bottom]: Pixels,
  color: number,
  look: WindowLook = {},
): void {
  const { bars = -1, sash = 0xffffff, out = 0.03, glass = 0xdfe6ea } = look;
  const { random } = front.kit;
  const row: Opening[] = [];
  front.rows.push(row);
  for (const centre of centres) {
    const opening = {
      along: front.across(centre),
      up: front.up((top + bottom) / 2),
      width: widthPx * front.scale[0],
      height: (bottom - top) * front.scale[1],
    };
    row.push(opening);
    const { along, up, width, height } = opening;
    const shade = 0.8 + random() * 0.2;
    const tint = new Color(glass).multiplyScalar(shade).getHex();
    const isDrawn = random() < 0.45 && bars < 0;
    drawGlass(front, [along, up, out], [width, height], [isDrawn ? 'curtain' : 'pane', tint]);
    if (bars < 0)
      for (const [kind, frameColor] of [
        ['frame', color],
        ['frameFar', color],
        ['sash', sash],
      ] as const)
        front.part(
          [along, up, kind === 'frameFar' ? out : out - 0.02],
          [width, height, 1],
          frameColor,
          0,
          kind,
        );
    else drawBars(front, opening, color, bars, look);
    drawFittings(front, opening, color, look);
  }
}

/** Balcony with a railing */
export function drawRailing(
  front: PhotoFront,
  columns: Pixels,
  [top, bottom]: Pixels,
  depth = 0.9,
  color = 0x2a2d30,
): void {
  const [left, right] = [front.across(columns[0]), front.across(columns[1])];
  const [low, high] = [front.up(bottom), front.up(top)];
  const count = Math.round((right - left) / 0.22);
  front.part([(left + right) / 2, low - 0.09, depth / 2], [right - left + 0.1, 0.18, depth], 0xa8a89f);
  front.part([(left + right) / 2, high, depth - 0.04], [right - left, 0.06, 0.06], color);
  for (let i = 0; i <= count; i++)
    front.part(
      [left + ((right - left) * i) / count, (low + high) / 2, depth - 0.04],
      [0.03, high - low, 0.03],
      color,
      0,
      'trim',
    );
  for (const along of [left, right]) {
    front.part([along, high, depth / 2], [0.05, 0.06, depth], color);
    for (let i = 1; i < 4; i++)
      front.part([along, (low + high) / 2, (depth * i) / 4], [0.03, high - low, 0.03], color, 0, 'trim');
  }
}

/** Dormers in the roof */
export function drawDormers(
  front: PhotoFront,
  [centres, widthPx]: [readonly number[], number],
  [top, bottom]: Pixels,
  color = 0x4d4a48,
  back = -0.55,
): void {
  for (const centre of centres) {
    const along = front.across(centre);
    const width = widthPx * front.scale[0];
    const up = front.up((top + bottom) / 2);
    const height = (bottom - top) * front.scale[1];
    front.part([along, up - 0.15, back - 1.1], [width + 0.35, height + 0.5, 2.2], color);
    front.part([along, up, back + 0.03], [width, height, 1], 0xdfe6ea, 0, 'pane');
    front.part([along, up, back + 0.02], [width, height, 1], 0xffffff, 0, 'sash');
    front.part([along, up, back + 0.02], [width, height, 1], 0xe9e6de, 0, 'frameFar');
    front.part(
      [along, up + height / 2 + 0.12, back - 2.1],
      [width + 0.6, 0.6, width + 1.4],
      0x4a403c,
      0,
      'hip',
    );
  }
}
