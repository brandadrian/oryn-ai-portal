import type { Material } from 'three';
import type { OrielLook } from '../house-style';
import type { WallFrame } from '../wall-frame';
import type { FacadeSite } from './facade-site';

const SIDES = [-1, 1] as const;
const WHITE = 0xffffff;
const METAL = 0x33383a;
const DEFAULT_DEPTH_M = 0.95;
const DEFAULT_ROOF_COLOR = 0x6f9f88;

/** An oriel with everything that is calculated once */
interface OrielSite {
  frame: WallFrame;
  look: OrielLook;
  middle: number;
  width: number;
  depth: number;
  bottom: number;
  top: number;
  trim: number;
  windows: number;
  panel: Material;
}

/** Bay of stone or wood on the front, `floors` is the number of floors it covers. */
export function drawOriel(site: FacadeSite, look: OrielLook, floors: number): void {
  const { frame, kit, ground, floorHeight } = site;
  const bottom = ground + 0.5 + floorHeight * (look.from ?? 0);
  const oriel: OrielSite = {
    frame,
    look,
    middle: look.at * frame.length,
    width: look.width,
    depth: look.depth ?? DEFAULT_DEPTH_M,
    bottom,
    top: bottom + floorHeight * floors - 0.6,
    trim: look.trim ?? look.body,
    windows: look.windows ?? 3,
    panel: kit.motifs.get(...look.panel),
  };
  const { middle, width, depth, top } = oriel;
  frame.part(
    'part',
    [middle, (bottom + top) / 2, depth / 2 - 0.05],
    [width - 0.16, top - bottom, depth - 0.1],
    look.body,
  );
  for (let floor = 0; floor < floors; floor++) {
    const height = (top - bottom) / floors;
    drawFloor(oriel, bottom + (floor * (top - bottom)) / floors, height);
  }
  drawConsoles(oriel);
  drawRoof(oriel);
}

function drawFloor(oriel: OrielSite, up: number, height: number): void {
  const { frame, middle, width, depth, trim } = oriel;
  const parapet = height * 0.34;
  const cornices = [[up + 0.06, 0.18, 0.12], [up + parapet, 0.1, 0.1], [up + height - 0.1, 0.14, 0.2]] as const; // prettier-ignore
  for (const [at, extra, thickness] of cornices)
    frame.part(
      'part',
      [middle, at, (depth + extra / 2) / 2],
      [width + extra, thickness, depth + extra / 2],
      trim,
    );
  frame.face(
    oriel.panel,
    [middle - width / 2 + 0.2, middle + width / 2 - 0.2],
    [up + 0.14, up + parapet - 0.05],
    depth + 0.015,
  );
  const windowHeight = height - parapet - 0.44;
  const windowUp = up + parapet + 0.14 + (height - parapet - 0.34) / 2;
  for (const side of SIDES) {
    drawSidePanel(oriel, side, up, parapet);
    drawCorner(oriel, side, { up, height, parapet, windowUp, windowHeight });
  }
  drawFrontWindows(oriel, windowUp, windowHeight);
}

function drawSidePanel(
  { frame, panel, middle, width, depth }: OrielSite,
  side: number,
  up: number,
  parapet: number,
) {
  const along = middle + side * (width / 2 - 0.065);
  const [start, end] = side > 0 ? [depth - 0.1, 0.1] : [0.1, depth - 0.1];
  const [low, high] = [up + 0.14, up + parapet - 0.05];
  frame.batch.quad(
    panel,
    [
      frame.at(along, low, start),
      frame.at(along, low, end),
      frame.at(along, high, end),
      frame.at(along, high, start),
    ],
    0.45,
    1,
  );
}

interface FloorMeasures {
  up: number;
  height: number;
  parapet: number;
  windowUp: number;
  windowHeight: number;
}

/** Corner post and the window on the side. */
function drawCorner(oriel: OrielSite, side: number, measures: FloorMeasures): void {
  const { frame, look, middle, width, depth, trim } = oriel;
  const { up, height, parapet, windowUp, windowHeight } = measures;
  const accent = look.accent ?? trim;
  const post = middle + side * (width / 2 - 0.08);
  frame.part('part', [post, up + height / 2, depth - 0.05], [0.17, height, 0.17], trim);
  frame.part('trim', [post, up + parapet * 0.55, depth + 0.04], [0.1, parapet * 0.6, 0.06], accent);
  frame.part('trim', [post, windowUp, depth + 0.04], [0.07, windowHeight * 0.8, 0.05], accent);
  const at = frame.at(middle + side * (width / 2 - 0.06), windowUp, depth / 2);
  const turn = frame.turn + (side * Math.PI) / 2;
  frame.batch.part('pane', at, [depth - 0.3, windowHeight, 1], turn, 0xd8dde0);
  frame.batch.part('sash', at, [depth - 0.3, windowHeight, 1], turn, look.sash ?? WHITE);
}

function drawFrontWindows(oriel: OrielSite, up: number, height: number): void {
  const { frame, look, middle, width, depth, trim, windows } = oriel;
  const step = (width - 0.42) / windows;
  for (let j = 0; j < windows; j++) {
    const along = middle + (j - (windows - 1) / 2) * step;
    frame.part(j % 2 ? 'curtain' : 'pane', [along, up, depth - 0.03], [step - 0.1, height, 1], 0xe4e8ea);
    frame.part('sash', [along, up, depth - 0.045], [step - 0.1, height, 1], look.sash ?? WHITE);
    if (j)
      frame.part('trim', [along - step / 2, up, depth + 0.03], [0.09, height, 0.06], look.accent ?? trim);
  }
}

function drawConsoles({ frame, look, middle, width, depth, bottom, trim, windows }: OrielSite): void {
  const color = look.console ?? trim;
  for (const j of windows > 2 ? [-1, 0, 1] : SIDES) {
    const along = middle + j * (width / 2 - 0.28);
    frame.part('part', [along, bottom - 0.14, depth * 0.43], [0.24, 0.22, depth * 0.86], color);
    frame.part('part', [along, bottom - 0.32, depth * 0.29], [0.21, 0.2, depth * 0.58], color);
    frame.part('part', [along, bottom - 0.48, depth * 0.16], [0.18, 0.16, depth * 0.32], color);
  }
}

function drawRoof(oriel: OrielSite): void {
  const { frame, look, middle, width, depth, top, trim } = oriel;
  frame.part('part', [middle, top + 0.06, (depth + 0.16) / 2], [width + 0.34, 0.14, depth + 0.16], trim);
  if (look.roof === 'flat') return;
  if (look.roof === 'balcony') {
    drawBalconyRoof(oriel);
    return;
  }
  const color = look.roofColor ?? DEFAULT_ROOF_COLOR;
  const [kind, height] = look.roof === 'hip' ? ['hip', 0.95] : ['bell', 1.05];
  frame.part(kind, [middle, top + 0.12, 0], [width * 0.98, height, depth + 0.12], color);
  if (look.hasSpire) frame.part('part', [middle, top + 1.6, depth * 0.4], [0.05, 1.1, 0.05], color);
}

function drawBalconyRoof({ frame, middle, width, depth, top }: OrielSite): void {
  frame.part('part', [middle, top + 0.16, (depth + 0.1) / 2], [width + 0.2, 0.08, depth + 0.1], 0x8a9094);
  frame.part('part', [middle, top + 1.05, depth + 0.08], [width + 0.1, 0.05, 0.05], METAL);
  const post = (along: number, out: number) => {
    frame.part('trim', [along, top + 0.62, out], [0.035, 0.85, 0.035], METAL);
  };
  for (let j = 0; j < 13; j++) post(middle + (j / 12 - 0.5) * width, depth + 0.08);
  for (const side of SIDES) {
    const along = middle + (side * width) / 2;
    frame.part('part', [along, top + 1.05, depth / 2], [0.05, 0.05, depth], METAL);
    for (let j = 1; j < 4; j++) post(along, (depth * j) / 4);
  }
}
