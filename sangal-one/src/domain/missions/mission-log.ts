import type { Mission, MissionPlace, MissionsContent, MissionStep } from '../../content/schemas/missions';
import { distanceBetween, type Point } from '../../shared/geometry';

export type MissionState = 'open' | 'running' | 'done';

/** What is kept for the next visit. The ids are names, so that a changed mission does not break old progress. */
export interface MissionProgress {
  done: string[];
  running: string | null;
}

export interface MissionScore {
  hits: number;
  tries: number;
}

type GameStep = Extract<MissionStep, { type: 'miniGame' }>;

const NO_SCORE: MissionScore = { hits: 0, tries: 0 };

/** Which missions are open, running or done. One runs at a time and goes on step by step. */
export class MissionLog {
  readonly missions: readonly Mission[];
  readonly #places: MissionsContent['places'];
  readonly #keep: (progress: MissionProgress) => void;
  readonly #done: Set<string>;
  #running: Mission | null;
  #step = 0;
  #score = NO_SCORE;

  constructor(
    content: Pick<MissionsContent, 'missions' | 'places'>,
    progress: MissionProgress,
    keep: (progress: MissionProgress) => void,
  ) {
    this.missions = content.missions;
    this.#places = content.places;
    this.#keep = keep;
    this.#done = new Set(progress.done);
    this.#running = this.#find(progress.running);
  }

  get running(): Mission | null {
    return this.#running;
  }

  get step(): MissionStep | null {
    return this.#running?.steps[this.#step] ?? null;
  }

  /** Where the current step leads, or null. */
  get target(): MissionPlace | null {
    return this.step ? this.#placeOf(this.step) : null;
  }

  get score(): MissionScore {
    return this.#score;
  }

  stateOf({ id }: Mission): MissionState {
    if (this.#running?.id === id) return 'running';
    return this.#done.has(id) ? 'done' : 'open';
  }

  /** The first place of a mission, for the way straight there. */
  firstPlaceOf(mission: Mission): MissionPlace | null {
    const [first] = mission.steps;
    return first ? this.#placeOf(first) : null;
  }

  /** The mission that plays this game, for somebody who starts it at the place itself. */
  missionWith(game: string): Mission | null {
    const plays = (step: MissionStep) => step.type === 'miniGame' && step.game === game;
    return this.missions.find(({ steps }) => steps.some(plays)) ?? null;
  }

  /** True while the current step is this game. */
  isAt(game: string): boolean {
    return this.#gameStep(game) !== null;
  }

  start(id: string): void {
    this.#run(this.#find(id));
  }

  /** Costs nothing: the mission can be started again at any time. */
  stop(): void {
    this.#run(null);
  }

  /** The player has arrived somewhere. Returns true if that was the aim of the step. */
  arrive(player: Point): boolean {
    const { step, target } = this;
    if (step?.type !== 'goTo' || !target || distanceBetween(target, player) > step.radius) return false;
    this.#goOn();
    return true;
  }

  /** One more try in a game. After a full round the next one begins, what was hit stays. */
  countTry(game: string): void {
    const step = this.#gameStep(game);
    if (!step) return;
    const { hits, tries } = this.#score;
    this.#score = { hits, tries: tries >= step.tries ? 1 : tries + 1 };
  }

  /** One more hit in a game. Returns the mission if it is done with that. */
  countHit(game: string): Mission | null {
    const step = this.#gameStep(game);
    if (!step) return null;
    this.#score = { ...this.#score, hits: this.#score.hits + 1 };
    if (this.#score.hits < step.goal) return null;
    return this.#goOn();
  }

  /** The text for the screen while a game is played, or null. */
  scoreText(game: string): string | null {
    const step = this.#gameStep(game);
    if (!step) return null;
    const values = { ...this.#score, of: step.tries };
    return Object.entries(values).reduce(
      (text, [name, value]) => text.replace(`{${name}}`, String(value)),
      step.score,
    );
  }

  /** Next step. Returns the mission if this was the last one. */
  #goOn(): Mission | null {
    const mission = this.#running;
    this.#step += 1;
    this.#score = NO_SCORE;
    if (!mission || this.step) return null;
    this.#done.add(mission.id);
    this.#run(null);
    return mission;
  }

  #run(mission: Mission | null): void {
    this.#running = mission;
    this.#step = 0;
    this.#score = NO_SCORE;
    this.#keep({ done: [...this.#done], running: mission?.id ?? null });
  }

  #gameStep(game: string): GameStep | null {
    const { step } = this;
    return step?.type === 'miniGame' && step.game === game ? step : null;
  }

  #find(id: string | null): Mission | null {
    return this.missions.find((mission) => mission.id === id) ?? null;
  }

  #placeOf({ place }: MissionStep): MissionPlace | null {
    return this.#places[place] ?? null;
  }
}
