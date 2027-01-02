// The counter with its glass case, the shelf behind it with the board, the grill of the spit and the fridge
import { COUNTER, ROOM, SPIT } from './layout';
import type { LitShapes } from './lit-shapes';

const STEEL = 0xa9aeb1;
const DARK_STEEL = 0x54585a;
const STONE = 0x35332f;
const SLAT = 0x9a6a3e;
const GROOVE = 0x2a1c12;
const BREAD = 0xd9a55e;
const PAPER = 0xf1ece0;
const BOARD = 0xb98a58;
const SLAT_M = 0.085;
/** The glass case stands on this part of the counter */
export const CASE = { from: 2.95, to: 4.85, height: 0.3, width: 0.42 };
const SHELF = { depth: 0.55, up: 0.92, from: 1.95, to: 6.3 };
const GRILL = { half: 0.33, foot: 0.92, height: 1.02 };

function drawBody(shapes: LitShapes): void {
  const { along, width, from, to, height } = COUNTER;
  shapes.box([along + 0.03, from, 0.1], [along + width, to, height - 0.05], { color: GROOVE });
  shapes.box([along + 0.08, from + 0.05, 0], [along + width - 0.05, to - 0.05, 0.1], { color: 0x111111 });
  for (let depth = from; depth < to - SLAT_M / 2; depth += SLAT_M)
    shapes.box([along, depth + 0.01, 0.1], [along + 0.035, depth + SLAT_M - 0.01, height - 0.05], {
      color: SLAT,
    });
  for (let side = along; side < along + width - SLAT_M / 2; side += SLAT_M)
    for (const end of [from - 0.03, to])
      shapes.box([side + 0.01, end, 0.1], [side + SLAT_M - 0.01, end + 0.03, height - 0.05], { color: SLAT });
  shapes.box([along - 0.06, from - 0.06, height - 0.05], [along + width + 0.03, to + 0.06, height], {
    color: STONE,
  });
}

/** Salad, bread, sauces, napkins and the till */
function drawGoods(shapes: LitShapes): void {
  const { along, height: top } = COUNTER;
  const { from, to, height, width } = CASE;
  const inner = along + 0.06;
  shapes.box([inner - 0.02, from - 0.02, top], [inner + width + 0.02, to + 0.02, top + 0.06], {
    color: STEEL,
  });
  shapes.face([inner + width, from, top + 0.075], [0, to - from, 0], [-width, 0, 0.03], [0, 0, 1], {
    picture: 'salad',
  });
  shapes.box([inner, from, top + height - 0.015], [inner + 0.02, to, top + height], { color: STEEL });
  for (const depth of [from, to - 0.02])
    shapes.box([inner, depth, top], [inner + 0.02, depth + 0.02, top + height], { color: STEEL });
  for (let i = 0; i < 9; i++) {
    const [layer, place] = [Math.floor(i / 3), i % 3];
    shapes.round(
      [along + 0.28 + (layer % 2) * 0.03, 5.06 + place * 0.24, top + 0.01 + layer * 0.065],
      [
        [0.08, 0],
        [0.115, 0.02],
        [0.11, 0.05],
        [0.04, 0.068],
        [0, 0.07],
      ],
      { color: BREAD },
    );
  }
  for (const [i, color] of [0xf3ead2, 0xb3261c, 0x6f9440].entries())
    shapes.round(
      [along + 0.14, 2.2 + i * 0.13, top],
      [
        [0.04, 0],
        [0.042, 0.15],
        [0.012, 0.19],
        [0.006, 0.24],
      ],
      { color },
      10,
    );
  shapes.box([along + 0.1, 2.66, top], [along + 0.24, 2.84, top + 0.12], { color: DARK_STEEL });
  shapes.box([along + 0.12, 2.68, top + 0.12], [along + 0.22, 2.82, top + 0.135], { color: PAPER });
  // Till: foot and screen
  shapes.box([along + 0.3, 5.9, top], [along + 0.5, 6.1, top + 0.03], { color: 0x202224 });
  shapes.box([along + 0.38, 5.82, top + 0.05], [along + 0.41, 6.18, top + 0.3], { color: 0x202224 });
  shapes.face([along + 0.415, 5.84, top + 0.07], [0, 0.32, 0], [0, 0, 0.21], [1, 0, 0], {
    color: 0x9fd0e6,
    glow: 0.8,
  });
}

/** Working shelf along the tiles with board, bread bags and boxes, and the menu above */
function drawShelf(shapes: LitShapes): void {
  const wall = ROOM.right;
  const { depth, up, from, to } = SHELF;
  shapes.box([wall - depth, from, 0.1], [wall, to, up - 0.04], { color: DARK_STEEL });
  for (let door = from; door < to - 0.1; door += 0.87)
    shapes.box([wall - depth - 0.012, door + 0.02, 0.14], [wall - depth, door + 0.85, up - 0.08], {
      color: STEEL,
    });
  shapes.box([wall - depth - 0.03, from, up - 0.04], [wall, to, up], { color: STEEL });
  shapes.box([wall - 0.46, 2.3, up], [wall - 0.1, 2.9, up + 0.035], { color: BOARD });
  for (let i = 0; i < 5; i++)
    shapes.box([wall - 0.4, 3.3 + i * 0.3, up], [wall - 0.14, 3.55 + i * 0.3, up + 0.16 + (i % 2) * 0.08], {
      color: i % 2 ? PAPER : 0xc9a878,
    });
  shapes.box([wall - 0.3, 3, 1.5], [wall, 6.1, 1.53], { color: SLAT });
  for (let i = 0; i < 17; i++)
    shapes.round(
      [wall - 0.14, 3.15 + i * 0.17, 1.53],
      [
        [0.05, 0],
        [0.038, 0],
        [0.05, 0.13],
        [0.045, 0.13],
      ],
      {
        color: i % 4 ? 0xe9e4d8 : 0x8e2f2a,
      },
      9,
    );
  const [low, high, near, far] = [1.9, 2.68, 2.95, 5.75];
  shapes.box([wall - 0.07, near - 0.04, low - 0.04], [wall - 0.02, far + 0.04, high + 0.04], {
    color: 0x141414,
  });
  // Read from the guests, so its left end is the one further inside
  shapes.face([wall - 0.075, far, low], [0, near - far, 0], [0, 0, high - low], [-1, 0, 0], {
    picture: 'menu',
    glow: 0.95,
  });
}

/** Steel case with glowing burners behind the spit */
function drawGrill(shapes: LitShapes): void {
  const { along, depth } = SPIT;
  const { half, foot, height } = GRILL;
  const back = along + half;
  shapes.box([along - half, depth - half, 0], [back + 0.14, depth + half, foot], { color: STEEL });
  shapes.box([along - half + 0.03, depth - half - 0.01, 0.12], [back, depth - half, foot - 0.1], {
    color: DARK_STEEL,
  });
  shapes.box([back, depth - half, foot], [back + 0.14, depth + half, foot + height], { color: STEEL });
  for (let i = 0; i < 4; i++) {
    const low = foot + 0.07 + i * 0.23;
    shapes.face([back - 0.005, depth - half + 0.05, low], [0, 2 * half - 0.1, 0], [0, 0, 0.18], [-1, 0, 0], {
      color: i % 2 ? 0xff5a1c : 0xff7a2a,
      glow: 1.9,
    });
  }
  shapes.box([along - half, depth - half, foot + height], [back + 0.14, depth + half, foot + height + 0.05], {
    color: STEEL,
  });
  shapes.box([along - half, depth - half, foot], [back, depth + half, foot + 0.03], { color: 0x6b5a4a });
}

function drawFridge(shapes: LitShapes): void {
  const wall = ROOM.right;
  const [near, far, front] = [6.55, 7.35, wall - 0.72];
  shapes.box([front, near, 0], [wall, far, 2.05], { color: 0x1b1c1d });
  shapes.face([front - 0.005, far - 0.06, 0.25], [0, near - far + 0.12, 0], [0, 0, 1.5], [-1, 0, 0], {
    picture: 'cans',
    glow: 0.85,
  });
  shapes.box([front - 0.03, near + 0.06, 0.8], [front - 0.01, near + 0.085, 1.3], { color: STEEL });
}

export function drawCounter(shapes: LitShapes): void {
  drawBody(shapes);
  drawGoods(shapes);
  drawShelf(shapes);
  drawGrill(shapes);
  drawFridge(shapes);
}

/** The meat on its rod, around its own axis. */
export function drawSpit(shapes: LitShapes): void {
  const outline = Array.from({ length: 23 }, (_, i): [number, number] => {
    const share = i / 22;
    const body = 0.1 + 0.115 * Math.sin(Math.min(1, share * 1.25) * 1.45) - Math.max(0, share - 0.86) * 0.6;
    return [body + (i % 2) * 0.008, 0.08 + share * 0.72];
  });
  shapes.round(
    [0, 0, 0.03],
    [
      [0.01, 0],
      [0.01, 0.97],
    ],
    { color: STEEL },
    6,
  );
  shapes.round(
    [0, 0, 0.06],
    [
      [0.2, 0],
      [0.2, 0.02],
      [0, 0.02],
    ],
    { color: STEEL },
    16,
  );
  shapes.round([0, 0, 0], [[0, 0.08], ...outline, [0, 0.8]], { picture: 'meat' }, 20);
}
