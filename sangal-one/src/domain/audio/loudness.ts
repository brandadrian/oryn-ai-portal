import type { Point } from '../../shared/geometry';

export type VolumeKind = 'all' | 'sfx' | 'radio';
/** Slider positions from 0 to 100. */
export type Volumes = Record<VolumeKind, number>;

const NORMAL_VOLUME = 70;
const VOICE_GAIN = 1.15;
const WIDEST_PAN = 0.6;
/** Closer than this a voice moves to the middle, otherwise it would jump from ear to ear. */
const PAN_DISTANCE = 4;

/** Gain of a slider position. Ears hear steps in loudness, not in gain, hence the curve. */
export const gainOf = (volume: number): number => (volume / NORMAL_VOLUME) ** 1.6;

/** 1 at the source, 0 from `range` metres on. */
export const nearness = (distance: number, range: number): number => Math.max(0, 1 - distance / range) ** 2;

/** Gain and side (-1 left, 1 right) of a voice at `source` for a listener who looks towards `heading`. */
export function placeVoice(
  source: Point,
  listener: Point & { heading: number },
  range: number,
): { gain: number; pan: number } {
  const x = source.x - listener.x;
  const z = source.z - listener.z;
  const distance = Math.hypot(x, z);
  const gain = VOICE_GAIN * nearness(distance, range);
  if (distance <= 0.5) return { gain, pan: 0 };
  const side = (x * Math.cos(listener.heading) + z * Math.sin(listener.heading)) / distance;
  return { gain, pan: WIDEST_PAN * side * Math.min(1, distance / PAN_DISTANCE) };
}
