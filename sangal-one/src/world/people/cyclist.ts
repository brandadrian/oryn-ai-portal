import { reachWithLimb } from '../../shared/two-bone';
import type { Figure, FigureKit, FigurePose, VisitorFigure } from './figure-kit';
import { BIKE, createBike, RACING_BIKE, type Bike, type BikeLook } from './racing-bike';

const LEG = [0.42, 0.43] as const;
const ARM = [0.27, 0.3] as const;
const HIP_HEIGHT = 0.9;
const SHOULDER_HEIGHT = 1.376;
const STANDING_LEAN = 0.06;
const STANDING_HIP = { y: 0.89, z: 0.12 };
const ANKLE_HEIGHT = 0.06;
const JERSEY_RED = 0xc8102e;
const WHITE = 0xf6f4ee;
const BLACK = 0x1b1d20;

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

export interface RiderLook {
  jersey: number;
  pants: number;
  skin: number;
  hair: number;
  /** Cap or helmet */
  hat: number;
  isHelmet?: boolean;
}

/** Red jersey, white cap: Beat Breu */
const BREU: RiderLook = { jersey: JERSEY_RED, pants: BLACK, skin: 0xd9a27e, hair: 0x4a3323, hat: WHITE };

/** Bare calves. The face is the same plain one as for all passers-by. */
function createRider(kit: FigureKit, look: RiderLook): Figure {
  const { ball, rod, cube } = kit.shapes;
  const { jersey, pants, skin, hair, hat, isHelmet } = look;
  const figure = kit.body({
    coat: jersey,
    pants,
    skin,
    shoe: WHITE,
    sole: BLACK,
    wide: 0.98,
    face: kit.face,
    torso(torso) {
      torso.add(rod, WHITE, 0, 1.2, 0, 0.42, 0.1, 0.305);
      torso.add(cube, WHITE, 0, 1.0, -0.158, 0.3, 0.12, 0.03);
    },
    fore(forearm) {
      forearm.add(rod, skin, 0, -0.14, 0, 0.104, 0.24, 0.116);
    },
    head(head) {
      head.add(ball, hair, 0, 0.16, -0.035, 0.218, 0.2, 0.2);
      if (isHelmet) {
        head.add(ball, hat, 0, 0.245, -0.01, 0.26, 0.17, 0.3);
        head.add(cube, BLACK, 0, 0.3, -0.01, 0.03, 0.04, 0.22);
        return;
      }
      head.add(ball, hat, 0, 0.222, -0.004, 0.234, 0.15, 0.258);
      head.add(cube, jersey, 0, 0.262, 0, 0.05, 0.07, 0.25);
      head.add(ball, hat, 0, 0.212, 0.14, 0.17, 0.02, 0.14, -0.35);
    },
  });
  for (const { knee } of figure.legs) {
    kit
      .parts()
      .add(rod, skin, 0, -0.22, 0, 0.118, 0.3, 0.126)
      .add(rod, WHITE, 0, -0.34, 0, 0.11, 0.07, 0.12)
      .mesh(knee);
  }
  return figure;
}

/** Rides leaning forwards and stands astride the bike as soon as it stops. */
export class Cyclist implements VisitorFigure {
  readonly figure: Figure;
  #bike: Bike;
  #upright = 0;
  #clock = 0;

  constructor(kit: FigureKit, rider: RiderLook = BREU, bike: BikeLook = RACING_BIKE) {
    this.figure = createRider(kit, rider);
    this.#bike = createBike(kit, bike);
    this.setVisible(false);
  }

  setVisible(isVisible: boolean): void {
    this.figure.group.visible = isVisible;
    this.#bike.group.visible = isVisible;
  }

  update(pose: FigurePose, seconds: number): void {
    this.#clock += seconds;
    this.#bike.roll(pose.speed * seconds);
    const wantedUpright = pose.speed < 0.6 ? 1 : 0;
    this.#upright += (wantedUpright - this.#upright) * Math.min(1, seconds * 5);
    this.#bike.group.position.set(pose.x, pose.y, pose.z);
    this.#bike.group.rotation.y = pose.direction;
    const lean = mix(this.#bike.shape.lean, STANDING_LEAN, this.#upright);
    const hip = {
      y: mix(BIKE.saddle.y + 0.04, STANDING_HIP.y, this.#upright),
      z: mix(BIKE.saddle.z, STANDING_HIP.z, this.#upright),
    };
    this.#placeBody(pose, lean, hip);
    this.#moveLegs(lean, hip);
    this.#moveArms(lean, hip, pose.isTalking);
    const nod = pose.isTalking ? 0.06 * Math.sin(this.#clock * 6) : 0;
    this.figure.head.rotation.set(-lean * 0.85 + nod, 0.12 * Math.sin(this.#clock * 0.9), 0, 'YXZ');
  }

  #placeBody(pose: FigurePose, lean: number, hip: { y: number; z: number }): void {
    const forward = hip.z - HIP_HEIGHT * Math.sin(lean);
    const { group } = this.figure;
    group.position.set(
      pose.x + Math.sin(pose.direction) * forward,
      pose.y + hip.y - HIP_HEIGHT * Math.cos(lean),
      pose.z + Math.cos(pose.direction) * forward,
    );
    group.rotation.set(lean, pose.direction, 0, 'YXZ');
  }

  #moveLegs(lean: number, hip: { y: number; z: number }): void {
    for (const { hip: thigh, knee, s: side } of this.figure.legs) {
      const angle = this.#bike.crankAngle;
      const pedal = {
        y: BIKE.crankHeight - Math.sin(angle) * side * BIKE.crankLength + 0.07,
        z: Math.cos(angle) * side * BIKE.crankLength - 0.04,
      };
      const foot = {
        y: mix(pedal.y, ANKLE_HEIGHT, this.#upright),
        z: mix(pedal.z, STANDING_HIP.z, this.#upright),
      };
      const { upper, lower } = reachWithLimb(foot.z - hip.z, foot.y - hip.y, LEG, 1);
      thigh.rotation.set(upper - lean, 0, side * 0.14 * this.#upright);
      knee.rotation.x = lower;
    }
  }

  #moveArms(lean: number, hip: { y: number; z: number }, isTalking: boolean): void {
    const { grips } = this.#bike.shape;
    const torso = SHOULDER_HEIGHT - HIP_HEIGHT;
    const shoulder = { y: hip.y + torso * Math.cos(lean), z: hip.z + torso * Math.sin(lean) };
    for (const { arm, elbow, s: side } of this.figure.arms) {
      if (isTalking && side === 1 && this.#upright > 0.8) {
        arm.rotation.set(-0.9 + 0.3 * Math.sin(this.#clock * 5), 0, 0.3);
        elbow.rotation.set(-1 + 0.3 * Math.sin(this.#clock * 6), 0, 0);
        continue;
      }
      const { upper, lower } = reachWithLimb(grips.z - shoulder.z, grips.y - shoulder.y, ARM, -1);
      arm.rotation.set(upper - lean, 0, 0);
      elbow.rotation.set(lower, 0, 0);
    }
  }
}
