/** What a vehicle sounds like. */
export interface VehicleSound {
  kind: string;
  /** Metres per second. */
  topSpeed: number;
  /** Pitch of the engine, 1 for a normal car. */
  tone: number;
  /** Makes its own sounds instead of engine and horn. */
  hasOwnSounds: boolean;
}

export interface EngineSound {
  hertz: number;
  cutoff: number;
  volume: number;
  tremble: number;
}

const IDLE_BELOW_SPEED = 0.3;

/** `push` is 1 while the driver accelerates. */
export function engineSound(
  { topSpeed, tone }: Pick<VehicleSound, 'topSpeed' | 'tone'>,
  gears: number,
  speed: number,
  push: number,
  loudness: number,
): EngineSound {
  const inGears = (Math.abs(speed) / topSpeed) * gears;
  const gear = Math.min(gears - 1, Math.floor(inGears));
  const withinGear = Math.min(1.1, inGears - gear);
  const revs = Math.abs(speed) < IDLE_BELOW_SPEED ? 0 : 0.25 + withinGear * 0.55 + gear * 0.05;
  return {
    hertz: (38 + revs * 78) * (0.55 + tone * 0.5),
    cutoff: 190 + revs * 620 + push * 260,
    volume: loudness * (0.045 + revs * 0.05 + push * 0.03),
    tremble: loudness * 0.014,
  };
}

/** Tyres squeal once the car slides sideways. */
export const squealVolume = (slide: number): number =>
  Math.min(0.06, Math.max(0, Math.abs(slide) - 1.6) * 0.03);

export const rollingVolume = (speed: number): number => Math.min(0.03, Math.abs(speed) * 0.002);

/** The entry of a kind of vehicle, or the usual one. */
export const forVehicle = <Value>(list: Record<string, Value> & { usual: Value }, kind: string): Value =>
  list[kind] ?? list.usual;
