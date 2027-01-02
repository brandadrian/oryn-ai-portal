// SANGAL ONE · Main loop: who does what in every picture. See app/loop/
import { parts } from '../parts.js';
import { GameLoop } from '../../app/loop/game-loop';
import { describeExploring, describeTour, nameOfPlayerPlace, nextStopOf } from '../../app/loop/status-line';
import { steerWalker, walkOn } from '../../app/loop/walking';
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
  const turn = parts.input.key('KeyD', 'ArrowRight') - parts.input.key('KeyA', 'ArrowLeft');
  if (game.drive) {
    parts.vehicles.driveVehicle(dt, move, turn || parts.touch.touchMove[0]);
    return 0;
  }
  const look = parts.input.key('KeyQ') - parts.input.key('KeyZ');
  const isRunning = !!parts.input.key('ShiftLeft', 'ShiftRight');
  const side = steerWalker(
    game,
    { move, turn: turn || parts.touch.touchMove[0], look, isRunning, stick: parts.touch.touchMove },
    dt,
  );
  const visible = parts.people.people.filter(({ group }) => group.visible).map(({ group }) => group.position);
  walkOn(game, side, dt, visible, parts.player.blocked);
  return side;
}

function advance(dt, now) {
  if (parts.start.starting) game.keys = {};
  const { x, z } = game;
  const move = parts.input.key('KeyW', 'ArrowUp') - parts.input.key('KeyS', 'ArrowDown');
  const side = movePlayer(dt, move);
  parts.decks.levelStep();
  parts.vehicles.lifeStep(dt);
  parts.districts.districtStep(now);
  parts.districtLife.districtLife(dt);
  parts.railway.railwayStep(dt);
  parts.camera.moveHero(
    dt,
    Math.hypot(game.x - x, game.z - z),
    parts.start.starting || move < 0 ? Math.PI : -side,
  );
  game.heroStep(dt);
  parts.mustard.mustard.update(dt);
  parts.calledPeople.playerPhone?.update(dt);
  parts.footballTraining.footballTraining?.update(dt);
  parts.camera.placeCamera(dt, now - parts.input.lastLook < LOOKS_AROUND_MS);
  if (parts.start.starting) parts.start.startCamera(now);
  moveSun();
  if (now - game.lastUI > DISPLAY_EVERY_MS) {
    game.lastUI = now;
    updateDisplay();
  }
}

// Shadows are only drawn around the player
function moveSun() {
  if (Math.hypot(game.x - game.sx, game.z - game.sz) <= SHADOWS_AFTER_M) return;
  game.sx = game.x;
  game.sz = game.z;
  parts.renderer.sun.position.set(game.x + 95, 181 + parts.player.standY(), game.z + 28);
  parts.renderer.sun.target.position.set(game.x, parts.player.standY(), game.z);
  parts.renderer.R.shadowMap.needsUpdate = true;
}

function updateDisplay() {
  if (parts.districts.coreShown) parts.facades.facadeDetail();
  const name = nameOfPlayerPlace(
    game,
    parts.shapes.roads,
    parts.player.targets,
    parts.districts.districtStreet,
  );
  const speed = game.drive ? game.v : null;
  if (!game.exploring) game.idx = nextStopOf(parts.player.targets, game.idx, game);
  const texts = game.exploring
    ? describeExploring(name, speed)
    : describeTour(name, speed, parts.player.targets, game.idx, game);
  byId('loc').textContent = texts.place;
  byId('count').textContent = texts.count;
  byId('msg').textContent = texts.message;
  byId('help').innerHTML = isMapOpen() ? '' : helpText();
  parts.player.drawMap(byId('map'), false);
  if (isMapOpen()) parts.player.drawMap(byId('big'), true);
}

function helpText() {
  const busHelp = game.busHelp();
  if (busHelp) return busHelp;
  if (game.drive) return '<strong>E</strong>　aussteigen';
  return parts.vehicles.nearVehicle() ? '<strong>E</strong>　einsteigen' : '';
}

function draw(dt, now) {
  cityTime += dt * 1000;
  parts.pedestrians.walk(cityTime);
  parts.people.batchCrowd();
  parts.reactions.placeBubbles();
  parts.quality.shadowTurn(now);
  parts.renderer.R.render(parts.renderer.S, parts.renderer.C);
}

function isPaused() {
  parts.guide.trigger.hidden = isMapOpen();
  return parts.guide.archive.open || parts.info.info.open || parts.settings.settings.open;
}

export function setup() {
  game.exploring = true;
  game.lastUI = -999;
  cityTime = 0;
  loop = new GameLoop(
    { isPaused, isMapOpen, measure: parts.quality.qualityStep, advance, draw },
    performance.now(),
  );
  loop.start();
}
