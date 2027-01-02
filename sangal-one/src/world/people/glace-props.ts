// What the player holds after buying at a kiosk, and the sellers
import { Group, type Object3D } from 'three';
import type { Figure, FigureKit, PartList } from './figure-kit';

const CONE = 0xc9924e;
const CUP = 0xf4f1ea;

export type GoodKind = 'glace' | 'coffee' | 'croissant';

/** Something to eat or drink, its colour is the one of the scoop, the coffee or the pastry */
export interface Good {
  kind: GoodKind;
  color: string;
}

const SHAPES: Record<GoodKind, (list: PartList, shapes: FigureKit['shapes'], color: number) => void> = {
  glace(list, { ball }, color) {
    list.bar(CONE, [0, -0.09, 0], [0, 0.04, 0], 0.045);
    list.add(ball, color, 0, 0.07, 0, 0.09, 0.09, 0.09);
  },
  coffee(list, { ball }, color) {
    list.bar(CUP, [0, -0.07, 0], [0, 0.05, 0], 0.085);
    list.add(ball, color, 0, 0.05, 0, 0.065, 0.012, 0.065);
  },
  croissant(list, { ball }, color) {
    list.add(ball, color, 0, 0.03, 0, 0.1, 0.08, 0.08);
    for (const side of [-1, 1]) {
      list.add(ball, color, side * 0.055, 0.015, 0.015, 0.08, 0.06, 0.06);
      list.add(ball, color, side * 0.095, -0.01, 0.035, 0.05, 0.04, 0.04);
    }
  },
};

/** Things for the hand of the player, one of them is shown */
export interface HeldThing {
  group: Group;
  show: (index: number) => void;
  /** Called while it is eaten, with the share that is left */
  shrinkTo?: (share: number) => void;
}

export const HELD_THING = 'held-thing';

/** Hidden until something is bought. */
export function createHand(items: readonly Object3D[]): Group {
  const group = new Group();
  group.add(...items);
  // The crowd batch would draw it without its colours and even when it is hidden
  group.traverse((part) => (part.userData.own = true));
  group.name = HELD_THING;
  group.visible = false;
  return group;
}

/** The goods of the kiosks */
export function createHeldGoods(kit: Pick<FigureKit, 'parts' | 'shapes'>, goods: readonly Good[]): HeldThing {
  const items = goods.map(({ kind, color }) => {
    const item = new Group();
    const list = kit.parts();
    SHAPES[kind](list, kit.shapes, Number.parseInt(color.slice(1), 16));
    list.mesh(item);
    return item;
  });
  const group = createHand(items);
  return {
    group,
    show(index) {
      group.visible = true;
      items.forEach((item, i) => {
        item.visible = i === index;
      });
    },
  };
}

export interface SellerLook {
  apron: number;
  hair: number;
  coat: number;
}

/** Invented seller with an apron */
export function createSeller(
  kit: Pick<FigureKit, 'body' | 'face' | 'shapes'>,
  { apron, hair, coat }: SellerLook,
): Figure {
  const { shapes } = kit;
  return kit.body({
    coat,
    pants: 0x35506b,
    skin: 0xe2b394,
    shoe: 0x2a2622,
    face: kit.face,
    torso(torso: PartList) {
      torso.add(shapes.cube, apron, 0, 1.05, 0.17, 0.32, 0.5, 0.02);
    },
    head(head: PartList) {
      head.add(shapes.ball, hair, 0, 0.21, -0.01, 0.23, 0.15, 0.24);
    },
  });
}
