// Main loop: who does what in every picture. See app/loop/
import type { Object3D } from 'three';
import type { TourStop } from '../../../domain/people/player-rules';
import { pageCanvas, pageElement } from '../../../ui/page-elements';
import { createFrameCounter } from '../../../ui/settings/frame-counter';
import { GameLoop } from '../../loop/game-loop';
import { FrameLimiter, FrameMeter, FrameRate, MOST_FRAMES } from '../../quality/frame-rate';
import {
  describeExploring,
  describeTour,
  nameOfPlayerPlace,
  nextStopOf,
  type StatusTexts,
} from '../../loop/status-line';
import { steerWalker, walkOn } from '../../loop/walking';
import { parts } from '../parts';
import { game } from './state';

/** Milliseconds that have passed in the city */
export let cityTime: number;
let loop: GameLoop;
export const frameRate = new FrameRate(() => localStorage);
const limiter = new FrameLimiter();
const meter = new FrameMeter();
const counter = createFrameCounter();

export function step(now: number): void {
  loop.step(now);
}

const DISPLAY_EVERY_MS = 100;
const SHADOWS_AFTER_M = 42;
const LOOKS_AROUND_MS = 1500;
/** From the player to the sun, the height counts from the ground */
const SUN = { x: 95, y: 181, z: 28 };
const LEAVE = '<strong>E</strong>　aussteigen';
const ENTER = '<strong>E</strong>　einsteigen';

/** What moves with the city. The phone and the training only exist in years that have them. */
interface Moving {
  update: (dt: number) => void;
}

/** Returns how far to the side of the view the player walks. */
function movePlayer(dt: number, move: number): number {
  const { key } = parts.input;
  const stick = parts.touch.touchMove;
  const turn = key('KeyD') - key('KeyA') || stick[0];
  if (parts.funicular.riding) {
    parts.funicular.advance(dt, turn);
    return 0;
  }
  parts.funicular.advance(dt, 0);
  if (game.drive) {
    parts.vehicles.driveVehicle(dt, move, turn);
    return 0;
  }
  const look = key('KeyQ') - key('KeyZ');
  const isRunning = Boolean(key('ShiftLeft', 'ShiftRight'));
  const side = steerWalker(game, { move, turn, look, isRunning, stick }, dt);
  const crowd: { people: readonly { group: Object3D }[] } = parts.people;
  const visible = crowd.people.filter(({ group }) => group.visible).map(({ group }) => group.position);
  walkOn(game, side, dt, visible, parts.player.blocked);
  return side;
}

function moveTraffic(dt: number): void {
  const cars: { districtLife: Moving['update'] } = parts.districtLife;
  const trains: { railwayStep: Moving['update'] } = parts.railway;
  cars.districtLife(dt);
  trains.railwayStep(dt);
}

function moveFeatures(dt: number): void {
  const mustard: { mustard: Moving } = parts.mustard;
  const missions: { missions?: Moving } = parts.missions;
  const phone: { playerPhone?: Moving } = parts.calledPeople;
  const football: { footballTraining?: Moving } = parts.footballTraining;
  mustard.mustard.update(dt);
  parts.pipoGreeting.updateGreeting(dt);
  missions.missions?.update(dt);
  phone.playerPhone?.update(dt);
  football.footballTraining?.update(dt);
}

function advance(dt: number, now: number): void {
  const { camera, input, start } = parts;
  if (start.starting || parts.loading.gate.isCovering) game.keys = {};
  const { x, z } = game;
  const move = input.key('KeyW') - input.key('KeyS');
  const side = movePlayer(dt, move);
  parts.decks.levelStep();
  parts.vehicles.lifeStep(dt);
  parts.districts.districtStep(now);
  moveTraffic(dt);
  const facing = start.starting ? start.facing() : move < 0 ? Math.PI : -side;
  camera.moveHero(dt, Math.hypot(game.x - x, game.z - z), facing);
  game.heroStep(dt);
  moveFeatures(dt);
  parts.grass.grassStep(dt);
  camera.placeCamera(dt, now - input.lastLook < LOOKS_AROUND_MS);
  if (start.starting) start.startCamera(now);
  moveSun();
  if (now - game.lastUI > DISPLAY_EVERY_MS) {
    game.lastUI = now;
    updateDisplay();
  }
}

/** Shadows are only drawn around the player. */
function moveSun(): void {
  if (Math.hypot(game.x - game.sx, game.z - game.sz) <= SHADOWS_AFTER_M) return;
  game.sx = game.x;
  game.sz = game.z;
  const { sun, R: renderer } = parts.renderer;
  const ground = parts.player.standY();
  sun.position.set(game.x + SUN.x, SUN.y + ground, game.z + SUN.z);
  sun.target.position.set(game.x, ground, game.z);
  renderer.shadowMap.needsUpdate = true;
}

function describePlayer(): StatusTexts {
  const { targets: stops }: { targets: readonly TourStop[] } = parts.player;
  const name =
    parts.decks.levelOn?.name ??
    nameOfPlayerPlace(game, parts.shapes.roads, stops, parts.districts.districtStreet);
  const speed = game.drive ? game.v : null;
  if (game.exploring) return describeExploring(name, speed);
  game.idx = nextStopOf(stops, game.idx, game);
  return describeTour(name, speed, stops, game.idx, game);
}

function updateDisplay(): void {
  const isMapOpen = parts.menuHost.isMapOpen();
  if (parts.districts.coreShown) parts.facades.facadeDetail();
  const { place, count, message } = describePlayer();
  pageElement('loc').textContent = place;
  pageElement('count').textContent = count;
  pageElement('msg').textContent = message;
  pageElement('help').innerHTML = isMapOpen ? '' : helpText();
  parts.player.drawMap(pageCanvas('map'), false);
  if (isMapOpen) parts.player.drawMap(pageCanvas('big'), true);
}

function helpText(): string {
  const funicular = parts.funicular.help();
  if (funicular) return funicular;
  const busHelp = game.busHelp();
  if (busHelp) return busHelp;
  if (game.drive) return LEAVE;
  return parts.vehicles.nearVehicle() ? ENTER : '';
}

function draw(dt: number, now: number): void {
  cityTime += dt * 1000;
  parts.people.fillPlaces();
  parts.pedestrians.walk(cityTime);
  parts.people.dressNearPeople(cityTime, dt);
  parts.people.batchCrowd();
  parts.seated.placeSeated();
  parts.reactions.placeBubbles();
  parts.quality.shadowTurn(now);
  const { R: renderer, S: scene, C: camera } = parts.renderer;
  // Without the graphics card nothing can be drawn, the page loads again in a moment: app/browser-session.ts
  if (!renderer.getContext().isContextLost()) renderer.render(scene, camera);
  const rate = meter.count(now);
  counter.show(frameRate.isShown, rate);
}

const isDue = (now: number): boolean => limiter.isDue(now, frameRate.limit);

/** A lower limit makes the pictures slow on purpose, the quality must not answer to that. */
function measure(gap: number): void {
  if (frameRate.limit === MOST_FRAMES) parts.quality.qualityStep(gap);
}

function isPaused(): boolean {
  const { guide, menuHost } = parts;
  guide.guideWindow.window.trigger.hidden = menuHost.isMapOpen();
  // Behind the start screen the city goes on
  return menuHost.isWindowOpen('start');
}

export function setup(): void {
  game.exploring = true;
  game.lastUI = -999;
  cityTime = 0;
  loop = new GameLoop(
    { isDue, isPaused, isMapOpen: parts.menuHost.isMapOpen, measure, advance, draw },
    performance.now(),
  );
  loop.start();
}
