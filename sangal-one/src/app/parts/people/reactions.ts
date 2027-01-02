// SANGAL ONE · Passers-by make room, jump at the horn and say something in the dialect of St. Gallen
// Rules: src/domain/people, bubbles: src/app/people
import { Vector3 } from 'three';
import { parts } from '../parts';
import { SpeechBubbles, type Bubble, type BubbleOwner } from '../../people/speech-bubbles';
import type { Bystander } from '../../../domain/people/bystander';
import { clearPeople as clearStanding } from '../../../domain/people/clear-people';
import { pickDialectLine } from '../../../domain/people/dialect';
import { evade as evadeVehicles, type EvadeWorld } from '../../../domain/people/evade';
import { honk as scareNearby } from '../../../domain/people/honk';
import type { TrafficVehicle } from '../../../domain/traffic/traffic-world';
import { rectDistance } from '../../../domain/traffic/vehicle';
import type { Point } from '../../../shared/geometry';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isGuideOpen, isMapOpen } from '../open-windows';

const BUBBLES = 2;

export let bubbles: Bubble[];
let board: SpeechBubbles;

const surroundings: EvadeWorld = {
  // The traffic fills its list later, so it is read when needed
  get vehicles() {
    return parts.vehicles.fleet as readonly TrafficVehicle[];
  },
  clearanceAt: (x, z) => parts.traffic.gapAt(x, z),
  distanceToVehicle: rectDistance,
  random: Math.random,
  speak: (person) => {
    speak(person as Bystander & BubbleOwner);
  },
};

export function evade(person: Bystander, at: Point, walking: Point, seconds: number): void {
  evadeVehicles(person, at, walking, seconds, surroundings);
}

export const clearPeople = (vehicle: TrafficVehicle, x: number, z: number, angle: number): boolean =>
  clearStanding(vehicle, { x, z, angle }, parts.people.people, surroundings);

function pickLine(): string {
  const { dialect, localLines } = content.people;
  return pickDialectLine(game, { general: dialect, local: localLines }, Math.random);
}

export function speak(person: BubbleOwner, text = pickLine()): void {
  board.speak(person, text);
}

export function placeBubbles(): void {
  board.place();
}

export function honk(vehicle: TrafficVehicle): void {
  if (vehicle.type.pedals) parts.cyclists.ring(vehicle);
  else parts.sound.sfxHorn(vehicle);
  const talker = scareNearby(vehicle, parts.people.people, Math.random);
  if (talker) speak(talker);
}

export function setup(): void {
  game.walkLast = 0;
  const point = new Vector3();
  board = new SpeechBubbles(
    BUBBLES,
    {
      now: () => performance.now(),
      isCovered: isMapOpen,
      project: (x, y, z) => point.set(x, y, z).project(parts.renderer.C),
      screen: () => ({ width: innerWidth, height: innerHeight }),
    },
    document.body,
  );
  bubbles = board.bubbles;
  addEventListener('keydown', ({ code, repeat }) => {
    if (code !== 'KeyH' || repeat || isGuideOpen() || isMapOpen()) return;
    if (game.drive && game.ride) honk(game.ride);
  });
}
