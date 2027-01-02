import type { FurnitureContent } from '../../../content/schemas/underpasses';
import { LineFrame } from '../../../shared/geometry';
import type { Place } from '../../building-kit/shape-builder';
import {
  BOARD_PARTS,
  INFO_PILLAR_PARTS,
  LOCKER_PARTS,
  RECYCLING_PARTS,
  TABLE_PARTS,
  TICKET_MACHINE_PARTS,
} from './furniture-parts';
import { drawHangingSign, drawPanel } from './signs';
import { SHADOW_COLOR, type Site } from './site';

type Type = FurnitureContent['type'];

interface Spot {
  /** Faces the same way as the object */
  frame: LineFrame;
  place: Place;
}

const DEFAULT_SHADOW_M = 0.95;
/** 0 stands for no shadow */
const SHADOWS: Partial<Record<Type, number>> = {
  sign: 0,
  exitSign: 0,
  clock: 0,
  lockers: 0,
  roundSeat: 1.7,
  column: 0.75,
  table: 1,
};
const LEAF_COLORS = [0x3f6b35, 0x527f40, 0x2f5530] as const;
const BOTH_SIDES = [1, -1] as const;

export function drawFurniture(site: Site): void {
  const { floor } = site.content;
  for (const item of site.content.furniture) {
    const frame = LineFrame.facing(item, item.turn ?? 0);
    const radius = SHADOWS[item.type] ?? DEFAULT_SHADOW_M;
    if (radius) site.shapes.softSpot([item.x, floor + 0.013, item.z], radius, SHADOW_COLOR);
    const place: Place = (across, up, along) => frame.at(along, across, floor + up);
    if (item.type === 'sign' || item.type === 'exitSign') drawSign(site, frame, item);
    else DRAW[item.type](site, { frame, place });
  }
}

function drawSign(
  site: Site,
  frame: LineFrame,
  { type, front, back }: Extract<FurnitureContent, { front: unknown }>,
): void {
  const { floor, height } = site.content;
  const isExit = type === 'exitSign';
  drawHangingSign(site, frame.reversed(), {
    front,
    back,
    height: floor + (height - (isExit ? 0.22 : 0.3)),
    halfWidth: isExit ? 0.72 : 1.5,
  });
}

const DRAW: Record<Exclude<Type, 'sign' | 'exitSign'>, (site: Site, spot: Spot) => void> = {
  column({ content, materials, shapes }, { place }) {
    const base = place(0, 0, 0);
    shapes.tube(base, { height: content.height, radius: 0.32, color: 0xffffff, material: materials.roof });
    shapes.tube(base, { height: 0.09, radius: 0.345, color: 0x6e6b64 });
  },
  roundSeat({ shapes }, { place }) {
    shapes.tube(place(0, 0, 0), { height: 0.42, radius: 1.05, color: 0x6b4a30 });
    shapes.tube(place(0, 0.42, 0), { height: 0.05, radius: 1.12, color: 0xb88a5a });
    shapes.ring(place(0, 0.47, 0), 0.34, 1.12, 0xc69a68);
  },
  ticketMachine({ shapes }, { place }) {
    shapes.boxes(place, TICKET_MACHINE_PARTS);
  },
  recyclingBins({ shapes }, { place }) {
    shapes.boxes(place, RECYCLING_PARTS);
  },
  departureBoard(site, { frame, place }) {
    site.shapes.boxes(place, BOARD_PARTS);
    const picture = site.materials.signs.departureBoard();
    for (const side of BOTH_SIDES)
      drawPanel(site, { frame, side, distance: 0.06 }, site.content.floor + 1.44, [1.14, 0.57], picture);
  },
  infoPillar({ shapes }, { place }) {
    shapes.boxes(place, INFO_PILLAR_PARTS);
  },
  lockers({ shapes }, { place }) {
    shapes.boxes(place, LOCKER_PARTS);
  },
  plant({ shapes }, { place }) {
    shapes.tube(place(0, 0, 0), { height: 0.6, radius: 0.38, color: 0x55504a });
    for (let leaf = 0; leaf < 46; leaf++) drawLeaf(shapes, place, leaf);
  },
  table({ shapes }, { place }) {
    shapes.tube(place(0, 0, 0), { height: 0.73, radius: 0.035, color: 0x2d3235 });
    shapes.tube(place(0, 0.73, 0), { height: 0.035, radius: 0.36, color: 0xb98a5b });
    shapes.ring(place(0, 0.766, 0), 0, 0.36, 0xcda06d);
    shapes.boxes(place, TABLE_PARTS);
  },
  clock(site, { frame, place }) {
    const { floor, height } = site.content;
    const picture = site.materials.signs.clock();
    for (const side of BOTH_SIDES.toReversed())
      drawPanel(site, { frame, side, distance: 0.07 }, floor + (height - 0.42), [0.34, 0.34], picture);
    site.shapes.box(place, [[0, height - 0.08, 0], [0.05, 0.08, 0.05], 0x3c4043]);
  },
};

/** Leaves go round the pot, neighbours differ in height and distance. */
function drawLeaf(shapes: Site['shapes'], place: Place, leaf: number): void {
  const angle = leaf * 2.4;
  const inner = 0.1 + (leaf % 7) * 0.07;
  const height = 0.6 + (leaf % 9) * 0.12;
  const at = (turn: number, distance: number, up: number) =>
    place(Math.sin(angle + turn) * distance, height + up, Math.cos(angle + turn) * distance);
  const tip = at(0, inner + 0.28, 0.22);
  const color = LEAF_COLORS[leaf % LEAF_COLORS.length] ?? LEAF_COLORS[0];
  shapes.plain(color, at(0, inner, 0), at(0.5, inner + 0.2, 0.06), tip, tip);
}
