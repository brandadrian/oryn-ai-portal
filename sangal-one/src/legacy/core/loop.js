// SANGAL ONE · Main loop: who does what in every picture. See app/loop/
import { GameLoop } from '../../app/loop/game-loop';
import { describeExploring, describeTour, nameOfPlayerPlace, nextStopOf } from '../../app/loop/status-line';
import { steerWalker, walkOn } from '../../app/loop/walking';
import { levelStep } from '../city/decks.js';
import { coreShown, districtStep, districtStreet } from '../city/districts.js';
import { facadeDetail } from '../city/facades.js';
import { playerPhone } from '../people/called-people.js';
import { footballTraining } from '../people/football-training.js';
import { mustard } from '../people/mustard/mustard.js';
import { walk } from '../people/pedestrians.js';
import { batchCrowd, people } from '../people/people.js';
import { blocked, drawMap, standY, targets } from '../people/player.js';
import { placeBubbles } from '../people/reactions.js';
import { districtLife } from '../traffic/district-life.js';
import { railwayStep } from '../traffic/railway.js';
import { driveVehicle, lifeStep, nearVehicle } from '../traffic/vehicles.js';
import { moveHero, placeCamera } from '../ui/camera.js';
import { archive, trigger } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { key, lastLook } from '../ui/input.js';
import { settings } from '../ui/settings.js';
import { startCamera, starting } from '../ui/start.js';
import { touchMove } from '../ui/touch.js';
import { roads } from './parts.js';
import { qualityStep, shadowTurn } from './quality/quality.js';
import { C, PI, R, S, hypot, sun } from './renderer.js';
import { game } from './state.js';

// Milliseconds that have passed in the city
export let cityTime;
let loop;
export const step = (now) => loop.step(now);

const DISPLAY_EVERY_MS = 100;
const SHADOWS_AFTER_M = 42;
const LOOKS_AROUND_MS = 1500;
const byId = (id) => document.getElementById(id);
const isMapOpen = () => !byId('big').hidden;

// Returns how far to the side of the view the player walks
function movePlayer(dt, move) {
  const turn = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
  if (game.drive) {
    driveVehicle(dt, move, turn || touchMove[0]);
    return 0;
  }
  const look = key('KeyQ') - key('KeyZ');
  const isRunning = !!key('ShiftLeft', 'ShiftRight');
  const side = steerWalker(game, { move, turn: turn || touchMove[0], look, isRunning, stick: touchMove }, dt);
  const visible = people.filter(({ group }) => group.visible).map(({ group }) => group.position);
  walkOn(game, side, dt, visible, blocked);
  return side;
}

function advance(dt, now) {
  if (starting) game.keys = {};
  const { x, z } = game;
  const move = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown');
  const side = movePlayer(dt, move);
  levelStep();
  lifeStep(dt);
  districtStep(now);
  districtLife(dt);
  railwayStep(dt);
  moveHero(dt, hypot(game.x - x, game.z - z), starting || move < 0 ? PI : -side);
  game.heroStep(dt);
  mustard.update(dt);
  playerPhone?.update(dt);
  footballTraining?.update(dt);
  placeCamera(dt, now - lastLook < LOOKS_AROUND_MS);
  if (starting) startCamera(now);
  moveSun();
  if (now - game.lastUI > DISPLAY_EVERY_MS) {
    game.lastUI = now;
    updateDisplay();
  }
}

// Shadows are only drawn around the player
function moveSun() {
  if (hypot(game.x - game.sx, game.z - game.sz) <= SHADOWS_AFTER_M) return;
  game.sx = game.x;
  game.sz = game.z;
  sun.position.set(game.x + 95, 181 + standY(), game.z + 28);
  sun.target.position.set(game.x, standY(), game.z);
  R.shadowMap.needsUpdate = true;
}

function updateDisplay() {
  if (coreShown) facadeDetail();
  const name = nameOfPlayerPlace(game, roads, targets, districtStreet);
  const speed = game.drive ? game.v : null;
  if (!game.exploring) game.idx = nextStopOf(targets, game.idx, game);
  const texts = game.exploring
    ? describeExploring(name, speed)
    : describeTour(name, speed, targets, game.idx, game);
  byId('loc').textContent = texts.place;
  byId('count').textContent = texts.count;
  byId('msg').textContent = texts.message;
  byId('help').innerHTML = isMapOpen() ? '' : helpText();
  drawMap(byId('map'), false);
  if (isMapOpen()) drawMap(byId('big'), true);
}

function helpText() {
  const busHelp = game.busHelp();
  if (busHelp) return busHelp;
  if (game.drive) return '<strong>E</strong>　aussteigen';
  return nearVehicle() ? '<strong>E</strong>　einsteigen' : '';
}

function draw(dt, now) {
  cityTime += dt * 1000;
  walk(cityTime);
  batchCrowd();
  placeBubbles();
  shadowTurn(now);
  R.render(S, C);
}

function isPaused() {
  trigger.hidden = isMapOpen();
  return archive.open || info.open || settings.open;
}

export function setup() {
  game.exploring = true;
  game.lastUI = -999;
  cityTime = 0;
  loop = new GameLoop({ isPaused, isMapOpen, measure: qualityStep, advance, draw }, performance.now());
  loop.start();
}
