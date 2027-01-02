// The ride of the funicular as time goes by: doors close, the car rides, doors open

export interface RideTimes {
  /** From the moment the doors start to close until they are open again */
  seconds: number;
  doorSeconds: number;
  /** Time to reach full speed and to stop again */
  rampSeconds: number;
}

export interface RideMoment {
  /** 0 closed to 1 open */
  doors: number;
  /** 0 at the start to 1 at the end of the way */
  progress: number;
  isOver: boolean;
}

const clamp = (value: number): number => Math.max(0, Math.min(1, value));

/** Share of the way after `time` of `total` seconds, speeding up and braking evenly */
function wayAfter(time: number, total: number, ramp: number): number {
  const speed = 1 / (total - ramp);
  if (time < ramp) return (speed * time * time) / (2 * ramp);
  if (time > total - ramp) return 1 - (speed * (total - time) ** 2) / (2 * ramp);
  return speed * (time - ramp / 2);
}

export function rideMoment({ seconds, doorSeconds, rampSeconds }: RideTimes, elapsed: number): RideMoment {
  const driving = seconds - 2 * doorSeconds;
  const time = Math.max(0, Math.min(driving, elapsed - doorSeconds));
  const closing = 1 - clamp(elapsed / doorSeconds);
  const opening = clamp((elapsed - (seconds - doorSeconds)) / doorSeconds);
  return {
    doors: Math.max(closing, opening),
    progress: wayAfter(time, driving, rampSeconds),
    isOver: elapsed >= seconds,
  };
}
