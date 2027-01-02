import { Color } from 'three';
import { corniceColor } from './decoration';
import type { FacadeSite } from './facade-site';
import { displayKind } from './shop-site';

const FRAME_COLOR = 0x36423c;
const PLINTH_COLOR = 0x9d9484;
const BOARD_COLOR = '#34383a';
const PLAIN_BOARD_COLOR = '#4a4a44';
/** The pieces overlap a little, so that no gap shows at the edges */
const OVERLAP_M = 0.06;

/** Narrow piece of a round corner: continues the shop front, the cornices and the rows of windows. */
export function drawCornerPiece(site: FacadeSite): void {
  const { frame, style, height, ground, hasShop } = site;
  const width = frame.length + OVERLAP_M;
  const band = (up: number, depth: number, thickness: number, color: number) => {
    frame.part('part', [0, up, depth / 2], [width, thickness, depth], color);
  };
  if (hasShop) drawCornerShop(site, band);
  else band(0.1, 0.1, 1, PLINTH_COLOR);
  if (site.wall.corner ? site.wall.corner.hasWindow : frame.length > 0.62) drawCornerWindows(site);
  band(ground + 0.02, 0.16, 0.24, style.stone);
  band(height - 0.14, 0.23, 0.3, corniceColor(style));
}

type DrawBand = (up: number, depth: number, thickness: number, color: number) => void;

function drawCornerShop({ kit, frame, style, ground }: FacadeSite, band: DrawBand): void {
  const { length } = frame;
  const board = style.shops ? (style.signColor ?? BOARD_COLOR) : PLAIN_BOARD_COLOR;
  const display = kit.materials.shopWindows[displayKind(kit, style, 0)] ?? kit.materials.pane;
  frame.face(display, [-length / 2, length / 2], [0.5, ground - 0.98], 0.03, [length / 3.2, 1]);
  band(0.1, 0.14, 1, style.stone);
  band(ground - 0.98, 0.11, 0.09, FRAME_COLOR);
  band(ground - 0.55, 0.25, 0.62, new Color(board).getHex());
  band(ground - 0.2, 0.4, 0.12, style.stone);
  if (length > 0.7)
    frame.part('part', [length / 2, (ground - 0.48) / 2, 0.06], [0.07, ground - 1.4, 0.12], FRAME_COLOR);
}

function drawCornerWindows({ frame, style, floors, windowUp, windowHeight }: FacadeSite): void {
  const width = Math.min(style.windowWidth, Math.max(0.72, frame.length * 0.72));
  const size = [width, windowHeight, 1] as const;
  for (let floor = 0; floor < floors; floor++) {
    const up = windowUp(floor);
    frame.part('pane', [0, up, 0.09], size, 0xd4d8da);
    for (const kind of ['frame', 'frameFar']) frame.part(kind, [0, up, 0.065], size, style.stone);
    frame.part('sash', [0, up, 0.065], size, style.sash ?? 0xffffff);
  }
}
