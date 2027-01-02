// SANGAL ONE · Only the level "niedrig" adapts when the device is too slow. See app/quality/
import { PixelControl } from '../../../app/quality/pixel-control';
import { ShadowTimer } from '../../../app/quality/shadow-timer';
import { fitCamera, resizeRenderer } from '../../../world/rendering/view';
import { drawEverythingOnce } from '../../../world/rendering/warm-up';
import { detailScale } from '../../city/facades.js';
import { hero, people } from '../../people/people.js';
import { C, R, S } from '../renderer.js';
import { DETAIL, LEVEL } from './levels.js';

const LOW_STEPS = [
  [1.5, 1],
  [1.25, 1],
  [1, 0.8],
  [0.85, 0.6],
];
let pixels, shadows;

export const qualityStep = (ms) => pixels.measure(ms);
export const shadowTurn = (now) => shadows.update(R.shadowMap, now);

export function setup() {
  const isLow = LEVEL === 'niedrig';
  pixels = new PixelControl(isLow ? LOW_STEPS : [[DETAIL.pixels, 1]], isLow ? 1 : 0, ([ratio, detail]) => {
    detailScale.value = detail;
    resizeRenderer(R, ratio);
  });
  shadows = new ShadowTimer(DETAIL.gap);
  // A phone that is turned keeps its step
  window.onresize = () => {
    fitCamera(C);
    pixels.applyAgain();
  };
  window.onresize();
  drawEverythingOnce(R, S, C);
  // The scene itself never moves. Without this every place would be calculated again in every picture.
  // For the people batchCrowd() does it, and only for those in view
  S.matrixAutoUpdate = false;
  for (const { group } of [...people, hero]) group.matrixWorldAutoUpdate = false;
}
