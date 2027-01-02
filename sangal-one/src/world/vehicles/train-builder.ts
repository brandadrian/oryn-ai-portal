import { createBodywork, type Bodywork } from './bodywork';
import type { BodyBuilder, BoxArgs } from './train-model';

/** The bodywork of the road vehicles for trains, whose boxes are written as a row of numbers */
export function createTrainBuilder(): BodyBuilder {
  const { block, pair, finish, side, flat, wheels } = createBodywork();
  const inOneRow =
    (add: Bodywork['block']) =>
    (color: number, ...[x, y, z, width, height, depth, tilt]: BoxArgs): void => {
      add(color, [x, y, z], [width, height, depth], tilt);
    };
  return { side, flat, wheels, block: inOneRow(block), pair: inOneRow(pair), done: finish };
}
