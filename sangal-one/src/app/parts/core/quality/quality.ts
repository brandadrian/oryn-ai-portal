// Only the level "niedrig" adapts when the device is too slow. See app/quality/
import type { Object3D } from 'three';
import { fitCamera, resizeRenderer } from '../../../../world/rendering/view';
import { drawEverythingOnce } from '../../../../world/rendering/warm-up';
import { PixelControl, type PixelStep } from '../../../quality/pixel-control';
import { ShadowTimer } from '../../../quality/shadow-timer';
import { parts } from '../../parts';

const LOW_STEPS: readonly PixelStep[] = [
  [1.5, 1],
  [1.25, 1],
  [1, 0.8],
  [0.85, 0.6],
];
let pixels: PixelControl;
let shadows: ShadowTimer;

/** Takes the time since the last picture in milliseconds. */
export function qualityStep(gap: number): void {
  pixels.measure(gap);
}

export function shadowTurn(now: number): void {
  shadows.update(parts.renderer.R.shadowMap, now);
}

function applyStep([ratio, detail]: PixelStep): void {
  parts.facades.detailScale.value = detail;
  resizeRenderer(parts.renderer.R, ratio);
}

export function setup(): void {
  const { LEVEL, DETAIL } = parts.levels;
  const { R: renderer, S: scene, C: camera } = parts.renderer;
  const isLow = LEVEL === 'niedrig';
  pixels = new PixelControl(isLow ? LOW_STEPS : [[DETAIL.pixels, 1]], isLow ? 1 : 0, applyStep);
  shadows = new ShadowTimer(DETAIL.gap);
  // A phone that is turned keeps its step
  const fitWindow = () => {
    fitCamera(camera);
    pixels.applyAgain();
  };
  window.onresize = fitWindow;
  fitWindow();
  drawEverythingOnce(renderer, scene, camera);
  // The scene itself never moves. Without this every place would be calculated again in every picture.
  // For the people batchCrowd() does it, and only for those in view
  scene.matrixAutoUpdate = false;
  const crowd: { people: readonly { group: Object3D }[]; hero: { group: Object3D } } = parts.people;
  for (const { group } of [...crowd.people, crowd.hero]) group.matrixWorldAutoUpdate = false;
}
