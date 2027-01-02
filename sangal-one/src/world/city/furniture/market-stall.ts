import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { drawPicture } from '../../building-kit/picture-area';
import type { Corners } from '../../building-kit/face-batch';
import type { Size } from '../../building-kit/shape-builder';
import type { TurnedPlace } from './turned-box';

const LENGTH_M = 4.1;
const CREAM = 0xfff3dc;
const PICTURES = { count: 4, padding: 0.005 };

export interface MarketStall {
  at: TurnedPlace;
  /** Row in the picture of the goods, from 0 to 3 */
  goods: number;
  color: number;
  /** Picture with four rows of fruit and vegetables */
  goodsMaterial: Material;
  /** Coloured cloth, the same colour always gives the same material */
  awning: (color: number) => Material;
}

/** What is needed for every part of one stall. Places are a share of the length, upwards and to the front. */
class StallDrawer {
  readonly stall: MarketStall;
  readonly batch: CityBatch;

  constructor(batch: CityBatch, stall: MarketStall) {
    this.batch = batch;
    this.stall = stall;
  }

  place(share: number, up: number, front: number): Position {
    const [x, z, turn] = this.stall.at;
    const along = (share - 0.5) * LENGTH_M;
    return [
      x + along * Math.cos(turn) + front * Math.sin(turn),
      up,
      z - along * Math.sin(turn) + front * Math.cos(turn),
    ];
  }

  part([share, up, front]: readonly [number, number, number], size: Size, color: number): void {
    this.batch.box(this.place(share, up, front), size, color, this.stall.at[2]);
  }

  goods(corners: Corners): void {
    const { goods, goodsMaterial } = this.stall;
    const top = 1 - goods / PICTURES.count - PICTURES.padding;
    const area = {
      left: PICTURES.padding,
      right: 1 - PICTURES.padding,
      top,
      bottom: top - 1 / PICTURES.count + PICTURES.padding * 2,
    };
    drawPicture(this.batch, { material: goodsMaterial, area }, corners);
  }
}

/** Market stall with goods and price boards on both sides and a striped roof. */
export function drawMarketStall(
  batch: CityBatch,
  addObstacle: PlaceTools['addObstacle'],
  stall: MarketStall,
): void {
  const drawer = new StallDrawer(batch, stall);
  for (const end of [-1, 1]) drawEnd(drawer, end);
  for (const front of [-0.95, 0.95])
    for (const share of [0.04, 0.96]) drawer.part([share, 1.28, front], [0.055, 2.56, 0.055], 0xc7b590);
  for (const side of [-1, 1]) {
    drawCounter(drawer, side);
    drawRoof(drawer, side);
    for (let i = 0; i < 5; i++) {
      const [x, , z] = drawer.place(0.1 + 0.2 * i, 1.02, 0.76 * side);
      addObstacle({ x, z }, 0.52);
    }
  }
}

function drawEnd(drawer: StallDrawer, end: number): void {
  const share = end === 1 ? 1 : 0;
  const { batch, stall } = drawer;
  batch.triangle(stall.awning(stall.color), [
    drawer.place(share, 2.4, -1.45),
    drawer.place(share, 3, 0),
    drawer.place(share, 2.4, 1.45),
  ]);
  drawer.part([share, 2.31, 0], [0.055, 0.19, 2.9], 0xf9eedb);
  drawer.part([share, 0.6, 0], [0.09, 1.1, 2.14], 0xa37b52);
  const corner = (across: number, up: number) => drawer.place(share + end * 0.013, up, (across - 0.5) * 2.1);
  drawer.goods([corner(0, 0.61), corner(1, 0.61), corner(1, 1.12), corner(0, 1.12)]);
  for (let board = 0; board < 4; board++)
    drawer.part([share, 0.12 + board * 0.124, 0], [0.124, 0.105, 2.12], 0xbf915e);
}

function drawCounter(drawer: StallDrawer, side: number): void {
  drawer.part([0.5, 0.54, 0.72 * side], [4.05, 0.94, 0.68], 0x97623a);
  drawer.part([0.5, 0.62, 1.07 * side], [4, 0.63, 0.025], drawer.stall.color);
  for (const share of [0.1, 0.37, 0.61, 0.9]) drawPriceBoard(drawer, share, side);
  for (let i = 0; i < 6; i++) drawer.part([i / 6 + 0.08, 0.78, 1.092 * side], [0.605, 0.03, 0.015], 0xffedce);
  const corner = (across: number, up: number) =>
    drawer.place(side > 0 ? across : 1 - across, 0.87 + up * 0.48, (1.14 - up * 0.73) * side);
  drawer.goods([corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)]);
}

function drawPriceBoard(drawer: StallDrawer, share: number, side: number): void {
  drawer.part([share, 1.3, 0.9 * side], [0.04, 0.53, 0.04], 0x58442d);
  drawer.part([share, 1.46, 0.9 * side], [0.42, 0.27, 0.042], 0x282a26);
  for (let line = 0; line < 3; line++)
    drawer.part([share, 1.52 - line * 0.06, 0.927 * side], [0.21 - line * 0.04, 0.009, 0.009], 0xf5f3eb);
}

function drawRoof(drawer: StallDrawer, side: number): void {
  const { batch, stall } = drawer;
  for (let i = 0; i < 8; i++) {
    const color = i % 2 ? stall.color : CREAM;
    const [left, right] = [i / 8, (i + 1) / 8];
    batch.quad(stall.awning(color), [
      drawer.place(left, 2.4, 1.45 * side),
      drawer.place(right, 2.4, 1.45 * side),
      drawer.place(right, 3, 0),
      drawer.place(left, 3, 0),
    ]);
    drawer.part([(i + 0.5) / 8, 2.305, 1.45 * side], [0.515, 0.19, 0.026], color);
  }
}
