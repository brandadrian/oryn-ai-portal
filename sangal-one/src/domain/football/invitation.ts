export type InvitationState = 'apart' | 'asked' | 'playing' | 'declined';

const ASKING_DISTANCE = 15;
/** So far away the visit is over, and the next one begins with the question again. */
const VISIT_DISTANCE = 40;

/** Asks somebody who arrives on foot once per visit whether they want to play along. */
export class Invitation {
  #state: InvitationState = 'apart';

  get state(): InvitationState {
    return this.#state;
  }

  /** `distance` is the one to the goal or to the passer, whichever is nearer. Returns true after a change. */
  update(distance: number, isOnFoot: boolean): boolean {
    const before = this.#state;
    if (before === 'apart') {
      if (isOnFoot && distance < ASKING_DISTANCE) this.#state = 'asked';
    } else if (distance > VISIT_DISTANCE) {
      this.#state = 'apart';
    }
    return this.#state !== before;
  }

  /** The player has stopped. The question comes again at the next visit. */
  end(): void {
    if (this.#state === 'playing') this.#state = 'declined';
  }

  /** Asks again in the same visit, for somebody who has just taken on the mission. */
  renew(): void {
    if (this.#state === 'declined') this.#state = 'apart';
  }

  answer(isPlaying: boolean): void {
    if (this.#state === 'asked') this.#state = isPlaying ? 'playing' : 'declined';
  }
}
