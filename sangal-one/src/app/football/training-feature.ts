import type {
  FootballContent,
  TrainingLine,
  TrainingOccasion,
  TrainingPerson,
} from '../../content/schemas/football';
import { goalObstacles } from '../../domain/football/goal-frame';
import { Invitation } from '../../domain/football/invitation';
import { PitchFrame } from '../../domain/football/pitch-frame';
import type { Runner } from '../../domain/football/runner';
import { Training, type TrainingEvent } from '../../domain/football/training';
import { readingSeconds } from '../../domain/phone/phone-call';
import { distanceBetween, type Point } from '../../shared/geometry';
import { ChoiceQuestion } from '../../ui/choice/choice-question';
import { ShootButton } from '../../ui/football/shoot-button';
import type { StandIn } from '../phone/game-world';
import type { FootballWorld } from './football-world';
import { TrainingScene } from './training-scene';
import { TrainingTalk } from './training-talk';

const ACTIVE_DISTANCE = 90;
const TALK_DISTANCE = 25;
const SECONDS_TO_SMALL_TALK = 14;
/** Around the goal the posts are handled by the ball itself. */
const GOAL_AREA = { halfWidth: 5, depth: 3, front: 1 };

const frameOf = ({ goal }: FootballContent): PitchFrame => new PitchFrame(goal, goal.facing);

/** Posts and nets in the city, as round obstacles for everybody who walks. */
export const trainingObstacles = (content: FootballContent): { x: number; z: number; radius: number }[] =>
  goalObstacles().map(({ radius, ...place }) => ({ ...frameOf(content).toWorld(place), radius }));

/** Two footballers practise on the pitch. Whoever comes near gets the ball and may shoot. */
export class FootballTraining {
  readonly training: Training;
  readonly frame: PitchFrame;
  readonly invitation = new Invitation();
  #content: FootballContent;
  #world: FootballWorld;
  #talk: TrainingTalk;
  #scene: TrainingScene | null = null;
  #standIns: Record<TrainingPerson, StandIn> | null = null;
  #secondsSilent = 0;
  #playerKick = 1;
  #question: ChoiceQuestion<'yes' | 'no'>;
  #shootButton: ShootButton;

  constructor(content: FootballContent, world: FootballWorld) {
    this.#content = content;
    this.#world = world;
    this.frame = frameOf(content);
    this.#talk = new TrainingTalk(content.lines);
    this.training = new Training(content, Math.random, (place) => this.#isBlocked(place));
    const { label, yes, no } = content.question;
    this.#question = new ChoiceQuestion({
      label,
      isLabelShown: true,
      options: [
        { id: 'yes', ...yes },
        { id: 'no', ...no },
      ],
      onPick: (id) => {
        this.#answer(id === 'yes');
      },
    });
    this.#shootButton = new ShootButton(content.shoot, () => this.training.shoot());
  }

  get isActive(): boolean {
    return this.#standIns !== null;
  }

  /** Once per frame, `seconds` is 0 while the game stands still. */
  update(seconds: number): void {
    const player = this.#world.player();
    const { origin } = this.frame;
    const isNear = distanceBetween(player, origin) < ACTIVE_DISTANCE && this.#world.isLoaded(origin);
    if (isNear !== this.isActive) this.#setActive(isNear);
    this.#invite(isNear ? this.#distanceTo(player) : Infinity, player.isOnFoot);
    if (!isNear || seconds <= 0) return;
    const local = {
      ...this.frame.toLocal(player),
      direction: player.direction - this.frame.facing,
      pace: player.pace,
    };
    const events = this.training.update(seconds, player.isOnFoot ? local : null);
    this.#talk.update(seconds);
    this.#secondsSilent += seconds;
    this.#comment(events, player);
    this.#showPlayerKick(events, seconds);
    this.#scene?.update(this.training, this.#talk.speaker, player, seconds);
    this.#tellTraffic();
    this.#shootButton.setReady(this.training.canShoot);
  }

  #distanceTo(player: Point): number {
    const place = this.frame.toLocal(player);
    return Math.min(
      distanceBetween(place, { x: 0, z: 0 }),
      distanceBetween(place, this.training.passer.place),
    );
  }

  #invite(distance: number, isOnFoot: boolean): void {
    const wasPlaying = this.training.isPlaying;
    if (this.#world.mission.isWanted()) this.invitation.renew();
    if (!this.invitation.update(distance, isOnFoot)) return;
    this.#question.open = this.invitation.state === 'asked';
    if (wasPlaying) this.#leave();
  }

  #answer(isPlaying: boolean): void {
    this.invitation.answer(isPlaying);
    this.#question.open = false;
    if (!isPlaying) {
      this.#world.mission.leave();
      return;
    }
    const { player } = this.#content;
    const direction = Math.atan2(-player.x, -player.z) + this.frame.facing;
    this.#world.placePlayer(this.frame.toWorld(player), direction);
    this.training.join();
    this.#shootButton.setPlaying(true);
    this.#world.mission.join();
  }

  #leave(): void {
    this.training.leave();
    this.#shootButton.setPlaying(false);
    this.#world.mission.leave();
  }

  #setActive(isActive: boolean): void {
    if (isActive) {
      this.#scene ??= new TrainingScene(this.#content, this.#world, this.frame);
      const { keeper, passer } = this.training;
      const { createStandIn } = this.#world;
      this.#standIns = {
        keeper: createStandIn(this.frame.toWorld(keeper.place)),
        passer: createStandIn(this.frame.toWorld(passer.place)),
      };
    } else {
      this.#standIns?.keeper.remove();
      this.#standIns?.passer.remove();
      this.#standIns = null;
    }
    this.#scene?.setVisible(isActive);
  }

  /** Nobody walks through the two, and passers-by and vehicles notice them. */
  #tellTraffic(): void {
    if (!this.#standIns) return;
    const follow = (standIn: StandIn, runner: Runner) => {
      const place = this.frame.toWorld(runner.place);
      standIn.follow(place, this.#world.groundAt(place.x, place.z), this.frame.toWorld(runner.ahead(0.5)));
    };
    follow(this.#standIns.keeper, this.training.keeper);
    follow(this.#standIns.passer, this.training.passer);
  }

  #comment(events: readonly TrainingEvent[], player: Point): void {
    if (events.includes('passReceived')) this.#world.mission.countTry();
    const completion = events.includes('goal') ? this.#world.mission.countHit() : null;
    if (completion) {
      this.#speak({ by: 'passer', text: completion });
      return;
    }
    const isListening =
      distanceBetween(this.frame.toLocal(player), this.training.passer.place) < TALK_DISTANCE;
    if (!isListening) return;
    for (const event of events) {
      if (event !== 'shot' && event !== 'passReceived') this.#say(event);
    }
    if (this.#secondsSilent > SECONDS_TO_SMALL_TALK && this.training.step !== 'shot') this.#say('waiting');
  }

  #say(occasion: TrainingOccasion): void {
    const line: TrainingLine | null = this.#talk.choose(occasion, readingSeconds);
    if (line) this.#speak(line);
  }

  #speak(line: TrainingLine): void {
    if (!this.#scene) return;
    this.#secondsSilent = 0;
    const runner = this.training[line.by];
    this.#world.say(this.#scene.figures[line.by], line.text, readingSeconds(line.text), () => {
      const { x, z } = this.frame.toWorld(runner.place);
      return [x, z];
    });
  }

  #showPlayerKick(events: readonly TrainingEvent[], seconds: number): void {
    // The ball leaves at once, so the leg starts in the middle of the swing
    if (events.includes('shot')) this.#playerKick = 0.3;
    if (this.#playerKick >= 1) return;
    this.#playerKick += seconds * 2;
    this.#world.showPlayerKick(Math.min(1, this.#playerKick));
  }

  #isBlocked(place: Point): boolean {
    const { halfWidth, depth, front } = GOAL_AREA;
    if (Math.abs(place.x) < halfWidth && place.z > -depth && place.z < front) return false;
    const { x, z } = this.frame.toWorld(place);
    return this.#world.clearanceAt(x, z) < 0.05;
  }
}
