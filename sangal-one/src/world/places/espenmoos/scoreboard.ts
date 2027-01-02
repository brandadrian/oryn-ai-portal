import type { MeshStandardMaterial } from 'three';
import type { EspenmoosContent, PitchContent } from '../../../content/schemas/espenmoos';
import type { Position } from '../../../shared/geometry';
import { paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { placeOnPitch } from './pitch-place';
import { block, heightAt, put, type Ground } from './site';

export function createScoreSurface({
  home,
  away,
  score,
}: EspenmoosContent['scoreboard']): MeshStandardMaterial {
  return createSurface(
    paintTexture(256, 112, (context, fill) => {
      fill(0, 0, 256, 112, '#1b2723');
      context.fillStyle = '#f0ede0';
      context.font = 'bold 20px Arial';
      context.fillText(home, 22, 28);
      context.fillText(away, 170, 28);
      context.font = 'bold 62px Arial';
      context.fillStyle = '#ffd34a';
      context.fillText(score, 58, 92);
    }),
  );
}

/** Scoreboard west of the lawn, turned to its middle */
export function drawScoreboard(ground: Ground, lawn: PitchContent, surface: MeshStandardMaterial): void {
  const [x, z] = placeOnPitch(lawn, -57, 18);
  const turn = Math.atan2(lawn.centre[0] - x, lawn.centre[1] - z);
  const foot = heightAt(ground, x, z);
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  for (const along of [-1.5, 1.5])
    put(ground, 'part', [x + along * cos, foot + 1.7, z - along * sin], [0.12, 3.4, 0.12], {
      turn,
      color: 0x6f7674,
    });
  put(ground, 'part', [x, foot + 3, z], [4, 1.8, 0.18], { turn, color: 0x1f2b26 });
  const corner = (across: number, up: number): Position => [
    x + across * 1.9 * cos + 0.12 * sin,
    foot + 3 + up * 0.82,
    z - across * 1.9 * sin + 0.12 * cos,
  ];
  ground.batch.quad(surface, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], 1, 1);
  block(ground, x, z, 1.6);
}
