// Furniture made of boxes: place of the underside (across, up, along), size (width, height, depth), colour
import type { BoxPart } from '../../building-kit/shape-builder';

const DARK_METAL = 0x2d3235;
const WOOD = 0x7a5236;
const WHITE = 0xffffff;

/** Two machines side by side */
export const TICKET_MACHINE_PARTS = [-0.46, 0.46].flatMap((middle): BoxPart[] => [
  [[middle, 0, 0], [0.82, 1.85, 0.7], 0xc9202b],
  // Screen
  [[middle, 1.18, 0.36], [0.56, 0.4, 0.03], 0x15202b],
  [[middle, 1.22, 0.385], [0.48, 0.32, 0.01], 0x7fb2dc],
  // Card reader and keys
  [[middle - 0.12, 0.78, 0.36], [0.26, 0.26, 0.03], 0x2c3236],
  [[middle + 0.22, 0.82, 0.36], [0.14, 0.2, 0.03], 0xe8eaea],
  // Tray for the tickets
  [[middle, 0.3, 0.36], [0.5, 0.22, 0.03], 0x2c3236],
  [[middle, 1.66, 0.36], [0.7, 0.13, 0.02], WHITE],
]);

/** Paper, glass and waste */
const BINS = [
  [-0.42, 0x2c62a8],
  [0, 0x3b8f58],
  [0.42, 0x50565a],
] as const;

export const RECYCLING_PARTS = BINS.flatMap(([middle, color]): BoxPart[] => [
  [[middle, 0, 0], [0.38, 0.98, 0.42], 0xa9afb1],
  [[middle, 0.98, 0], [0.38, 0.06, 0.42], color],
  [[middle, 0.72, 0.215], [0.26, 0.12, 0.01], 0x1f2325],
  [[middle, 0.42, 0.215], [0.26, 0.2, 0.01], color],
]);

export const BOARD_PARTS: readonly BoxPart[] = [
  [[-1.15, 0, 0], [0.07, 2.05, 0.07], 0x50585c],
  [[1.15, 0, 0], [0.07, 2.05, 0.07], 0x50585c],
  [[0, 0.82, 0], [2.4, 1.24, 0.1], 0x2a3034],
];

export const INFO_PILLAR_PARTS: readonly BoxPart[] = [
  [[0, 0, 0], [0.42, 1.75, 0.3], 0xd0212b],
  [[0, 1.15, 0.16], [0.3, 0.32, 0.02], WHITE],
  [[0, 0.8, 0.16], [0.12, 0.12, 0.03], 0x23282b],
];

export const LOCKER_PARTS: readonly BoxPart[] = [[[0, 0, 0], [4.6, 2, 0.55], 0x8b959b], ...lockerDoors()];

function lockerDoors(): BoxPart[] {
  const doors: BoxPart[] = [];
  for (let column = 0; column < 9; column++)
    for (let row = 0; row < 4; row++) {
      const isYellow = (column * 3 + row) % 7 === 2;
      doors.push(
        [
          [-2.05 + column * 0.512, 0.12 + row * 0.47, 0.285],
          [0.47, 0.43, 0.02],
          isYellow ? 0xe0a92f : 0xdfe3e3,
        ],
        [[-1.9 + column * 0.512, 0.3 + row * 0.47, 0.3], [0.04, 0.08, 0.02], 0x33393c],
      );
    }
  return doors;
}

/** A cup and two chairs, the table itself is round */
export const TABLE_PARTS: readonly BoxPart[] = [
  [[0.1, 0.766, 0.05], [0.07, 0.1, 0.07], WHITE],
  ...[-1, 1].flatMap((side): BoxPart[] => [
    [[side * 0.62, 0.43, 0], [0.38, 0.04, 0.38], WOOD],
    [[side * 0.8, 0.47, 0], [0.03, 0.42, 0.38], WOOD],
    ...[-0.15, 0.15].flatMap((across) =>
      [-0.15, 0.15].map((along): BoxPart => [
        [side * 0.62 + across, 0, along],
        [0.03, 0.43, 0.03],
        DARK_METAL,
      ]),
    ),
  ]),
];
