import type { BuildingKit } from '../building-kit';
import { ARCH_M } from '../part-catalog';
import { drawPicture, drawWallPicture } from '../picture-area';
import type { SignSheet, SignText } from '../sign-sheet';
import { colorNumber, type Span, type WallFrame } from '../wall-frame';
import { GoodsDisplay } from './goods-display';
import { divideFront, planBays, type Bay, type Shop, type ShopFront, type ShopPart } from './shop-front';

// Distances in metres from the wall. The front covers the plain ground floor of the facade kit
const FRONT_OUT = 0.24;
const GLASS_OUT = FRONT_OUT + 0.01;
const FRAME_OUT = FRONT_OUT + 0.07;
const BOARD_OUT = FRONT_OUT + 0.1;
const FRAME_M = 0.07;
const BOARD_M = 0.56;
const LETTERS_M = 0.46;
const DOOR_SILL_M = 0.06;
const AWNING_REACH_M = 1.35;
const AWNING_DROP_M = 0.5;
/** The round part of an arch takes half its width of the height */
const ARCH_ROUND_SHARE = 0.5 / ARCH_M.height;
const HANDLE_COLOR = '#cbb886';
const METAL_COLOR = '#2a2c2e';
const PLINTH_COLOR = '#8a857b';
const ARCH_GLASS_COLOR = 0x9fb0b4;

/** Draws ground floors with shops that are described in the content of a year. */
export class ShopFrontBuilder {
  readonly goods = new GoodsDisplay();
  readonly #kit: BuildingKit;

  constructor(kit: BuildingKit) {
    this.#kit = kit;
  }

  /** `isMain` is false for the narrow sides of a house: they get windows and names, but no doors. */
  draw(frame: WallFrame, front: ShopFront, sheet: SignSheet, isMain = true): void {
    const { length } = frame;
    const { height, wallColor, plinthHeight } = front;
    const parts = divideFront(front.shops, length);
    frame.block([0, height / 2, FRONT_OUT], [length, height, FRONT_OUT], wallColor);
    frame.block([0, height, FRONT_OUT + 0.16], [length + 0.1, 0.12, 0.4], wallColor);
    frame.block(
      [0, plinthHeight / 2 - 0.3, FRONT_OUT + 0.05],
      [length, plinthHeight + 0.5, 0.06],
      front.plinthColor ?? PLINTH_COLOR,
    );
    for (const bay of planBays(front, parts, length, isMain)) {
      if (front.style === 'arches') this.#drawArch(frame, bay, front);
      else this.#drawWindow(frame, bay, front);
    }
    for (const part of parts) this.#drawSigns(frame, front, sheet, { ...part, isMain });
  }

  #drawWindow(frame: WallFrame, { middle, width, isDoor, goods }: Bay, front: ShopFront): void {
    const bottom = isDoor ? DOOR_SILL_M : front.plinthHeight;
    const top = front.height - BOARD_M - 0.2;
    const [up, height] = [(bottom + top) / 2, top - bottom];
    const { frameColor } = front;
    drawWallPicture(frame, this.goods.pictureOf(goods), [middle, up, GLASS_OUT], [width, height]);
    for (const bar of [bottom + FRAME_M / 2, top])
      frame.block([middle, bar, FRAME_OUT], [width + FRAME_M, FRAME_M, 0.08], frameColor);
    const posts = isDoor ? [-0.5, -0.2, 0.2, 0.5] : width > 2.3 ? [-0.5, 0, 0.5] : [-0.5, 0.5];
    for (const post of posts)
      frame.block([middle + post * width, up, FRAME_OUT], [FRAME_M, height, 0.08], frameColor);
    if (isDoor) drawHandle(frame, middle, width);
  }

  /** The round part above is plain glass, the goods stand below it. */
  #drawArch(frame: WallFrame, bay: Bay, front: ShopFront): void {
    const { middle, isDoor, goods } = bay;
    const width = bay.width * 0.86;
    const bottom = isDoor ? DOOR_SILL_M : front.plinthHeight;
    const top = front.height - 0.35;
    const [up, height] = [(bottom + top) / 2, top - bottom];
    const spring = top - height * ARCH_ROUND_SHARE;
    const size = [width, height / ARCH_M.height, 1] as const;
    frame.part('arch', [middle, up, GLASS_OUT], size, ARCH_GLASS_COLOR);
    frame.part('ring', [middle, up, FRONT_OUT - 0.03], size, colorNumber(front.archColor ?? front.wallColor));
    drawWallPicture(
      frame,
      this.goods.pictureOf(goods),
      [middle, (bottom + spring) / 2, GLASS_OUT + 0.01],
      [width, spring - bottom],
    );
    frame.block([middle, spring, FRAME_OUT], [width, FRAME_M, 0.08], front.frameColor);
    frame.block([middle, up, FRAME_OUT], [FRAME_M, height, 0.08], front.frameColor);
    if (isDoor) drawHandle(frame, middle, width);
  }

  #drawSigns(
    frame: WallFrame,
    { style, height }: ShopFront,
    sheet: SignSheet,
    { shop, left, right, isMain }: ShopPart & { isMain: boolean },
  ): void {
    const up = height - 0.14 - BOARD_M / 2;
    const [middle, width] = [(left + right) / 2, right - left];
    if (style !== 'arches')
      frame.block([middle, up, BOARD_OUT], [width - 0.12, BOARD_M, 0.1], shop.signColor);
    if (shop.sign) drawLetters(frame, sheet, shop, { middle, up, width });
    if (shop.awningColor)
      this.#drawAwning(frame, [left + 0.25, right - 0.25], height - BOARD_M - 0.16, shop.awningColor);
    if (isMain && shop.hangingSign) {
      const along = shop.hangingAt === 'right' ? right - 0.4 : left + 0.4;
      drawHangingSign(frame, sheet, shop.hangingSign, [along, height + 0.1]);
    }
  }

  #drawAwning(frame: WallFrame, span: Span, top: number, color: string): void {
    const inner = FRONT_OUT + 0.12;
    const outer = inner + AWNING_REACH_M;
    const bottom = top - AWNING_DROP_M;
    const [left, right] = span;
    frame.slope(this.#kit.awning(colorNumber(color)), span, [bottom, outer], [top, inner]);
    frame.block([(left + right) / 2, bottom - 0.11, outer + 0.02], [right - left, 0.24, 0.03], color);
  }
}

function drawHandle(frame: WallFrame, middle: number, width: number): void {
  frame.block([middle + 0.12 * width, 1.1, FRAME_OUT + 0.05], [0.04, 0.5, 0.05], HANDLE_COLOR, 'trim');
}

/** Width in metres that suits a text of this length. */
const signWidth = (text: string, limit: number): number => Math.min(limit, Math.max(1.2, text.length * 0.34));

/** Letters on the board above the windows */
export function drawLetters(
  frame: WallFrame,
  sheet: SignSheet,
  { sign, signColor, textColor, font }: Shop,
  { middle, up, width }: { middle: number; up: number; width: number },
): void {
  const textWidth = signWidth(sign, width * 0.84);
  const size = [textWidth, LETTERS_M] as const;
  const area = sheet.addText({
    text: sign,
    color: signColor,
    textColor,
    font,
    width: textWidth,
    height: LETTERS_M,
  });
  drawWallPicture(frame, { material: sheet.material, area }, [middle, up, BOARD_OUT + 0.012], size);
}

/** Board at a right angle to the wall, readable from both sides. */
export function drawHangingSign(
  frame: WallFrame,
  sheet: SignSheet,
  sign: SignText & { color: string },
  [along, up]: readonly [along: number, up: number],
): void {
  const near = FRONT_OUT + 0.18;
  const far = near + sign.width;
  const picture = { material: sheet.material, area: sheet.addText(sign) };
  const [bottom, top] = [up - sign.height / 2, up + sign.height / 2];
  frame.block([along, up, far], [0.07, sign.height, sign.width], sign.color);
  frame.block([along, top + 0.06, far - 0.1], [0.04, 0.04, far - 0.1], METAL_COLOR, 'trim');
  for (const side of [-1, 1]) {
    const [from, to] = side > 0 ? [far, near] : [near, far];
    const beside = along + side * 0.04;
    drawPicture(frame.batch, picture, [
      frame.at(beside, bottom, from),
      frame.at(beside, bottom, to),
      frame.at(beside, top, to),
      frame.at(beside, top, from),
    ]);
  }
}
