import { Mesh, type Object3D } from 'three';
import type { Keeper } from '../../domain/football/keeper';
import type { Figure, FigureKit, FigurePose, UpperBodyPose } from '../people/figure-kit';
import { WalkingFigure } from '../people/walking-figure';

const KICKING_LEG = 1;
const BALL_CONTACT = 0.3;

/** Swing of the hip during a kick, `progress` from 0 to 1: back, through the ball, down again. */
export function kickSwing(progress: number): number {
  if (progress < BALL_CONTACT) return 0.75 * Math.sin((progress / BALL_CONTACT) * (Math.PI / 2));
  const after = (progress - BALL_CONTACT) / (1 - BALL_CONTACT);
  return after < 0.35 ? 0.75 - (after / 0.35) * 1.85 : -1.1 * (1 - (after - 0.35) / 0.65);
}

/** Puts the kicking leg of a walking figure into the swing. */
export function poseKick(leg: Figure['legs'][number] | undefined, progress: number): void {
  if (!leg) return;
  leg.hip.rotation.x = kickSwing(progress);
  leg.knee.rotation.x = progress < BALL_CONTACT ? 1.1 * (progress / BALL_CONTACT) : 0.15;
}

/** Runs, waits and plays passes. */
export class PasserFigure extends WalkingFigure {
  kick(progress: number | null): void {
    if (progress !== null) poseKick(this.figure.legs[KICKING_LEG], progress);
  }
}

const READY_POSE: UpperBodyPose = [
  [-0.55, 0.42, -0.75, 0],
  [-0.55, 0.42, -0.75, 0],
  [0.05, 0],
];
const HOLDING_POSE: UpperBodyPose = [
  [-0.75, -0.12, -1.05, -0.35],
  [-0.75, -0.12, -1.05, -0.35],
  [0.15, 0],
];
const STRETCHED_POSE: UpperBodyPose = [
  [-2.95, 0.02, -0.08, 0],
  [-2.95, 0.02, -0.08, 0],
  [-0.25, 0],
];

/** Arms towards a ball that arrives in front of the body at this height. */
function catchingPose(height: number): UpperBodyPose {
  const shoulder = -Math.PI / 2 + Math.max(-1.2, Math.min(1.35, 1.35 - height));
  const arm = [shoulder, -0.08, -0.25, -0.05] as const;
  return [arm, arm, [height < 1 ? 0.35 : -0.15, 0]];
}

/** The goalkeeper: waits with bent knees, dives, catches and runs. */
export class KeeperFigure {
  readonly figure: Figure;
  #kit: FigureKit;
  #walk: WalkingFigure;
  #squat = 0;
  /** The soft shadow under the feet. It would stand upright when the body tilts. */
  #shadow: Object3D | undefined;

  constructor(kit: FigureKit, figure: Figure) {
    this.#kit = kit;
    this.#walk = new WalkingFigure(kit, figure);
    this.figure = figure;
    this.#shadow = figure.group.children.find(
      (child) => child instanceof Mesh && (child as Mesh).geometry.type === 'PlaneGeometry',
    );
  }

  update(keeper: Keeper, pose: FigurePose, seconds: number): void {
    if (pose.speed > 1.2 || (pose.isTalking && !keeper.dive && !keeper.isHolding)) {
      this.#walk.update(pose, seconds);
      this.#squat = 0;
      return;
    }
    const { dive, stretch } = keeper;
    const lean = (dive?.lean ?? 0) * stretch;
    const isReaching = dive !== null && stretch > 0.05;
    this.#bendArms(keeper, isReaching, seconds);
    this.#bendLegs(isReaching ? this.#squatFor(keeper) : keeper.isHolding ? 0.1 : 0.45, lean, seconds);
    this.#placeBody(pose, lean, stretch, dive?.side ?? 1);
  }

  #placeBody(pose: FigurePose, lean: number, stretch: number, side: number): void {
    const { group } = this.figure;
    if (this.#shadow) this.#shadow.visible = lean < 0.15;
    // Lying on the side the hip is half a body width above the grass
    const lift = 0.2 * Math.sin(lean) + 0.35 * Math.sin(Math.PI * stretch) * Math.sin(lean);
    const drop = 0.87 * (1 - Math.cos(this.#squat)) * (1 - Math.sin(lean));
    group.position.set(pose.x, pose.y + lift - drop, pose.z);
    group.rotation.set(0.12 + 0.25 * this.#squat * Math.cos(lean), pose.direction, -side * lean, 'YXZ');
  }

  #squatFor({ dive, stretch }: Keeper): number {
    if (!dive || dive.lean > 0) return 0.3;
    return dive.height < 0.9 ? 1.15 * stretch : 0.15;
  }

  #bendArms({ dive, isHolding }: Keeper, isReaching: boolean, seconds: number): void {
    const isHugging = isHolding && !isReaching;
    let pose = isHugging ? HOLDING_POSE : READY_POSE;
    if (dive && isReaching) pose = dive.lean > 0 ? STRETCHED_POSE : catchingPose(dive.height);
    this.#kit.bend(this.figure, pose, seconds, isReaching ? 16 : 9);
  }

  #bendLegs(squat: number, lean: number, seconds: number): void {
    this.#squat += (squat - this.#squat) * Math.min(1, seconds * 10);
    for (const { hip, knee, s: side } of this.figure.legs) {
      hip.rotation.x = -this.#squat + 0.1 * lean * side;
      knee.rotation.x = 2 * this.#squat + 0.2 * lean * (1 + side);
      hip.rotation.z = side * 0.14;
    }
  }
}
