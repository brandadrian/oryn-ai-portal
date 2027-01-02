// SANGAL ONE · Only the level "niedrig" adapts when the device is too slow. See app/quality/
import { parts } from '../../parts.js';
import { PixelControl } from '../../../app/quality/pixel-control';
import { ShadowTimer } from '../../../app/quality/shadow-timer';
import { fitCamera, resizeRenderer } from '../../../world/rendering/view';
import { drawEverythingOnce } from '../../../world/rendering/warm-up';

const LOW_STEPS = [
  [1.5, 1],
  [1.25, 1],
  [1, 0.8],
  [0.85, 0.6],
];
let pixels, shadows;

export const qualityStep = (ms) => pixels.measure(ms);
export const shadowTurn = (now) => shadows.update(parts.renderer.R.shadowMap, now);

export function setup() {
  const isLow = parts.levels.LEVEL === 'niedrig';
  pixels = new PixelControl(
    isLow ? LOW_STEPS : [[parts.levels.DETAIL.pixels, 1]],
    isLow ? 1 : 0,
    ([ratio, detail]) => {
      parts.facades.detailScale.value = detail;
      resizeRenderer(parts.renderer.R, ratio);
    },
  );
  shadows = new ShadowTimer(parts.levels.DETAIL.gap);
  // A phone that is turned keeps its step
  window.onresize = () => {
    fitCamera(parts.renderer.C);
    pixels.applyAgain();
  };
  window.onresize();
  drawEverythingOnce(parts.renderer.R, parts.renderer.S, parts.renderer.C);
  // The scene itself never moves. Without this every place would be calculated again in every picture.
  // For the people batchCrowd() does it, and only for those in view
  parts.renderer.S.matrixAutoUpdate = false;
  for (const { group } of [...parts.people.people, parts.people.hero]) group.matrixWorldAutoUpdate = false;
}
