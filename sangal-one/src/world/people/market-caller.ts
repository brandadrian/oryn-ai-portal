import {
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type BufferGeometry,
  type Material,
} from 'three';
import type { StandShapes } from './bratwurst-stand';
import type { PosedFigure } from './figure-builder';
import type { PartList, UpperBodyPose } from './figure-kit';
import type { PaintTexture } from './mustard-props';
import type { StreetKit } from './pipo';

export type CallerKind = 'magenbrot' | 'maroni';

const WOOD = 0x8a5a34;
const DARK_WOOD = 0x5a3a22;
const SKIN = 0xe0a985;
const DARK = 0x24211f;

const LOOKS = {
  magenbrot: {
    coat: 0x2f6b4f,
    pants: 0x3a3430,
    apron: 0xf2ead8,
    cap: 0xb3202a,
    hair: 0xb9b2a6,
    roof: 0xb3202a,
  },
  maroni: { coat: 0x4a4f5c, pants: 0x2b2a28, apron: 0x5a3a22, cap: 0x2b2a28, hair: 0x4a3526, roof: 0x3f4a32 },
};

/** The seller: jointed figure with apron and cap, invented. */
export function createCallerFigure(
  kit: StreetKit,
  face: [BufferGeometry, Material],
  kind: CallerKind,
): PosedFigure {
  const { round, cube } = kit.shapes;
  const look = LOOKS[kind];
  return kit.body({
    coat: look.coat,
    pants: look.pants,
    skin: SKIN,
    shoe: DARK,
    wide: 1.14,
    face,
    torso(torso) {
      torso.add(cube, look.apron, 0, 1.0, 0.17, 0.3, 0.52, 0.02);
    },
    head(head) {
      head
        .add(round, look.hair, 0, 0.14, -0.035, 0.222, 0.19, 0.2)
        .add(round, look.cap, 0, 0.245, -0.005, 0.245, 0.11, 0.26)
        .add(cube, look.cap, 0, 0.235, 0.135, 0.15, 0.018, 0.07, 0.15);
    },
  });
}

/** One hand beside the mouth while calling, otherwise both over the counter. */
export function callerPose(seconds: number, isCalling: boolean): UpperBodyPose {
  const sway = Math.sin(seconds * 1.3);
  return [
    [-0.55 + sway * 0.06, 0.1, -0.9, 0],
    isCalling ? [-1.25, 0.28, -2.0, -0.35] : [-0.55 - sway * 0.06, 0.1, -0.9, 0],
    [isCalling ? -0.14 : 0, 0.3 * Math.sin(seconds * 0.5)],
  ];
}

/** Bags of Magenbrot: pink pieces in clear bags, standing in rows. */
function addBags(model: PartList, { cube }: StandShapes): void {
  for (let i = 0; i < 7; i++) {
    const x = -0.75 + i * 0.25;
    model.add(cube, i % 2 ? 0xc4566a : 0x8a4a34, x, 1.1, 0.38, 0.18, 0.2, 0.1);
    model.add(cube, 0xf6f4ee, x, 1.22, 0.38, 0.1, 0.05, 0.06);
  }
}

/** The roasting drum with its pipe, and chestnuts on the counter. */
function addOven(model: PartList, { cube, rod, ball }: StandShapes): void {
  model
    .add(rod, DARK, -0.55, 1.2, 0.3, 0.56, 0.46, 0.56)
    .add(rod, 0xd8722a, -0.55, 1.02, 0.3, 0.58, 0.05, 0.58)
    .add(rod, 0x55585b, -0.55, 1.45, 0.3, 0.6, 0.04, 0.6)
    .add(rod, DARK, -0.82, 1.9, 0.15, 0.09, 1.1, 0.09)
    .add(cube, DARK_WOOD, 0.45, 1.01, 0.38, 0.7, 0.05, 0.34);
  for (let i = 0; i < 24; i++)
    model.add(
      ball,
      i % 3 ? 0x6b3a1f : 0x4a2712,
      0.17 + (i % 6) * 0.11,
      1.06,
      0.27 + (i % 4) * 0.07,
      0.09,
      0.07,
      0.09,
    );
  for (let i = 0; i < 9; i++)
    model.add(
      ball,
      0x4a2712,
      -0.72 + (i % 3) * 0.16,
      1.49,
      0.16 + Math.floor(i / 3) * 0.13,
      0.09,
      0.06,
      0.09,
    );
}

/** A wooden stall with a roof, its front towards +z. The seller stands behind the counter. */
function buildStall(model: PartList, shapes: StandShapes, kind: CallerKind): void {
  const { cube } = shapes;
  model.add(cube, WOOD, 0, 0.47, 0.3, 2.1, 0.94, 0.55).add(cube, DARK_WOOD, 0, 0.97, 0.32, 2.24, 0.06, 0.66);
  for (let i = -4; i <= 4; i++) model.add(cube, DARK_WOOD, i * 0.23, 0.47, 0.58, 0.012, 0.92, 0.012);
  for (const x of [-1.08, 1.08])
    for (const z of [-0.5, 0.55]) model.add(cube, DARK_WOOD, x, 1.18, z, 0.07, 2.36, 0.07);
  model
    .add(cube, LOOKS[kind].roof, 0, 2.5, -0.28, 2.45, 0.05, 0.75, -0.3)
    .add(cube, LOOKS[kind].roof, 0, 2.5, 0.38, 2.45, 0.05, 0.75, 0.3)
    .add(cube, WOOD, 0, 2.23, 0.59, 2.24, 0.3, 0.04);
  if (kind === 'magenbrot') addBags(model, shapes);
  else addOven(model, shapes);
}

/** The name in plain letters, no logo. */
function createSign(paint: PaintTexture, words: string): Mesh {
  const map = paint(512, 64, (pen, fill) => {
    fill(0, 0, 512, 64, '#fbf7ec');
    pen.fillStyle = '#3a2416';
    pen.font = 'bold 42px Georgia';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(words, 256, 34);
  });
  const sign = new Mesh(new PlaneGeometry(2.05, 0.26), new MeshStandardMaterial({ map, side: DoubleSide }));
  sign.position.set(0, 2.23, 0.62);
  return sign;
}

export function createStall(
  tools: { parts: () => PartList; shapes: StandShapes; paint: PaintTexture },
  kind: CallerKind,
  words: string,
): Group {
  const group = new Group();
  const model = tools.parts();
  buildStall(model, tools.shapes, kind);
  model.mesh(group);
  group.add(createSign(tools.paint, words));
  return group;
}

/** The paper bag in the player's hand. */
export function createChestnutBag(parts: () => PartList, { cube, ball }: StandShapes): Group {
  const bag = new Group();
  parts()
    .add(cube, 0xb9915f, 0, 0, 0, 0.11, 0.15, 0.08)
    .add(ball, 0x6b3a1f, -0.025, 0.09, 0, 0.055, 0.045, 0.055)
    .add(ball, 0x4a2712, 0.028, 0.085, 0.01, 0.055, 0.045, 0.055)
    .mesh(bag);
  bag.position.set(0, -0.66, 0.05);
  return bag;
}
