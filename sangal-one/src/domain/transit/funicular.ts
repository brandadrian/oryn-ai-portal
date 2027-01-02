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

export type Station = 'valley' | 'top';

export interface Trip {
  to: Station;
  /** The player is in the car. Otherwise it comes because somebody called it */
  isRide: boolean;
}

export const otherStation = (station: Station): Station => (station === 'valley' ? 'top' : 'valley');

/** The one car of the line: where it stands or goes */
export class FunicularLine {
  readonly #times: { ride: RideTimes; call: RideTimes };
  #at: Station = 'valley';
  #trip: Trip | null = null;
  #elapsed = 0;

  constructor(times: { ride: RideTimes; call: RideTimes }) {
    this.#times = times;
  }

  get trip(): Readonly<Trip> | null {
    return this.#trip;
  }

  /** The car stands here with open doors */
  isWaitingAt(station: Station): boolean {
    return !this.#trip && this.#at === station;
  }

  /** Full seconds until the doors open at the end of the trip, 0 while the car stands */
  get secondsLeft(): number {
    return this.#trip ? Math.max(0, Math.ceil(this.#timesOfTrip.seconds - this.#elapsed)) : 0;
  }

  /** The player rides to the other station. False if the car is not free */
  ride(): boolean {
    return this.#start({ to: otherStation(this.#at), isRide: true });
  }

  /** The button at a station. False if the car is there already or on its way */
  call(to: Station): boolean {
    return this.#at !== to && this.#start({ to, isRide: false });
  }

  /** Ends a trip at once, the car is back where it started */
  cancel(): void {
    this.#trip = null;
  }

  /** `height` is 0 in the valley and 1 at the top, `arrived` is set in the one step that ends a trip */
  update(seconds: number): { doors: number; height: number; arrived: Trip | null } {
    const trip = this.#trip;
    if (!trip) return { doors: 1, height: this.#at === 'top' ? 1 : 0, arrived: null };
    this.#elapsed += seconds;
    const { doors, progress, isOver } = rideMoment(this.#timesOfTrip, this.#elapsed);
    if (isOver) {
      this.#at = trip.to;
      this.#trip = null;
    }
    return { doors, height: trip.to === 'top' ? progress : 1 - progress, arrived: isOver ? trip : null };
  }

  get #timesOfTrip(): RideTimes {
    return this.#trip?.isRide ? this.#times.ride : this.#times.call;
  }

  #start(trip: Trip): boolean {
    if (this.#trip) return false;
    this.#trip = trip;
    this.#elapsed = 0;
    return true;
  }
}
