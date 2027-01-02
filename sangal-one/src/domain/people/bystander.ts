/** What the rules need to know about somebody who walks through the city and may have to step aside. */
export interface Bystander {
  /** Detour away from the usual path. */
  ox?: number;
  oz?: number;
  /** Time lost while waiting, in milliseconds. */
  lag?: number;
  still?: number;
  scare?: number;
  hop?: number;
  vy?: number;
  face?: number;
  waits?: boolean;
  inside?: boolean;
  turn?: boolean;
}

/** A bystander after the first reaction, when every field has a value. */
export type ReactingBystander = Bystander &
  Required<Pick<Bystander, 'ox' | 'oz' | 'lag' | 'still' | 'scare' | 'hop' | 'vy' | 'face' | 'waits'>>;

export function makeReacting(person: Bystander): asserts person is ReactingBystander {
  if (person.ox !== undefined) return;
  Object.assign(person, {
    ox: 0,
    oz: 0,
    lag: 0,
    still: 0,
    scare: 0,
    hop: 0,
    vy: 0,
    face: 0,
    waits: false,
  });
}

/** The part of a vehicle that matters for people. Angle `a` points the way the vehicle drives. */
export interface VehicleBody {
  x: number;
  z: number;
  a: number;
  v: number;
  type: { hl: number; hw: number };
}
