import type { Figure, FigureKit, FigurePose, UpperBodyPose, VisitorFigure } from './figure-kit';

const RUN_SPEED = 2.6;
const WALK_STEPS_PER_METRE = 2.5;
const RUN_STEPS_PER_METRE = 1.9;

/** Moves the arms and legs of a figure while it walks, runs, talks or waits. */
export class WalkingFigure implements VisitorFigure {
  readonly figure: Figure;
  #kit: FigureKit;
  #stride = 0;
  #swing = 0;
  #clock = 0;

  constructor(kit: FigureKit, figure: Figure) {
    this.#kit = kit;
    this.figure = figure;
  }

  setVisible(isVisible: boolean): void {
    this.figure.group.visible = isVisible;
  }

  update(pose: FigurePose, seconds: number): void {
    this.#clock += seconds;
    const isRunning = pose.speed > RUN_SPEED;
    this.#stride += pose.speed * seconds * (isRunning ? RUN_STEPS_PER_METRE : WALK_STEPS_PER_METRE);
    const wantedSwing = pose.speed < 0.3 ? 0 : isRunning ? 0.72 : 0.46;
    this.#swing += (wantedSwing - this.#swing) * Math.min(1, seconds * 8);
    const isWalking = pose.speed > 0.3;
    this.#kit.bend(
      this.figure,
      isWalking ? this.#walkingPose() : this.#standingPose(pose.isTalking),
      seconds,
    );
    this.#moveLegs(isRunning);
    const bounce = Math.abs(Math.cos(this.#stride)) * this.#swing * 0.06;
    this.figure.group.position.set(pose.x, pose.y + bounce, pose.z);
    this.figure.group.rotation.set(isRunning ? 0.1 : 0, pose.direction, 0, 'YXZ');
  }

  #walkingPose(): UpperBodyPose {
    const swing = this.#swing * Math.sin(this.#stride);
    const elbow = -0.2 - this.#swing * 1.1;
    return [
      [0.9 * swing, 0.1, elbow, 0],
      [-0.9 * swing, 0.1, elbow, 0],
      [0, 0],
    ];
  }

  #standingPose(isTalking: boolean): UpperBodyPose {
    const time = this.#clock;
    if (!isTalking) {
      return [
        [0.04 * Math.sin(time * 1.3), 0.1, -0.25, 0],
        [-0.04 * Math.sin(time * 1.3), 0.1, -0.25, 0],
        [0, 0.15 * Math.sin(time * 0.6)],
      ];
    }
    return [
      [-0.3, 0.12, -0.9 + 0.15 * Math.sin(time * 3.7), 0],
      [-0.85 + 0.3 * Math.sin(time * 5), 0.25, -0.9 + 0.3 * Math.sin(time * 6.3), 0],
      [0.06 * Math.sin(time * 6), 0.08 * Math.sin(time * 1.9)],
    ];
  }

  #moveLegs(isRunning: boolean): void {
    const knee = isRunning ? 1.5 : 1.15;
    for (const leg of this.figure.legs) {
      leg.hip.rotation.x = leg.s * this.#swing * Math.sin(this.#stride) - 0.08 * this.#swing;
      leg.knee.rotation.x = knee * this.#swing * Math.max(0, leg.s * Math.cos(this.#stride));
    }
  }
}
