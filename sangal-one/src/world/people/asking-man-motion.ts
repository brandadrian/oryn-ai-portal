import { CylinderGeometry, MeshStandardMaterial, Mesh } from 'three';
import type { ManPose } from '../../domain/people/asking-man';
import { bend, type PosedFigure } from './figure-builder';
import type { ArmPose, UpperBodyPose } from './figure-kit';

const { sin, cos } = Math;
const SHOW_DISTANCE = 55;
/** The camera does not look out of his head. */
const CAMERA_SPACE = 0.8;
const COIN_SECONDS = 0.55;

/** Where he is, which way he faces and how his legs swing. */
export interface ManPlace {
  x: number;
  z: number;
  yaw: number;
  shownYaw: number;
  stride: number;
  swing: number;
}

/** Heights and the camera of the current picture. */
export interface ManStage {
  ground: number;
  playerFeet: number;
  cameraDistance: number;
}

/** A franc, twice as large as a real one so that it can be seen. */
export function createCoin(): Mesh {
  const coin = new Mesh(
    new CylinderGeometry(0.0116 * 2, 0.0116 * 2, 0.004, 14),
    new MeshStandardMaterial({ color: 0xd9dcdf, metalness: 0.3, roughness: 0.4 }),
  );
  coin.visible = false;
  coin.receiveShadow = true;
  return coin;
}

const hangingArm = (swing = 0): ArmPose => [swing, 0.09, -0.16, 0];

function poseOf({ gesture, gestureSeconds: seconds }: ManPose): UpperBodyPose {
  if (gesture === 'asking')
    return [hangingArm(), [-0.62, 0.12, -0.95, -0.1], [0.03, 0.08 * sin(seconds * 1.4)]];
  if (gesture === 'thanking') {
    // He takes the coin with a nod and puts it into his pocket
    const arm: ArmPose = seconds < 1.5 ? [-0.75, 0.1, -0.75, -0.1] : [-0.5, 0.05, -1.9, -0.5];
    return [hangingArm(), arm, [seconds > 0.6 && seconds < 1.6 ? 0.28 : 0, 0]];
  }
  if (gesture === 'greeting' && seconds < 1.5) {
    const arm: ArmPose = [-0.25, 0.3, -1.25, 0.75];
    return [arm, arm, [0, 0.12]];
  }
  return [hangingArm(), hangingArm(), [0, 0]];
}

/** Draws the man for one picture: turning, walking, gestures and the coin on its way into his hand. */
export class AskingManMotion {
  readonly #figure: PosedFigure;
  readonly #coin: Mesh;

  constructor(figure: PosedFigure, coin: Mesh) {
    this.#figure = figure;
    this.#coin = coin;
  }

  hide(): void {
    this.#figure.group.visible = this.#coin.visible = false;
  }

  update(man: ManPlace, pose: ManPose, stage: ManStage, seconds: number): void {
    const { group, legs } = this.#figure;
    group.rotation.y = man.shownYaw;
    const step = man.swing * sin(man.stride);
    const [left, right, head] = poseOf(pose);
    const isWalking = pose.pace > 0.3;
    const arms: [ArmPose, ArmPose] = isWalking
      ? [withShoulder(left, 0.75 * step), withShoulder(right, -0.75 * step)]
      : [left, right];
    bend(this.#figure, [...arms, head], seconds);
    for (const { hip, knee, s: side } of legs) {
      hip.rotation.x = side * step - 0.08 * man.swing;
      knee.rotation.x = 1.15 * man.swing * Math.max(0, side * cos(man.stride));
    }
    const bounce = 0.026 * Math.abs(cos(man.stride)) * man.swing * 2;
    group.position.set(man.x, stage.ground + bounce, man.z);
    group.visible = stage.cameraDistance > CAMERA_SPACE && pose.distance < SHOW_DISTANCE;
    this.#moveCoin(man, pose, stage.playerFeet);
  }

  /** The coin moves from the player into his hand. */
  #moveCoin(man: ManPlace, pose: ManPose, playerFeet: number): void {
    const share = pose.gestureSeconds / COIN_SECONDS;
    this.#coin.visible = pose.gesture === 'thanking' && share < 1;
    if (!this.#coin.visible) return;
    const { player } = pose;
    const way = 0.25 + 0.75 * share;
    this.#coin.position.set(
      player.x + (man.x + sin(man.yaw) * 0.45 - player.x) * way,
      playerFeet + 1.05 + 0.35 * sin(share * Math.PI),
      player.z + (man.z + cos(man.yaw) * 0.45 - player.z) * way,
    );
    this.#coin.rotation.set(share * 14, 0, share * 5);
  }
}

const withShoulder = ([, ...rest]: ArmPose, forwards: number): ArmPose => [forwards, ...rest];
