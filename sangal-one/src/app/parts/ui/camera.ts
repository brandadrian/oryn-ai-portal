// The figure of the player and the camera behind it
import type { Material, Object3D } from 'three';
import {
  cameraBehind,
  clearDistance,
  freeDistance as findFreeDistance,
  isHeroVisible,
  lagBehind,
  lookAhead,
  nextDistance,
  wantedDistance,
  type FollowedVehicle,
} from '../../../domain/controls/follow-camera';
import type { FixedView } from '../../football/football-world';
import { HeroSteps } from '../../../domain/people/hero-steps';
import type { RoundObstacle } from '../../../domain/people/player-rules';
import type { Vehicle } from '../../../domain/traffic/fleet';
import { rectDistance } from '../../../domain/traffic/vehicle';
import type { PasserFigure } from '../../../world/people/passer';
import { poseHero } from '../../../world/people/player/hero-pose';
import { isMesh } from '../../../world/rendering/meshes';
import { game } from '../core/state';
import { parts } from '../parts';

/** Thinner posts do not hide the player */
const THICK_POST_M = 0.5;
/** No leaves this near to a camera that stands still */
const CLEAR_OF_LEAVES_M = 5;

let steps: HeroSteps;
/** See HeroSteps */
export let hop: number;
export let stride: number;
export let swingLeg: number;
export let heroShadow: Object3D;
let lag: number;
/** The camera stands still there instead of following the player. */
let fixedView: FixedView | null;
/** Angle of the camera that follows the player, in degrees */
let followAngle: number;

interface People {
  hero: PasserFigure;
  /** The material of the shadow below a figure */
  blob: Material;
}

/** Set as soon as the scooters are there */
interface Riding {
  /** Returns false if the player is not on a scooter */
  poseRider?: (dt: number) => boolean;
}

const hero = (): PasserFigure => {
  const people: People = parts.people;
  return people.hero;
};
const currentVehicle = (): FollowedVehicle | null => (game.drive ? (game.ride?.type ?? null) : null);

function share(): void {
  ({ hop, stride, swing: swingLeg } = steps);
}

export function startHop(): void {
  if (!game.drive) steps.jump();
}

/** `walked` is the way since the last picture, `facing` the direction of the figure against the view. */
export function moveHero(dt: number, walked: number, facing: number): void {
  const scooters: { rentalScooters: Riding } = parts.scooters;
  const isOnScooter = Boolean(scooters.rentalScooters.poseRider?.(dt));
  if (isOnScooter || game.drive || parts.funicular.riding) {
    steps.land();
    if (!isOnScooter) hero().group.visible = false;
  } else {
    steps.advance(dt, walked, facing);
    poseHero(hero(), heroShadow, steps, { x: game.x, y: parts.player.standY(), z: game.z, angle: game.a });
  }
  share();
}

function isTreeAt(x: number, z: number): boolean {
  const trees: { collisions: readonly RoundObstacle[] } = parts.trees;
  return trees.collisions.some(
    ([treeX, treeZ, radius]) =>
      radius > THICK_POST_M &&
      Math.hypot(treeX - x, treeZ - z) < radius + 0.15 &&
      parts.decks.sameLevel(treeX, treeZ),
  );
}

function isVehicleAt(x: number, z: number): boolean {
  const vehicles: { fleet: readonly Vehicle[] } = parts.vehicles;
  return vehicles.fleet.some(
    (vehicle) =>
      vehicle !== game.ride &&
      !vehicle.type.standing &&
      !(game.ride && vehicle.front === game.ride) &&
      parts.decks.sameHeight(vehicle.y) &&
      Math.abs(vehicle.x - x) < 7 &&
      Math.abs(vehicle.z - z) < 7 &&
      rectDistance(vehicle, x, z) < 0.25,
  );
}

/** Distance without an obstacle between the player and the camera */
export const freeDistance = (yaw: number, wanted: number): number =>
  findFreeDistance(game, yaw, wanted, {
    isSolid: parts.decks.cameraSolid,
    isOccupied: (x, z) => isTreeAt(x, z) || isVehicleAt(x, z),
  });

/** Leaves closer to the camera than `clear` are not drawn. */
export function aimCamera(
  { x, y, z, pitch, yaw }: { x: number; y: number; z: number; pitch: number; yaw: number },
  clear: number,
): void {
  const { C: camera, sky } = parts.renderer;
  camera.position.set(x, y, z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  sky.position.copy(camera.position);
  parts.trees.leafClear.value = clear;
}

export function showFixedView(view: FixedView | null): void {
  fixedView = view;
  const { C: camera } = parts.renderer;
  const angle = view ? (Math.atan(view.halfHeight) * 360) / Math.PI : followAngle;
  if (camera.fov === angle) return;
  camera.fov = angle;
  camera.updateProjectionMatrix();
}

/** `isLooking`: the player looks around in the vehicle and the view does not go back to the front. */
export function placeCamera(dt: number, isLooking: boolean): void {
<<<<<<< HEAD
  if (fixedView) {
    aimCamera(fixedView, CLEAR_OF_LEAVES_M);
    hero().group.visible = true;
=======
  if (parts.funicular.riding) {
    parts.funicular.placeCamera();
>>>>>>> 90c5731477fea884937be56b99eb26bf7e16007c
    return;
  }
  if (game.passenger && game.busInside) {
    game.insideCamera(dt);
    return;
  }
  const vehicle = currentVehicle();
  if (vehicle) {
    if (!isLooking) lookAhead(game, vehicle, dt);
    lag = lagBehind(lag, game.camHeading, game.a, dt);
  } else game.carLook = lag = 0;
  game.camHeading = game.a;
  const yaw = game.a + game.carLook - lag;
  const free = freeDistance(yaw, wantedDistance(vehicle, game.v));
  const distance = nextDistance(game.camDistance, free, dt);
  game.camDistance = distance;
  const { x, z, height, pitch } = cameraBehind(
    { x: game.x, z: game.z, pitch: game.pitch, hop, vehicle },
    yaw,
    distance,
  );
  const y = parts.decks.cameraHeight(x, z, height + parts.decks.feet());
  aimCamera({ x, y, z, pitch, yaw: -yaw }, clearDistance(vehicle, distance));
  hero().group.visible = isHeroVisible(vehicle, distance);
}

function findShadow({ group }: PasserFigure, material: Material): Object3D {
  const shadow = group.children.find((child) => isMesh(child) && child.material === material);
  if (!shadow) throw new Error('The figure of the player has no shadow');
  return shadow;
}

export function setup(): void {
  steps = new HeroSteps();
  share();
  lag = 0;
  fixedView = null;
  followAngle = parts.renderer.C.fov;
  game.camDistance = 0;
  game.carLook = 0;
  game.camHeading = 0;
  const people: People = parts.people;
  heroShadow = findShadow(people.hero, people.blob);
}
