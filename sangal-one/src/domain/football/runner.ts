import { directionTo, distanceBetween, turnBetween, type Point } from '../../shared/geometry';

const TURN_RATE = 9;
const ACCELERATION = 9;

/** Somebody who runs across the grass. */
export class Runner {
  place: Point;
  direction: number;
  speed = 0;

  constructor(place: Point, direction: number) {
    this.place = { ...place };
    this.direction = direction;
  }

  /** Runs on towards a place. Returns true on arrival. */
  runTo(target: Point, topSpeed: number, seconds: number): boolean {
    const distance = distanceBetween(this.place, target);
    if (distance < 0.06) {
      this.speed = 0;
      return true;
    }
    const wanted = Math.min(topSpeed, distance * 4 + 0.4);
    this.speed = Math.min(wanted, this.speed + ACCELERATION * seconds);
    const share = Math.min(1, (this.speed * seconds) / distance);
    if (distance > 0.3) this.turnTo(directionTo(this.place, target), seconds);
    this.place.x += (target.x - this.place.x) * share;
    this.place.z += (target.z - this.place.z) * share;
    return false;
  }

  stand(lookAt: Point, seconds: number): void {
    this.speed = 0;
    this.turnTo(directionTo(this.place, lookAt), seconds);
  }

  turnTo(direction: number, seconds: number): void {
    this.direction += turnBetween(this.direction, direction) * Math.min(1, seconds * TURN_RATE);
  }

  /** A place on the ground in front of the feet. */
  ahead(distance: number): Point {
    return {
      x: this.place.x + Math.sin(this.direction) * distance,
      z: this.place.z + Math.cos(this.direction) * distance,
    };
  }
}
