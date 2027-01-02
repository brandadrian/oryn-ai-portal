import type { MeshStandardMaterial } from 'three';
import type { PitchContent } from '../../../content/schemas/espenmoos';
import type { Position } from '../../../shared/geometry';
import { placeOnPitch } from './pitch-place';
import { block, heightAt, put, type Ground } from './site';

const WHITE = 0xf7f8f6;
const POST_M = 3.66;

/** Goal with posts and net at one end of a pitch */
function drawGoal(ground: Ground, pitch: PitchContent, side: number, net: MeshStandardMaterial): void {
  const { batch } = ground;
  const at = (across: number, height: number, deep = 0): Position => {
    const [x, z] = placeOnPitch(pitch, side * (pitch.width / 2 + deep), across);
    return [x, heightAt(ground, x, z) + height, z];
  };
  const turn = -Math.atan2(pitch.axis[1], pitch.axis[0]) + Math.PI / 2;
  const bar = (place: Position, size: readonly [number, number, number]): void => {
    put(ground, 'part', place, size, { turn, color: WHITE });
  };
  for (const across of [-POST_M, POST_M]) {
    bar(at(across, 1.25), [0.12, 2.5, 0.12]);
    bar(at(across, 0.9, 1.9), [0.05, 1.8, 0.05]);
    block(ground, at(across, 0)[0], at(across, 0)[2], 0.18);
    batch.quad(net, [at(across, 0), at(across, 0, 1.9), at(across, 1.8, 1.9), at(across, 2.44)], 3.8, 4);
  }
  bar(at(0, 2.48), [7.44, 0.12, 0.12]);
  batch.quad(
    net,
    [at(-POST_M, 0, 1.9), at(POST_M, 0, 1.9), at(POST_M, 1.8, 1.9), at(-POST_M, 1.8, 1.9)],
    14,
    3.6,
  );
  batch.quad(net, [at(-POST_M, 1.8, 1.9), at(POST_M, 1.8, 1.9), at(POST_M, 2.44), at(-POST_M, 2.44)], 14, 4);
}

/** Corner flags at one end */
function drawFlags(ground: Ground, pitch: PitchContent, side: number): void {
  for (const end of [-1, 1]) {
    const [x, z] = placeOnPitch(pitch, (side * pitch.width) / 2, (end * pitch.height) / 2);
    const y = heightAt(ground, x, z);
    put(ground, 'part', [x, y + 0.75, z], [0.04, 1.5, 0.04], { turn: 0, color: 0xe9e6d8 });
    put(ground, 'part', [x + 0.18, y + 1.35, z], [0.34, 0.26, 0.02], { turn: 0, color: 0xe2b53a });
  }
}

export function drawGoals(ground: Ground, pitches: readonly PitchContent[], net: MeshStandardMaterial): void {
  for (const pitch of pitches)
    for (const side of [-1, 1]) {
      drawGoal(ground, pitch, side, net);
      drawFlags(ground, pitch, side);
    }
}
