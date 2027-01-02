import type { MeshStandardMaterial } from 'three';
import type { Position } from '../../../shared/geometry';
import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import { paintTexture } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import { drawMast, turnOf, type StreetSite } from './street-site';

type Content = BlumenbergplatzContent;
type Board = Content['signposts'][number]['boards'][number];

const BOARD_PX = [512, 128] as const;
const ARROW_TURNS: Record<Board['arrow'], number> = { left: -Math.PI / 2, right: Math.PI / 2, ahead: 0 };
const POST = { radius: 0.085, color: 0x5f6568, above: 0.2, gap: 0.06, out: 0.12, back: 0.09 };
const STREET_SIGN = { height: 2.7, radius: 0.035, half: 0.75, bottom: 2.35, top: 2.6, out: 0.06 };

/** Arrow pointing up, drawn around its middle */
function paintArrow(context: CanvasRenderingContext2D, x: number, turn: number): void {
  context.save();
  context.translate(x, 64);
  context.rotate(turn);
  context.beginPath();
  context.moveTo(-9, 38);
  context.lineTo(-9, -8);
  context.lineTo(-26, -8);
  context.lineTo(0, -40);
  context.lineTo(26, -8);
  context.lineTo(9, -8);
  context.lineTo(9, 38);
  context.fill();
  context.restore();
}

/** Board of a signpost with one or two lines and an arrow */
const createBoard = ({ lines, ground, ink, arrow }: Board): MeshStandardMaterial =>
  createPlacedSurface(
    paintTexture(...BOARD_PX, (context, fill) => {
      fill(0, 0, 512, 128, ink);
      fill(5, 5, 502, 118, ground);
      context.fillStyle = ink;
      context.font = 'bold 58px Arial';
      context.textBaseline = 'middle';
      const isLeft = arrow === 'left';
      context.textAlign = 'left';
      lines.forEach((line, i) => {
        context.fillText(line, isLeft ? 96 : 26, lines.length > 1 ? 36 + i * 56 : 66, 390);
      });
      paintArrow(context, isLeft ? 44 : 464, ARROW_TURNS[arrow]);
    }),
  );

/** Grey mast with boards one below the other */
function drawSignpost(
  site: StreetSite,
  { at, facing, height, width, shift = 0, boards }: Content['signposts'][number],
): void {
  const [x, z] = at;
  const [facingX, facingZ] = facing;
  const y = drawMast(site, at, { height: height + POST.above, radius: POST.radius, color: POST.color });
  const [rightX, rightZ] = [facingZ, -facingX];
  boards.forEach((board, i) => {
    const boardHeight = width / 4;
    const bottom = y + height - (i + 1) * (boardHeight + POST.gap);
    const point = (along: number, up: number, out = POST.out): Position => [
      x + rightX * (along + shift) + facingX * out,
      bottom + up,
      z + rightZ * (along + shift) + facingZ * out,
    ];
    site.batch.quad(createBoard(board), [
      point(-width / 2, 0),
      point(width / 2, 0),
      point(width / 2, boardHeight),
      point(-width / 2, boardHeight),
    ]);
    site.body
      .moveTo(
        [
          x + rightX * shift + facingX * POST.back,
          bottom + boardHeight / 2,
          z + rightZ * shift + facingZ * POST.back,
        ],
        turnOf(facing),
      )
      .add('cube', 0x8b9093, [0, 0, 0], { size: [width, boardHeight, 0.04] });
  });
}

/** Blue street names on both sides of a thin mast */
function drawStreetSign(
  site: StreetSite,
  material: MeshStandardMaterial,
  { at, facing }: Content['streetSigns']['signs'][number],
): void {
  const [x, z] = at;
  const [facingX, facingZ] = facing;
  const y = drawMast(site, at, { height: STREET_SIGN.height, radius: STREET_SIGN.radius });
  for (const side of [-1, 1]) {
    const point = (along: number, up: number): Position => [
      x + (facingZ * along + facingX * STREET_SIGN.out) * side,
      y + up,
      z + (facingZ * STREET_SIGN.out - facingX * along) * side,
    ];
    const { half, bottom, top } = STREET_SIGN;
    site.batch.quad(material, [
      point(-half, bottom),
      point(half, bottom),
      point(half, top),
      point(-half, top),
    ]);
  }
}

export function drawSignposts(site: StreetSite, { signposts, streetSigns }: Content): void {
  for (const signpost of signposts) drawSignpost(site, signpost);
  for (const sign of streetSigns.signs)
    drawStreetSign(site, site.tools.kit.signs.get(sign.text, streetSigns.color, streetSigns.textColor), sign);
}
