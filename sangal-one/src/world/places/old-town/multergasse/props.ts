import type { BufferGeometry } from 'three';
import type { MultergasseContent } from '../../../../content/schemas/multergasse';
import type { Position } from '../../../../shared/geometry';
import { drawPicture, type PictureArea } from '../../../building-kit/picture-area';
import type { CommonShapes } from '../../../building-kit/common-shapes';
import { mainWall, METAL, STEEL, WOOD, type MultergasseSite } from './site';

type Prop = MultergasseContent['props'][number];
/** Box in metres around the prop: to the right, up and forward */
type DrawPart = (at: Position, size: Position, color: number, body?: BufferGeometry) => void;

/** A place in front of a shop */
interface PropPlace {
  part: DrawPart;
  /** Picture on both sides of a stand, `forward` metres before and behind its middle */
  pictures: (
    area: PictureArea,
    size: readonly [width: number, height: number],
    y: number,
    forward: number,
  ) => void;
  shapes: CommonShapes;
}

const SMALL_PROP_RADIUS_M = 0.35;
const CLOTH_COLORS = [0x2f3f57, 0xe3ddd0, 0x8a3f3f, 0x6f7f6a, 0xc9a56a, 0x9fb2c4, 0xd9a7b5];
const SHOE_COLORS = [0x7fd13b, 0xe2602b, 0x2b6fb5, 0x2b2b2e, 0xd94f8a, 0xf0c33c];

const colorOf = (colors: readonly number[], index: number) => colors[index % colors.length] ?? 0;

function drawShoeRack({ part }: PropPlace): void {
  part([0, 0.09, 0], [0.75, 0.08, 0.6], WOOD);
  part([0, 0.9, 0], [0.12, 1.6, 0.5], 0xf2f2ef);
  for (let level = 0; level < 5; level++) {
    const y = 0.35 + level * 0.29;
    part([0, y, 0], [0.7, 0.02, 0.5], 0xe9e9e6);
    for (let shoe = 0; shoe < 4; shoe++) {
      const right = shoe % 2 ? 0.22 : -0.22;
      const forward = shoe < 2 ? 0.14 : -0.12;
      part([right, y + 0.06, forward], [0.24, 0.1, 0.11], colorOf(SHOE_COLORS, level * 3 + shoe));
    }
  }
}

function drawClothesRail({ part }: PropPlace): void {
  for (const side of [-1, 1]) {
    part([side * 0.7, 0.75, 0], [0.04, 1.5, 0.04], STEEL);
    part([side * 0.7, 0.05, 0], [0.05, 0.05, 0.5], STEEL);
  }
  part([0, 1.5, 0], [1.44, 0.04, 0.04], STEEL);
  for (let item = 0; item < 12; item++)
    part(
      [-0.6 + item * 0.11, 1.05 + 0.03 * (item % 3), 0],
      [0.07, 0.8, 0.42],
      colorOf(CLOTH_COLORS, item * 3),
    );
}

function drawTable({ part, shapes }: PropPlace): void {
  part([0, 0.37, 0], [0.06, 0.74, 0.06], METAL);
  part([0, 0.02, 0], [0.44, 0.04, 0.44], METAL, shapes.cylinder);
  part([0, 0.75, 0], [0.66, 0.04, 0.66], 0xe9e1cb, shapes.cylinder);
  for (const side of [-1, 1]) {
    part([side * 0.68, 0.45, 0], [0.4, 0.05, 0.4], WOOD);
    part([side * 0.87, 0.72, 0], [0.04, 0.5, 0.38], WOOD);
    for (const forward of [-0.16, 0.16]) part([side * 0.68, 0.22, forward], [0.34, 0.44, 0.03], METAL);
  }
}

const PROPS: Record<Prop['type'], (place: PropPlace, prop: Prop, site: MultergasseSite) => void> = {
  board({ part, pictures }, prop, { sheet }) {
    const area = sheet.addText({ ...signText(prop), font: 'sans', width: 0.62, height: 0.86 });
    part([0, 0.62, 0], [0.7, 1, 0.07], STEEL);
    pictures(area, [0.62, 0.86], 0.66, 0.045);
    for (const side of [-1, 1]) part([0, 0.05, side * 0.2], [0.72, 0.06, 0.05], STEEL);
  },
  poster({ part, pictures }, prop, { sheet }) {
    const area = sheet.addText({ ...signText(prop), font: 'sans', width: 0.7, height: 1.3 });
    part([0, 1, 0], [0.78, 1.4, 0.05], STEEL);
    pictures(area, [0.7, 1.3], 1, 0.035);
    for (const side of [-1, 1]) part([side * 0.33, 0.14, 0], [0.05, 0.28, 0.5], STEEL);
  },
  shoeRack: drawShoeRack,
  clothesRail: drawClothesRail,
  bin({ part, shapes }) {
    part([0, 0.5, 0], [0.42, 1, 0.42], 0xb3b7b8, shapes.cylinder);
    part([0, 1.02, 0], [0.44, 0.05, 0.44], 0x55595a, shapes.cylinder);
  },
  bench({ part }) {
    for (const side of [-1, 1]) part([side * 0.75, 0.22, 0], [0.08, 0.44, 0.42], METAL);
    for (const forward of [-0.15, 0, 0.15]) part([0, 0.46, forward], [1.8, 0.05, 0.13], WOOD);
  },
  table: drawTable,
  planter({ part, shapes }) {
    part([0, 0.4, 0], [0.9, 0.8, 0.9], 0x8d7c6c, shapes.cylinder);
    part([0, 1.35, 0], [1.05, 1.3, 1.05], 0x35562c, shapes.leaf);
    part([0, 2.05, 0], [0.7, 0.9, 0.7], 0x41683a, shapes.leaf);
  },
};

function signText({ text, color, textColor }: Prop): { text: string; color?: string; textColor: string } {
  if (text === undefined || textColor === undefined)
    throw new Error('A sign in the Multergasse needs a text');
  return color === undefined ? { text, textColor } : { text, color, textColor };
}

/** Things in front of the shops */
export function drawProp(site: MultergasseSite, prop: Prop): void {
  const { batch, tools } = site;
  const frame = mainWall(site, prop.houseId);
  const [x, , z] = frame.at(prop.along, 0, 0.24 + prop.out);
  const [sine, cosine] = [Math.sin(frame.turn), Math.cos(frame.turn)];
  const part: DrawPart = ([right, y, forward], size, color, body) => {
    batch.box(
      [x + right * cosine + forward * sine, y, z - right * sine + forward * cosine],
      size,
      color,
      frame.turn,
      body,
    );
  };
  const pictures: PropPlace['pictures'] = (area, [width, height], y, forward) => {
    const level = tools.groundAt(x, z);
    for (const flip of [1, -1]) {
      const point = (right: number, pointY: number): Position => [
        x + right * flip * cosine + forward * flip * sine,
        level + pointY,
        z - right * flip * sine + forward * flip * cosine,
      ];
      const half = width / 2;
      drawPicture(batch, { material: site.sheet.material, area }, [
        point(-half, y - height / 2),
        point(half, y - height / 2),
        point(half, y + height / 2),
        point(-half, y + height / 2),
      ]);
    }
  };
  PROPS[prop.type]({ part, pictures, shapes: tools.shapes }, prop, site);
  tools.addObstacle({ x, z }, SMALL_PROP_RADIUS_M);
}
