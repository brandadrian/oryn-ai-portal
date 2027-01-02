import type { Material } from 'three';
import type { Span } from '../../building-kit/masonry/wall-surface';
import { createFront, drawGlazing, type HandFront } from './hand-front';
import type { LoungeSite } from './site';
import type { LoungeWall } from './wall-edge';

const FLOORS = 5;
/** The grid stands this far before the glass */
const GRID_M = 0.55;
const SLAB_M = 0.4;
const PIER_M = 0.2;
const CORNER_M = 0.3;
const PICTURE_M = 3;
/** Widths of the fields between two piers: wide, medium, narrow */
const FIELDS = [1.75, 0.9, 0.6] as const;
const NARROW = 2;
const COLORED_SHARE = 0.72;
const BLIND_SHARE = 0.34;

/** Stone and coloured glass of the narrow fields */
const FIELD_COLORS = [
  0x1f2023, 0xe4e1d8, 0x4a3427, 0xb8b6c6, 0x27362f, 0xc9b184, 0x26282d, 0x9c3a26, 0xd9d6cc, 0x3d2b2b,
  0x24262b, 0xb98f74,
];
const BRASS = 0x9a7a3a;
const BLIND = 0x55585a;
const DARK = 0x2c2c2c;
const STEEL = 0xa9adae;

/** Ends of the fields of a floor. Each floor starts at another place of the pattern. */
function fieldsOf(length: number, start: number): { along: Span; kind: number }[] {
  const kinds: number[] = [];
  const room = length - 2 * CORNER_M;
  let used = 0;
  for (let i = start; used < room; i++) {
    const kind = i % FIELDS.length;
    used += (FIELDS[kind] ?? 1) + PIER_M;
    kinds.push(kind);
  }
  const scale = room / used;
  let along = CORNER_M;
  return kinds.map((kind) => {
    const width = ((FIELDS[kind] ?? 1) + PIER_M) * scale;
    const span: Span = [along, along + width];
    along += width;
    return { along: span, kind };
  });
}

function drawField(front: HandFront, along: Span, up: Span, kind: number): void {
  const { mason, random } = front;
  const middle = (along[0] + along[1]) / 2;
  const [width, tall] = [along[1] - along[0], up[1] - up[0]];
  const height = (up[0] + up[1]) / 2;
  if (kind === NARROW && random() < COLORED_SHARE) {
    const color = FIELD_COLORS[Math.floor(random() * FIELD_COLORS.length)] ?? DARK;
    mason.part('part', [middle, height, 0.16], [width, tall, 0.14], color);
    return;
  }
  drawGlazing(front, [along, up], {
    out: 0.04,
    frame: BRASS,
    frameWidth: 0.07,
    glass: 0xd9e0e2,
    isOpenEnded: true,
  });
  if (random() < BLIND_SHARE) mason.part('trim', [middle, height, 0.09], [width, tall, 0.03], BLIND);
}

/** Deep portal between two piers, with glass doors and the upright name */
function drawGate({ mason, near }: HandFront, [from, to]: Span, top: number, sign: Material): void {
  const [middle, width] = [(from + to) / 2, to - from];
  mason.part('part', [middle, top / 2 - 0.3, 0.08], [width, top + 0.6, 0.06], DARK);
  mason.part('pane', [middle, top / 2, 0.1], [width - 1, top, 1], 0xaab2b6);
  for (let bar = -2; bar <= 2; bar++)
    near.part('trim', [middle + (bar * (width - 1)) / 4, top / 2, 0.16], [0.07, top, 0.06], STEEL);
  for (const along of [from, to])
    mason.block({ along: [along - 0.17, along + 0.17], up: [-0.6, top + 0.1], out: [0, 1] });
  mason.block({ along: [from - 0.17, to + 0.17], up: [top, top + 0.3], out: [0, 1.15] });
  mason.with(sign).picture([from - 0.14, from + 0.14], [top / 2 - 0.9, top / 2 + 0.9], 1.02);
}

interface ConcreteLook {
  seed: number;
  gate: Span | null;
  sign: () => Material;
}

/** Grid of washed concrete: slabs through all floors, piers that stand closer and wider in turn */
export function drawConcreteFront(
  site: LoungeSite,
  wall: LoungeWall,
  { seed, gate, sign }: ConcreteLook,
): void {
  const material = site.surfaces.concrete;
  const front = createFront(site, wall, { material, seed, pictureWidth: PICTURE_M });
  const { mason, length, height, random } = front;
  const floorHeight = (height + SLAB_M / 2) / FLOORS;
  const ends: Span = [-GRID_M, length + GRID_M];
  for (let slab = 0; slab <= FLOORS; slab++) {
    const middle = slab * floorHeight;
    const bottom = slab ? middle - SLAB_M / 2 : -0.8;
    mason.block({
      along: ends,
      up: [bottom, Math.min(middle + SLAB_M / 2, height + 0.25)],
      out: [0, GRID_M],
    });
  }
  const start = Math.floor(random() * FIELDS.length);
  for (let floor = 0; floor < FLOORS; floor++) {
    const up: Span = [floor * floorHeight + SLAB_M / 2, (floor + 1) * floorHeight - SLAB_M / 2];
    for (const along of [
      [-GRID_M, CORNER_M],
      [length - CORNER_M, length + GRID_M],
    ] as const)
      mason.block({ along, up, out: [0, GRID_M] });
    for (const { along, kind } of fieldsOf(length, start + floor)) {
      const isGate = gate && !floor && along[1] > gate[0] && along[0] < gate[1];
      if (isGate) continue;
      drawField(front, [along[0] + PIER_M / 2, along[1] - PIER_M / 2], up, kind);
      mason.block({ along: [along[1] - PIER_M / 2, along[1] + PIER_M / 2], up, out: [0, GRID_M - 0.04] });
    }
  }
  if (gate) drawGate(front, gate, floorHeight - SLAB_M / 2 - 0.3, sign());
}
