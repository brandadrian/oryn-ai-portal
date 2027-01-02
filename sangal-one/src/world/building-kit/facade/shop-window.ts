import { Color, type Material } from 'three';
import { createRandomFor } from '../../../shared/random';
import { drawPosterFace, POSTER_HEIGHT } from '../poster-pictures';
import type { Span } from '../wall-frame';
import { pickOne, STONE_COLORS } from '../house-style';
import { drawWall, type FacadeSite } from './facade-site';
import { drawOwnAwning, drawShopAwning } from './shop-awnings';
import { displayKind, INVENTED_DISPLAYS, type ShopSite } from './shop-site';

const BAY_M = 3.3;
const BOARD_COLOR = '#34383a';
const BRACKET_COLOR = 0x26282a;
const HANDLE_COLOR = 0xcbb886;
const FRAME_COLORS = [0x2b2a28, 0x4b3a2b, 0x36423c, 0x5b5348];
/** Posters in the shop windows: how many windows have one, its width and its distance from the wall */
const POSTER = { share: 0.3, width: 0.52, out: 0.04 } as const;
/** Distance of the letters from the wall */
const LETTERS_OUT_M = 0.256;

/** Ground floor with shop windows, door, sign and awning. */
export function drawShopFront(site: FacadeSite): void {
  const shop = planShop(site);
  const { names, style } = shop;
  drawWall(site, style.base ?? site.kit.materials.stoneWall, [0, site.ground]);
  drawPiers(shop);
  drawBays(shop);
  drawBoard(shop);
  if (names) {
    drawOwnAwning(shop, names);
    return;
  }
  if (style.random() < 0.4) drawShopAwning(shop);
  if (style.random() < 0.35) drawHangingBoard(shop);
}

/** Takes all random numbers in a fixed order, also those that a known shop does not need. */
function planShop(site: FacadeSite): ShopSite {
  const { frame, kit, style, wall, ground, sign } = site;
  const { random } = style;
  const { length } = frame;
  const bays = Math.max(1, Math.round(length / BAY_M));
  const inventedPier = pickOne(STONE_COLORS, random);
  const trade = sign ? { name: sign.text, color: sign.color } : pickOne(kit.shops.trades, random);
  const names = (wall.isAtStreet ? style.shops : undefined) ?? undefined;
  const invented = pickOne(INVENTED_DISPLAYS, random);
  return {
    ...site,
    length,
    bays,
    step: length / bays,
    displays: names ? names.map((_, index) => displayKind(kit, style, index)) : [invented],
    doorBay: Math.floor(random() * bays),
    frameColor: pickOne(FRAME_COLORS, random),
    glassTop: ground - 0.98,
    pier: style.isOwn ? style.stone : inventedPier,
    board: names ? (style.signColor ?? BOARD_COLOR) : trade.color,
    trade: trade.name,
    names,
  };
}

function drawPiers({ frame, length, ground, bays, step, pier }: ShopSite): void {
  for (let j = 0; j <= bays; j++) {
    const along = Math.max(-length / 2 + 0.24, Math.min(length / 2 - 0.24, j * step - length / 2));
    frame.part('part', [along, ground / 2 - 0.4, 0.1], [j % bays ? 0.42 : 0.48, ground, 0.24], pier);
  }
}

function drawBays(shop: ShopSite): void {
  const { bays, displays, kit } = shop;
  for (let j = 0; j < bays; j++) {
    const kind = displays[Math.floor((j * displays.length) / bays)] ?? 0;
    drawBay(shop, j, kit.materials.shopWindows[kind] ?? kit.materials.pane);
  }
}

function drawBay(shop: ShopSite, bay: number, display: Material): void {
  const { frame, length, step, glassTop: top, pier, frameColor } = shop;
  const middle = (bay + 0.5) * step - length / 2;
  const width = step - 0.5;
  const isDoor = bay === shop.doorBay;
  const low = isDoor ? 0.06 : 0.5;
  const picture = [Math.max(0.5, width / 3.2), 1] as const;
  frame.face(display, [middle - width / 2, middle + width / 2], [low, top], 0.03, picture);
  if (!isDoor) {
    frame.part('part', [middle, 0.05, 0.07], [width, 0.9, 0.14], pier);
    drawWindowPoster(shop, [middle, width], [low, top]);
  }
  frame.part('part', [middle, top, 0.06], [width, 0.09, 0.1], frameColor);
  frame.part('part', [middle, low + 0.03, 0.06], [width, 0.06, 0.1], frameColor);
  for (const post of isDoor ? [-0.5, -0.17, 0.17, 0.5] : [-0.5, 0, 0.5])
    frame.part('part', [middle + post * width, (low + top) / 2, 0.06], [0.07, top - low, 0.1], frameColor);
  if (isDoor) frame.part('part', [middle + 0.1 * width, 1.1, 0.12], [0.04, 0.5, 0.05], HANDLE_COLOR);
}

/** Some windows have a poster inside. They do not take numbers from the sequence that all facades share. */
function drawWindowPoster({ frame, kit }: ShopSite, [middle, width]: Span, [low, top]: Span): void {
  const { shopWindows } = kit.posters;
  const [x, y, z] = frame.at(middle, low);
  const random = createRandomFor(x * 97 + z * 89);
  const poster = pickOne(shopWindows, random);
  if (!poster || random() > POSTER.share || width < POSTER.width * 2.6 || top - low < 1.1) return;
  const [posterX, , posterZ] = frame.at(middle + (random() < 0.5 ? -0.25 : 0.25) * width, low);
  drawPosterFace(frame.batch, kit.posters, poster, {
    at: [posterX, y + 0.14 + (POSTER.width * POSTER_HEIGHT) / 2, posterZ],
    turn: frame.turn,
    width: POSTER.width,
    out: POSTER.out,
  });
}

function drawBoard(shop: ShopSite): void {
  const { frame, kit, sign, length, ground, pier, board, trade, names } = shop;
  const up = ground - 0.55;
  frame.part('part', [0, up, 0.14], [length - 0.1, 0.62, 0.22], new Color(board).getHex());
  frame.part('part', [0, ground - 0.2, 0.2], [length + 0.06, 0.12, 0.4], pier);
  if (names) {
    drawNames(shop, names, up);
    return;
  }
  const half = Math.min(length * 0.8, sign ? 5.2 : 3.2) / 2;
  const letters = kit.signs.get(trade, board, sign?.textColor);
  frame.face(letters, [-half, half], [up - 0.28, up + 0.28], LETTERS_OUT_M);
}

/** All shops side by side on the main front, only the first one on the other sides. */
function drawNames(
  { frame, kit, style, wall, board, length }: ShopSite,
  names: readonly string[],
  up: number,
) {
  const showsAll = Boolean(wall.isMain) || Boolean(style.isOwn);
  if (!wall.isMain && length <= 5) return;
  const shown = showsAll ? names : names.slice(0, 1);
  const count = showsAll ? names.length : 1;
  for (const [index, name] of shown.entries()) {
    const middle = ((index + 0.5) * length) / count - length / 2;
    const width = Math.min((length / count) * 0.86, 4.4);
    const letters = kit.signs.get(name, board, style.signText);
    frame.face(letters, [middle - width / 2, middle + width / 2], [up - 0.28, up + 0.28], LETTERS_OUT_M);
  }
}

function drawHangingBoard({ frame, length, ground, board }: ShopSite): void {
  const along = length / 2 - 0.5;
  frame.part('part', [along, ground + 1, 0.55], [0.07, 0.75, 0.75], new Color(board).getHex());
  frame.part('part', [along, ground + 1.44, 0.45], [0.05, 0.05, 0.95], BRACKET_COLOR);
}
