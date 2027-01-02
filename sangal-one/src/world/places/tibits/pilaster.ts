import type { HouseDrawing } from './house-drawing';
import type { Mason } from '../../building-kit/masonry/mason';
import type { Span } from '../../building-kit/masonry/wall-surface';

const OUT_M = 0.12;
const FLUTE_DEPTH_M = 0.08;
/** Straight pieces that make one hollow flute */
const FLUTE_PIECES = 4;
const FLUTE_M = 0.38;
const ORNAMENT = { share: 0.3, rows: 3, rise: 0.035 };
const CAP_M = 0.16;

/** Flat hollows side by side from the foot of the pilaster to its ornament */
function drawFlutes(mason: Mason, [left, right]: Span, up: Span, flutes: number): void {
  const width = (right - left) / (flutes * FLUTE_PIECES);
  const outAt = (edge: number): number =>
    OUT_M - FLUTE_DEPTH_M * Math.sin(((edge % FLUTE_PIECES) / FLUTE_PIECES) * Math.PI);
  for (let edge = 0; edge < flutes * FLUTE_PIECES; edge++)
    mason.face([left + edge * width, left + (edge + 1) * width], up, outAt(edge), outAt(edge + 1));
}

/** Pilaster of the ground floor: flutes, three rows of pointed stones and a flat cap */
export function drawPilaster(house: HouseDrawing, mason: Mason, along: Span, [bottom, top]: Span): void {
  const [left, right] = along;
  const flutes = Math.max(1, Math.round((right - left) / FLUTE_M));
  const ornament = top - (top - bottom) * ORNAMENT.share;
  drawFlutes(mason, along, [bottom, ornament], flutes);
  mason.face(along, [ornament, top], OUT_M);
  for (const end of along) mason.cheek(end, [bottom, top], [0, OUT_M]);
  mason.ledge(along, ornament, [OUT_M - FLUTE_DEPTH_M, OUT_M]);
  mason.block({ along: [left - 0.04, right + 0.04], up: [top, top + CAP_M], out: [0, OUT_M + 0.06] });
  const near = mason.with(house.materials.stone, house.near);
  const [width, height] = [(right - left) / flutes, (top - ornament) / ORNAMENT.rows];
  for (let flute = 0; flute < flutes; flute++)
    for (let row = 0; row < ORNAMENT.rows; row++)
      near.lozenge(
        [left + (flute + 0.5) * width, ornament + (row + 0.5) * height, OUT_M],
        [width * 0.5, height * 0.8],
        ORNAMENT.rise,
      );
}
