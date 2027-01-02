import { Group, type BufferGeometry, type Mesh, type MeshBasicMaterial, type Sprite } from 'three';
import type { FootballContent, TrainingPerson } from '../../content/schemas/football';
import type { PitchFrame } from '../../domain/football/pitch-frame';
import type { Runner } from '../../domain/football/runner';
import type { GoalPlace } from '../../domain/football/shooting-view';
import type { Training } from '../../domain/football/training';
import { distanceBetween, type Point } from '../../shared/geometry';
import { createKeeperFigure, createPasserFigure } from '../../world/football/footballer-looks';
import { KeeperFigure, PasserFigure } from '../../world/football/footballer-motion';
import { addCones, BallMeshes, createGoal, createTarget } from '../../world/football/training-props';
import type { Figure, FigurePose } from '../../world/people/figure-kit';
import { createNameLabel } from '../../world/people/name-label';
import type { FootballWorld } from './football-world';

const LABEL_DISTANCE = 30;
const LABEL_ABOVE_NECK = 0.46;

/** Everything of the training that can be seen: goal, balls, cones and the two footballers. */
export class TrainingScene {
  readonly figures: Record<TrainingPerson, Figure>;
  #world: FootballWorld;
  #frame: PitchFrame;
  #area = new Group();
  #level: number;
  #keeper: KeeperFigure;
  #passer: PasserFigure;
  #balls: BallMeshes;
  #target: Mesh<BufferGeometry, MeshBasicMaterial> = createTarget();
  #labels: Record<TrainingPerson, Sprite>;

  constructor(content: FootballContent, world: FootballWorld, frame: PitchFrame) {
    const { kit } = world;
    this.#world = world;
    this.#frame = frame;
    this.#level = world.groundAt(frame.origin.x, frame.origin.z);
    this.figures = { keeper: createKeeperFigure(kit), passer: createPasserFigure(kit) };
    this.#keeper = new KeeperFigure(kit, this.figures.keeper);
    this.#passer = new PasserFigure(kit, this.figures.passer);
    this.#area.position.set(frame.origin.x, this.#level, frame.origin.z);
    this.#area.rotation.y = frame.facing;
    this.#area.add(createGoal(kit), this.#target);
    addCones(
      kit,
      this.#area,
      content.cones.map((place) => ({ ...place, y: this.#heightAt(place) })),
    );
    this.#balls = new BallMeshes(this.#area, content.spareBalls.length + 1);
    this.#labels = {
      keeper: createNameLabel(content.names.keeper, content.note),
      passer: createNameLabel(content.names.passer, content.note),
    };
    for (const object of [this.#area, ...Object.values(this.#labels)]) kit.addToScene(object);
  }

  setVisible(isVisible: boolean): void {
    const figures = Object.values(this.figures).map(({ group }) => group);
    for (const object of [this.#area, ...figures, ...Object.values(this.#labels)]) object.visible = isVisible;
  }

  update(training: Training, speaker: TrainingPerson | null, player: Point, seconds: number): void {
    const { keeper, passer } = training;
    this.#keeper.update(keeper, this.#poseOf(keeper, speaker === 'keeper'), seconds);
    this.#passer.update(this.#poseOf(passer, speaker === 'passer'), seconds);
    this.#passer.kick(passer.kick);
    this.#balls.update(training.balls, (place) => this.#heightAt(place));
    this.#placeLabel('keeper', player);
    this.#placeLabel('passer', player);
  }

  /** The circle in the goal, bright as soon as the ball lies ready. */
  showTarget(target: GoalPlace | null, isReady: boolean): void {
    this.#target.visible = target !== null;
    if (!target) return;
    this.#target.position.set(target.x, target.y, 0.15);
    this.#target.material.opacity = isReady ? 1 : 0.35;
  }

  /** Height of the grass compared with the goal line. */
  #heightAt(place: Point): number {
    const { x, z } = this.#frame.toWorld(place);
    return this.#world.groundAt(x, z) - this.#level;
  }

  #poseOf(runner: Runner, isTalking: boolean): FigurePose {
    return {
      ...this.#frame.toWorld(runner.place),
      y: this.#level + this.#heightAt(runner.place),
      direction: runner.direction + this.#frame.facing,
      speed: runner.speed,
      isTalking,
      isAngry: false,
    };
  }

  /** The name stays above the head, also during a dive. */
  #placeLabel(person: TrainingPerson, player: Point): void {
    const label = this.#labels[person];
    this.figures[person].head.getWorldPosition(label.position);
    label.position.y += LABEL_ABOVE_NECK;
    label.visible = distanceBetween(label.position, player) < LABEL_DISTANCE;
  }
}
