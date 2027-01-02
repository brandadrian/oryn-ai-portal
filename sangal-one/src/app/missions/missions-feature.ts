import type { MissionPlace, MissionsContent } from '../../content/schemas/missions';
import { MissionLog } from '../../domain/missions/mission-log';
import { distanceBetween, type Point } from '../../shared/geometry';
import { MissionSign } from '../../ui/missions/mission-sign';
import type { JobBook } from '../../ui/phone/jobs-view';
import { Signpost } from '../../world/missions/signpost';
import type { FigureKit } from '../../world/people/figure-kit';
import { MissionMemory } from './mission-memory';

/** What the missions need from the rest of the game. */
export interface MissionsWorld {
  addToScene: FigureKit['addToScene'];
  /** `angle` 0 looks north, a quarter turn east. */
  player: () => Point & { angle: number };
  groundAt: (x: number, z: number) => number;
  /** True while a menu covers the game. */
  isPaused: () => boolean;
  jumpTo: (place: MissionPlace['direct']) => void;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
}

/** What a short game tells the missions. */
export interface MissionGameLink {
  /** Somebody plays: this starts the mission, or goes on with it. */
  join: () => void;
  /** True while the running mission waits for somebody to play. */
  isWanted: () => boolean;
  countTry: () => void;
  /** Returns the last sentence if the mission is done with this hit. */
  countHit: () => string | null;
  /** Walking away ends the round, the mission stays open. */
  leave: () => void;
}

/** The missions of the game: what runs, where it goes and how far it is. */
export class MissionsFeature {
  readonly log: MissionLog;
  readonly jobs: JobBook;
  readonly #world: MissionsWorld;
  readonly #sign = new MissionSign();
  readonly #signpost = new Signpost();
  #played: string | null = null;

  constructor(content: MissionsContent, world: MissionsWorld) {
    this.#world = world;
    const memory = new MissionMemory(world.storage);
    this.log = new MissionLog(content, memory.read(), (progress) => {
      memory.keep(progress);
    });
    this.jobs = this.#createJobBook(content.labels);
    world.addToScene(this.#signpost.group);
  }

  /** The mark for both maps, or null. */
  get target(): MissionPlace | null {
    return this.#played ? null : this.log.target;
  }

  linkOf(game: string): MissionGameLink {
    const { log } = this;
    return {
      join: () => {
        const mission = log.missionWith(game);
        if (mission && log.running !== mission) log.start(mission.id);
        this.#played = game;
        log.arrive(this.#world.player());
      },
      isWanted: () => !this.#played && log.isAt(game),
      countTry: () => {
        log.countTry(game);
      },
      countHit: () => log.countHit(game)?.completion ?? null,
      leave: () => {
        this.#played = null;
        if (log.running === log.missionWith(game)) log.stop();
      },
    };
  }

  /** Once per frame, `seconds` is 0 while the game stands still. */
  update(seconds: number): void {
    const player = this.#world.player();
    if (seconds > 0) this.log.arrive(player);
    const { target } = this;
    if (target) {
      const { x, z } = target;
      this.#signpost.show(x, this.#world.groundAt(x, z), z, seconds);
    } else this.#signpost.hide();
    this.#updateSign(player, target);
  }

  #updateSign(player: Point & { angle: number }, target: MissionPlace | null): void {
    const score = this.#played && this.log.scoreText(this.#played);
    const { step } = this.log;
    if (this.#world.isPaused()) this.#sign.hide();
    else if (score) this.#sign.show(score);
    else if (step && target) {
      const turn = Math.atan2(target.x - player.x, player.z - target.z) - player.angle;
      this.#sign.show(step.hint, { name: target.name, distance: distanceBetween(target, player), turn });
    } else this.#sign.hide();
  }

  #createJobBook(labels: MissionsContent['labels']): JobBook {
    const { log } = this;
    return {
      labels,
      all: () => log.missions.map((mission) => ({ ...mission, state: log.stateOf(mission) })),
      start: (id, way) => {
        log.start(id);
        const place = log.target;
        if (way === 'direct' && place) this.#world.jumpTo(place.direct);
      },
      stop: () => {
        log.stop();
      },
    };
  }
}
