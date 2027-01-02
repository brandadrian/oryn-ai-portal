// The Döner in the hand of the player: half a flatbread with its filling in paper, it gets smaller with the bites (FR-133)
import { Group } from 'three';
import type { FigureKit, PartList } from './figure-kit';
import { createHand, type HeldThing } from './glace-props';

const BREAD = 0xd9a55e;
const CRUST = 0xb9803f;
const MEAT = 0x8a4f2a;
const PAPER = 0xf4f1ea;
const BITES = 7;
/** What is left above the paper before the last bite */
const SMALLEST = 0.25;
const PAPER_TOP = -0.01;
/** Places of the filling along the open edge of the bread */
const FILLING_X = [-0.062, -0.042, -0.02, 0.002, 0.022, 0.044, 0.064];

function addBread(list: PartList, { ball }: FigureKit['shapes']): void {
  for (const side of [-1, 1]) {
    list.add(ball, BREAD, 0, 0.035, side * 0.026, 0.19, 0.15, 0.026, side * 0.14);
    list.add(ball, CRUST, 0, 0.035, side * 0.031, 0.165, 0.125, 0.024, side * 0.14);
  }
}

function addFilling(list: PartList, { ball }: FigureKit['shapes'], colors: readonly number[]): void {
  list.add(ball, MEAT, 0, 0.055, 0, 0.16, 0.12, 0.05);
  FILLING_X.forEach((x, i) => {
    const color = colors[i % colors.length] ?? MEAT;
    const up = 0.112 - Math.abs(x) * 0.5;
    list.add(ball, color, x, up, (i % 2 ? 1 : -1) * 0.009, 0.042, 0.026, 0.036, 0, 0, i * 0.7);
    list.add(ball, MEAT, x + 0.01, up - 0.008, (i % 2 ? -1 : 1) * 0.013, 0.04, 0.02, 0.026, 0, 0, -i * 0.5);
  });
}

/** How high the bread still is for the share that is left, it changes bite by bite. */
export const heightAfterBites = (share: number): number =>
  SMALLEST + (1 - SMALLEST) * (Math.ceil(share * BITES) / BITES);

/** `fillings` has the colours of the filling for each kind */
export function createHeldDoener(
  kit: Pick<FigureKit, 'parts' | 'shapes'>,
  fillings: readonly (readonly string[])[],
): HeldThing {
  const items = fillings.map((colors) => {
    const item = new Group();
    const list = kit.parts();
    addBread(list, kit.shapes);
    addFilling(
      list,
      kit.shapes,
      colors.map((color) => Number.parseInt(color.slice(1), 16)),
    );
    list.mesh(item);
    item.position.y = PAPER_TOP;
    return item;
  });
  const paper = new Group();
  kit.parts().add(kit.shapes.ball, PAPER, 0, -0.015, 0, 0.175, 0.13, 0.082).mesh(paper);
  const hand = createHand([...items, paper]);
  return {
    group: hand,
    show(index) {
      hand.visible = true;
      items.forEach((item, i) => {
        item.visible = i === index;
        item.scale.y = 1;
      });
    },
    shrinkTo(share) {
      for (const item of items) item.scale.y = heightAfterBites(share);
    },
  };
}
