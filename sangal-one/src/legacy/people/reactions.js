// SANGAL ONE · Passanten reagieren: Platz machen, stehen bleiben, auf die Hupe hüpfen, Sprüche auf St. Galler Art
// Thin adapter: the rules are in src/domain/people, the bubbles in src/app/people
import * as T from 'three';
import { SpeechBubbles } from '../../app/people/speech-bubbles';
import { clearPeople as clearStanding } from '../../domain/people/clear-people';
import { pickDialectLine } from '../../domain/people/dialect';
import { evade as evadeVehicles } from '../../domain/people/evade';
import { honk as scareNearby } from '../../domain/people/honk';
import { sfxHorn } from '../audio/sound.js';
import { content } from '../core/loaded-data.js';
import { C } from '../core/renderer.js';
import { game } from '../core/state.js';
import { gapAt } from '../traffic/traffic.js';
import { fleet, rectDistance } from '../traffic/vehicles.js';
import { archive } from '../ui/guide.js';
import { people } from './people.js';

export let bubbles, bubbleAt;
export const DIALECT = [];
export const LOCAL_LINES = [];
export const hornOn = 0;

const surroundings = {
  // fleet is assigned in setup of the traffic scripts, so it is read when needed
  get vehicles() {
    return fleet;
  },
  clearanceAt: gapAt,
  distanceToVehicle: rectDistance,
  random: Math.random,
  speak: (person) => speak(person),
};
export function evade(p, px, pz, wx, wz, dt) {
  evadeVehicles(p, { x: px, z: pz }, { x: wx, z: wz }, dt, surroundings);
}
export function clearPeople(ve, X, Z, A) {
  return clearStanding(ve, { x: X, z: Z, angle: A }, people, surroundings);
}
export function dialectLine() {
  return pickDialectLine(game, { general: DIALECT, local: LOCAL_LINES }, Math.random);
}
export function speak(p, text = dialectLine()) {
  board.speak(p, text);
}
export function placeBubbles() {
  board.place();
}
export function honk(ve) {
  if (typeof sfxHorn === 'function') sfxHorn(ve);
  const talker = scareNearby(ve, people, Math.random);
  if (talker) speak(talker);
}
let board;
export function setup() {
  DIALECT.push(...content.people.dialect);
  LOCAL_LINES.push(...content.people.localLines);
  game.walkLast = 0;
  const point = new T.Vector3();
  board = new SpeechBubbles(
    2,
    {
      now: () => performance.now(),
      isCovered: () => !document.getElementById('big').hidden,
      project: (x, y, z) => point.set(x, y, z).project(C),
      screen: () => ({ width: innerWidth, height: innerHeight }),
    },
    document.body,
  );
  bubbles = board.bubbles;
  bubbleAt = point;
  addEventListener('keydown', (e) => {
    if (
      e.code == 'KeyH' &&
      !e.repeat &&
      game.drive &&
      game.ride &&
      !archive.open &&
      document.getElementById('big').hidden
    )
      honk(game.ride);
  });
}
