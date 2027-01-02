import { Group, TorusGeometry } from 'three';
import type { FigureKit } from './figure-kit';

/** Measures of the bike in metres. The origin is on the ground below the cranks, +z is forwards. */
export const BIKE = {
  wheelRadius: 0.34,
  rearAxle: -0.42,
  frontAxle: 0.58,
  crankHeight: 0.28,
  crankLength: 0.17,
  saddle: { y: 0.98, z: -0.16 },
} as const;

/** A racing bike bends the rider far forwards, a town bike lets them sit almost upright */
const SHAPES = {
  racing: { lean: 0.72, grips: { y: 0.94, z: 0.5 } },
  town: { lean: 0.38, grips: { y: 1.06, z: 0.34 } },
} as const;

export interface BikeLook {
  frame: number;
  kind: keyof typeof SHAPES;
}

export const RACING_BIKE: BikeLook = { frame: 0xc8102e, kind: 'racing' };

const BLACK = 0x17191c;
const SILVER = 0xc9ced2;
const SPOKES = 9;

export interface Bike {
  readonly group: Group;
  readonly shape: (typeof SHAPES)[keyof typeof SHAPES];
  /** Turns wheels and cranks as far as the bike rolled. */
  roll(metres: number): void;
  readonly crankAngle: number;
}

function createWheel(kit: FigureKit, axle: number): Group {
  const wheel = new Group();
  const { rod } = kit.shapes;
  const tyre = new TorusGeometry(BIKE.wheelRadius - 0.014, 0.014, 6, 28);
  const parts = kit.parts().add(tyre, BLACK, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2);
  parts.add(rod, SILVER, 0, 0, 0, 0.05, 0.1, 0.05, 0, 0, Math.PI / 2);
  for (let i = 0; i < SPOKES; i++) {
    const angle = (i / SPOKES) * 2 * Math.PI;
    const reach = BIKE.wheelRadius - 0.02;
    parts.bar(SILVER, [0, 0, 0], [0, Math.sin(angle) * reach, Math.cos(angle) * reach], 0.005);
  }
  parts.mesh(wheel);
  wheel.position.set(0, BIKE.wheelRadius, axle);
  return wheel;
}

/** Flat handlebar, basket in front and carrier at the back */
function addTownParts(kit: FigureKit, parent: Group): void {
  const { y, z } = SHAPES.town.grips;
  kit
    .parts()
    .bar(BLACK, [0, 0.84, 0.4], [0, y, z], 0.026)
    .bar(BLACK, [-0.27, y, z], [0.27, y, z], 0.028)
    .add(kit.shapes.cube, 0x8a6a42, 0, 0.88, 0.63, 0.32, 0.2, 0.22)
    .add(kit.shapes.cube, BLACK, 0, 0.74, -0.5, 0.18, 0.025, 0.34)
    .bar(SILVER, [0, 0.74, -0.5], [0, BIKE.wheelRadius, BIKE.rearAxle], 0.016)
    .mesh(parent);
}

function createFrame(kit: FigureKit, parent: Group, { frame, kind }: BikeLook): void {
  const { cube, rod } = kit.shapes;
  const crank = [0, BIKE.crankHeight, 0] as const;
  const seat = [0, 0.84, -0.13] as const;
  const headTop = [0, 0.84, 0.4] as const;
  const headBottom = [0, 0.68, 0.44] as const;
  const parts = kit
    .parts()
    .bar(frame, crank, seat, 0.032)
    .bar(frame, seat, headTop, 0.03)
    .bar(frame, crank, headBottom, 0.038)
    .bar(frame, headBottom, headTop, 0.036)
    .bar(SILVER, seat, [0, 0.94, -0.16], 0.026)
    .add(cube, BLACK, 0, 0.96, -0.15, 0.075, 0.035, 0.25)
    .add(rod, SILVER, 0, BIKE.crankHeight, 0, 0.15, 0.012, 0.15, 0, 0, Math.PI / 2);
  if (kind === 'racing')
    parts
      .bar(BLACK, headTop, [0, 0.92, 0.46], 0.026)
      .bar(BLACK, [-0.2, 0.92, 0.47], [0.2, 0.92, 0.47], 0.026);
  for (const side of [-1, 1]) {
    const x = side * 0.055;
    parts
      .bar(frame, [x, BIKE.wheelRadius, BIKE.rearAxle], crank, 0.02)
      .bar(frame, [x, BIKE.wheelRadius, BIKE.rearAxle], seat, 0.016)
      .bar(frame, [x, BIKE.wheelRadius, BIKE.frontAxle], headBottom, 0.022);
    if (kind === 'racing')
      parts
        .bar(BLACK, [side * 0.2, 0.92, 0.47], [side * 0.2, 0.9, 0.56], 0.028)
        .bar(BLACK, [side * 0.2, 0.9, 0.56], [side * 0.2, 0.79, 0.53], 0.028);
  }
  parts.mesh(parent);
}

function createCranks(kit: FigureKit): Group {
  const cranks = new Group();
  const parts = kit.parts();
  for (const side of [-1, 1]) {
    parts
      .bar(SILVER, [side * 0.07, 0, 0], [side * 0.07, 0, side * BIKE.crankLength], 0.02)
      .add(kit.shapes.cube, BLACK, side * 0.11, 0, side * BIKE.crankLength, 0.09, 0.02, 0.07);
  }
  parts.mesh(cranks);
  cranks.position.set(0, BIKE.crankHeight, 0);
  return cranks;
}

export function createBike(kit: FigureKit, look: BikeLook): Bike {
  const group = new Group();
  const wheels = [createWheel(kit, BIKE.rearAxle), createWheel(kit, BIKE.frontAxle)];
  const cranks = createCranks(kit);
  createFrame(kit, group, look);
  if (look.kind === 'town') addTownParts(kit, group);
  group.add(...wheels, cranks);
  kit.addToScene(group);
  const metresPerPedalTurn = 5.2;
  let crankAngle = 0;
  return {
    group,
    shape: SHAPES[look.kind],
    get crankAngle() {
      return crankAngle;
    },
    roll(metres) {
      crankAngle += (metres / metresPerPedalTurn) * 2 * Math.PI;
      cranks.rotation.x = crankAngle;
      for (const wheel of wheels) wheel.rotation.x += metres / BIKE.wheelRadius;
    },
  };
}
