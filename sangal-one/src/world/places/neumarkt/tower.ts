import type { Span } from '../../building-kit/masonry/wall-surface';
import { colorNumber } from '../../building-kit/wall-frame';
import { Front, type BuildingSite } from './front';
import type { NeumarktWall } from './walls';

/** The glass lies this far behind the panels */
const GLASS_M = 0.16;
/** Shares of a floor that the panels take below and above the windows */
const BELOW_WINDOW = 0.24;
const ABOVE_WINDOW = 0.14;
const LINE_M = 0.05;
const FIN_M = 0.09;
const CORNER_M = 0.14;
const BLIND = 0x8d9a9c;
const BLIND_SHARE = 0.14;
const LIGHT_SHARE = 0.12;
const LIGHT_GLASS = 0xf3f6f4;
const DARK_FRAME_M = 0.07;

/** Closed strips between the rows of windows, from the bottom to the top */
function stripsOf(bottom: number, top: number, floors: number): Span[] {
  const height = (top - bottom) / floors;
  return Array.from({ length: floors + 1 }, (_, floor): Span => [
    Math.max(bottom, bottom + (floor - ABOVE_WINDOW) * height),
    Math.min(top, bottom + (floor + BELOW_WINDOW) * height),
  ]);
}

function drawStrip(front: Front, strip: Span): void {
  const { mason, site } = front;
  mason.face(front.spanAt(0), strip, 0);
  for (const edge of strip) mason.ledge(front.spanAt(0), edge, [-GLASS_M, 0]);
  const height = strip[1] - strip[0];
  const lines = mason.with(site.materials.line);
  if (site.facade.hasFins)
    for (const share of [0.12, 0.72]) {
      const up = strip[0] + share * height;
      lines.face(front.spanAt(0.02), [up, up + LINE_M], 0.02);
    }
}

/** Glass of one row. The sky lies on it in slightly different tones, some blinds are closed. */
function drawWindows(front: Front, [bottom, top]: Span, count: number): void {
  const { mason, near, site } = front;
  const axis = front.length / count;
  const [middle, height] = [(bottom + top) / 2, top - bottom];
  const glass = colorNumber(site.facade.glassColor);
  for (let i = 0; i < count; i++) {
    const along = (i + 0.5) * axis;
    const chance = site.random();
    const isBlind = chance < BLIND_SHARE;
    const isLight = chance > 1 - LIGHT_SHARE;
    const color = isBlind ? BLIND : isLight ? LIGHT_GLASS : glass;
    mason.part(isBlind ? 'curtain' : 'pane', [along, middle, -GLASS_M], [axis, height, 1], color);
  }
  for (const edge of [bottom + DARK_FRAME_M / 2, top - DARK_FRAME_M / 2])
    near.part(
      'trim',
      [front.length / 2, edge, -GLASS_M + 0.06],
      [front.length, DARK_FRAME_M, 0.06],
      colorNumber(site.facade.frameColor),
    );
}

/** Posts through all floors, with a light fin where the building has them */
function drawPosts(front: Front, [bottom, top]: Span, count: number): void {
  const { mason, site } = front;
  const { postWidth, hasFins } = site.facade;
  const axis = front.length / count;
  const posts = mason.with(site.materials.post);
  for (const corner of [
    [0, CORNER_M],
    [front.length - CORNER_M, front.length],
  ] as const)
    posts.block({ along: front.cut(corner, 0), up: [bottom, top], out: [-GLASS_M, 0.01] });
  for (let i = 1; i < count; i++) {
    const along = i * axis;
    const width: Span = [along - postWidth / 2, along + postWidth / 2];
    posts.block({ along: width, up: [bottom, top], out: [-GLASS_M, -0.01] });
  }
  if (!hasFins) return;
  for (let i = 0; i <= count; i++)
    front.bar([i * axis - LINE_M / 2, i * axis + LINE_M / 2], [bottom, top], [-0.02, FIN_M]);
}

/** Storeys with offices above the shops: strips of glass panels, windows behind them */
export function drawTowerWall(site: BuildingSite, wall: NeumarktWall, bottom: number): void {
  const front = new Front(site, wall);
  const { floors, axis } = site.facade;
  const count = Math.max(1, Math.round(wall.length / axis));
  const strips = stripsOf(bottom, wall.eaves, floors);
  for (const [index, strip] of strips.entries()) {
    drawStrip(front, strip);
    const next = strips[index + 1];
    if (next) drawWindows(front, [strip[1], next[0]], count);
  }
  drawPosts(front, [bottom, wall.eaves], count);
  front.bar(front.spanAt(0.12), [wall.eaves - 0.08, wall.eaves + 0.14], [-0.2, 0.12]);
}
