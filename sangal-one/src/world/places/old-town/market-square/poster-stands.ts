import type { PostersContent } from '../../../../content/schemas/posters';
import type { Position } from '../../../../shared/geometry';
import {
  createPosterSheet,
  type PosterArea,
  type PosterSheet,
} from '../../../city/furniture/poster-pictures';
import type { MarketSite } from './market-site';

const PLACE = 'bohl';
const DARK_GREEN = 0x23453c;
const COLUMN = { radius: 0.62, top: 2.75, posterFrom: 0.72, posterWidth: 1.18, posterHeight: 1.69 } as const;
/** Flat pieces that follow the curve of the column, per poster */
const PIECES = 8;
const PANEL = { width: 0.98, height: 1.4, middle: 1.32, thickness: 0.2 } as const;

/** One flat piece of a poster between two upright edges; `from` and `to` are shares of its width */
function drawPiece(
  site: MarketSite,
  { material }: PosterSheet,
  [left, bottom, right, top]: PosterArea,
  piece: { start: Position; end: Position; height: number; from: number; to: number },
): void {
  const { start, end, height } = piece;
  const lift = ([x, y, z]: Position): Position => [x, y + height, z];
  const near = left + (right - left) * piece.from;
  const far = left + (right - left) * piece.to;
  site.batch.triangle(material, [start, end, lift(end)], [near, bottom, far, bottom, far, top]);
  site.batch.triangle(material, [start, lift(end), lift(start)], [near, bottom, far, top, near, top]);
}

/** Round column with three posters */
function drawColumn(
  site: MarketSite,
  sheet: PosterSheet,
  { at: [x, z], posters }: PostersContent['columns'][number],
): void {
  const ground = site.tools.groundAt(x, z);
  const { cylinder } = site.bodies;
  const part = (middle: number, width: number, height: number, color: number): void => {
    site.lumps.add(
      PLACE,
      cylinder,
      [
        [x, ground + middle, z],
        [width, height, width],
      ],
      color,
    );
  };
  const width = COLUMN.radius * 2;
  part(0.25, width + 0.16, 0.5, DARK_GREEN);
  part(COLUMN.top / 2, width - 0.03, COLUMN.top, 0xcfcabb);
  part(COLUMN.top + 0.07, width + 0.3, 0.14, DARK_GREEN);
  part(COLUMN.top + 0.24, width - 0.2, 0.2, DARK_GREEN);
  part(COLUMN.top + 0.4, 0.3, 0.14, 0xd8b04a);
  const spread = COLUMN.posterWidth / COLUMN.radius;
  posters.forEach((id, i) => {
    const first = (i * 2 * Math.PI) / posters.length - spread / 2;
    const at = (share: number): Position => {
      const angle = first + share * spread;
      return [
        x + Math.sin(angle) * COLUMN.radius,
        ground + COLUMN.posterFrom,
        z + Math.cos(angle) * COLUMN.radius,
      ];
    };
    for (let piece = 0; piece < PIECES; piece++) {
      const [from, to] = [piece / PIECES, (piece + 1) / PIECES];
      drawPiece(site, sheet, sheet.areaOf(id), {
        start: at(from),
        end: at(to),
        height: COLUMN.posterHeight,
        from,
        to,
      });
    }
  });
  site.tools.addObstacle({ x, z }, COLUMN.radius + 0.1);
}

/** Upright panel at a stop with a poster on both sides */
function drawPanel(
  site: MarketSite,
  sheet: PosterSheet,
  { at: [x, z, turn], posters }: PostersContent['panels'][number],
): void {
  const ground = site.tools.groundAt(x, z);
  const { cube } = site.tools.shapes;
  const body = (middle: number, size: Position, color: number): void => {
    site.lumps.add(PLACE, cube, [[x, ground + middle, z], size], color, [turn]);
  };
  body(1.25, [1.25, 2.1, 0.16], 0x3a4044);
  body(1.3, [1.05, 1.8, PANEL.thickness], 0xdfe3da);
  const [east, south] = [Math.cos(turn), -Math.sin(turn)];
  posters.forEach((id, i) => {
    const side = i ? -1 : 1;
    const out = side * (PANEL.thickness / 2 + 0.006);
    const at = (along: number): Position => [
      x + east * along * side + Math.sin(turn) * out,
      ground + PANEL.middle - PANEL.height / 2,
      z + south * along * side + Math.cos(turn) * out,
    ];
    drawPiece(site, sheet, sheet.areaOf(id), {
      start: at(-PANEL.width / 2),
      end: at(PANEL.width / 2),
      height: PANEL.height,
      from: 0,
      to: 1,
    });
  });
  site.tools.addObstacle({ x, z }, 0.35);
}

/** The poster columns and panels of the market square */
export function drawPosterStands(site: MarketSite, content: PostersContent): void {
  const sheet = createPosterSheet(content);
  for (const column of content.columns) drawColumn(site, sheet, column);
  for (const panel of content.panels) drawPanel(site, sheet, panel);
}
