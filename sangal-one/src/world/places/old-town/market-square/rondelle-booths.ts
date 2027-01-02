import { Color } from 'three';
import { MarketFace } from './market-face';
import { ARIAL, drawSign, type PhotoKit } from './photo-kit';
import { drawFaceAwning } from './photo-trim';
import { PAVILION, ringCorner } from './rondelle-roof';

const DARK = 0x3b4145;
const GRILLE = 0x8f9698;
const DARK_BOARD = '#1b1b1d';
const BURGER_RED = '#ea4b3c';
const BREAD = [0xc98a44, 0xb8742f, 0xdaa560] as const;

interface Booth {
  name: string;
  /** Picture in the shop window */
  look: number;
  board: string;
  ink: string;
  awning: string;
}

const NIL: Booth = { name: 'NIL IMBISS', look: 3, board: '#7a5a22', ink: '#f6e7bd', awning: '#e9dcc0' };
const FIN: Booth = { name: 'FIN JANG', look: 3, board: '#8c1d22', ink: '#f7e3b0', awning: '#b8322c' };
const FLATTIES: Booth = { name: 'FLATTIES', look: 3, board: DARK_BOARD, ink: BURGER_RED, awning: '' };
const KIOSK: Booth = { name: 'k kiosk', look: 0, board: '#1e4fa0', ink: '#ffffff', awning: '#f2c230' };
const BAKERY: Booth = { name: 'SCHWYTER', look: 2, board: '', ink: '', awning: '#f1ece0' };
const BOOTHS: (Booth | undefined)[] = [NIL, FIN, FIN, KIOSK, BAKERY, FLATTIES, FLATTIES, undefined, NIL];

/** Posts, lintels and the slanting brackets above each booth */
function drawFrame(face: MarketFace): void {
  const { length, site } = face;
  const { cylinder } = site.bodies;
  const { cube } = site.tools.shapes;
  face.lump(cylinder, [-length / 2, 1.2, 0], [0.13, 2.9, 0.13], DARK);
  face.lump(cube, [0, 2.4, 0], [length, 0.13, 0.16], DARK);
  face.lump(cube, [0, 3.13, 0.02], [length, 0.12, 0.18], DARK);
  face.lump(cube, [0, -0.25, -0.06], [length, 0.9, 0.16], 0x8b8a84);
  for (const side of [-1 / 6, 1 / 6]) face.lump(cube, [side * length, 2.76, 0], [0.12, 0.66, 0.1], DARK);
  for (const third of [-1, 0, 1])
    for (const side of [-1, 1])
      for (const up of [2.47, 3.06])
        face.lump(cube, [(third * length) / 3 + side * (length / 6 - 0.14), up, 0], [0.2, 0.12, 0.08], DARK, [
          side * (up > 2.7 ? -0.7 : 0.7),
        ]);
}

/** Closed folding gate */
function drawClosed(face: MarketFace): void {
  const { cube } = face.site.tools.shapes;
  const { length } = face;
  face.lump(cube, [0, 1.1, -0.5], [length - 0.55, 2.4, 0.06], 0x34393c);
  for (let j = -9; j < 10; j++)
    for (const side of [-1, 1])
      face.lump(cube, [j * 0.19, 1.15, 0.02 + side * 0.015], [0.025, 2.3, 0.02], GRILLE, [side * 0.085]);
  for (const up of [0.1, 1.2, 2.25]) face.lump(cube, [0, up, 0.03], [length - 0.2, 0.05, 0.05], GRILLE);
}

function drawCounter(face: MarketFace, { look, board }: Booth): void {
  const { shopWindows } = face.site.tools.kit.materials;
  const { cube } = face.site.tools.shapes;
  const { length } = face;
  const isDark = board === DARK_BOARD;
  const opening = length - 0.55;
  const panel = look === 2 ? 0xdfe2e0 : isDark ? 0x232426 : 0xd3d6d4;
  face.lump(cube, [0, 0.5, -0.05], [length - 0.14, 1, 0.12], panel);
  for (let j = 0; j < 19; j++)
    face.lump(
      cube,
      [(j / 18 - 0.5) * (length - 0.3), 0.5, 0.02],
      [0.05, 0.94, 0.04],
      isDark ? 0x2f3134 : 0xb4b9b9,
    );
  face.lump(cube, [0, 1.04, -0.02], [length - 0.1, 0.07, 0.62], look === 2 ? 0xb58a4e : 0xa9adab);
  const glass = shopWindows[look];
  if (glass) face.quad(glass, [-opening / 2, opening / 2], [1.05, 2.36], -0.42, [length / 3.2, 0.8]);
  for (const side of [-1, 1])
    face.lump(cube, [side * (length / 2 - 0.16), 1.7, -0.22], [0.12, 1.35, 0.42], 0xdcdedb);
}

/** Bread behind glass */
function drawBakery(kit: PhotoKit, face: MarketFace): void {
  const { ball } = face.site.tools.shapes;
  const opening = face.length - 0.55;
  face.quad(face.site.glass.clear, [-opening / 2, opening / 2], [1.08, 1.5], 0.2, [1, 1]);
  for (let j = 0; j < 16; j++)
    face.lump(
      ball,
      [(j / 15 - 0.5) * opening * 0.94, 1.2 + 0.12 * (j % 2), 0.02 + 0.1 * ((j % 3) - 1)],
      [0.24, 0.16, 0.18],
      BREAD[j % 3] ?? BREAD[0],
    );
  drawSign(
    kit,
    face,
    { text: 'SCHWYTER', color: '#ffffff', font: 'bold 60px Arial', board: '#b9652a' },
    [0, 2.14, 0.06],
    0.46,
  );
}

function drawName(kit: PhotoKit, face: MarketFace, { name, board, ink }: Booth): void {
  const { ball, cube } = face.site.tools.shapes;
  face.lump(cube, [0, 2.77, 0.09], [face.length - 0.1, 0.72, 0.06], new Color(board).getHex());
  if (ink !== BURGER_RED) {
    drawSign(kit, face, { text: name, color: ink }, [0, 2.78, 0.13], 0.8);
    return;
  }
  drawSign(kit, face, { text: name, color: ink, font: 'bold italic 62px Arial' }, [0.35, 2.78, 0.13], 0.78);
  face.lump(ball, [-1.35, 2.78, 0.13], [0.44, 0.48, 0.06], 0xf0c9a4);
  face.lump(ball, [-1.35, 2.96, 0.15], [0.5, 0.2, 0.1], 0xea4b3c);
}

function drawBooth(kit: PhotoKit, face: MarketFace, booth: Booth): void {
  drawCounter(face, booth);
  if (booth.look === 2) drawBakery(kit, face);
  if (booth.board) drawName(kit, face, booth);
  const { length } = face;
  if (booth.awning)
    drawFaceAwning(
      kit,
      face,
      { left: -length / 2 + 0.2, right: length / 2 - 0.2, top: 2.34, bottom: 2.02, out: 1.05 },
      [booth.awning, booth.board ? booth.awning : '#ffffff'],
    );
  else
    drawSign(
      kit,
      face,
      { text: 'FLATTIES  SMASH BURGER', color: booth.ink, font: ARIAL, board: DARK_BOARD },
      [0, 2.2, -0.1],
      0.3,
    );
}

/** The nine compartments: shop window above the counter, name and awning */
export function drawBooths(kit: PhotoKit): void {
  BOOTHS.forEach((booth, i) => {
    const [x, , z] = ringCorner(6, i, 0);
    const [toX, , toZ] = ringCorner(6, i + 1, 0);
    const face = new MarketFace(kit.site, [x, z, toX, toZ], PAVILION.base, 'rondelle');
    drawFrame(face);
    if (booth) drawBooth(kit, face, booth);
    else drawClosed(face);
  });
}
