// SANGAL ONE · Hauptschleife
import { game } from './state.js';
import { archive, trigger } from '../ui/guide.js';
import { info } from '../ui/info.js';
import { settings } from '../ui/settings.js';
import { qualityStep, shadowTurn } from './quality/quality.js';
import { startCamera, starting } from '../ui/start.js';
import { key, lastLook } from '../ui/input.js';
import { touchMove } from '../ui/touch.js';
import { driveVehicle, lifeStep, nearVehicle } from '../traffic/vehicles.js';
import { C, PI, R, S, atan2, cos, hypot, sin, sun } from './renderer.js';
import { batchCrowd, people } from '../people/people.js';
import { blocked, drawMap, standY, targets } from '../people/player.js';
import { levelStep } from '../city/decks.js';
import { coreShown, districtStep, districtStreet, inCore } from '../city/districts.js';
import { districtLife } from '../traffic/district-life.js';
import { railwayStep } from '../traffic/railway.js';
import { moveHero, placeCamera } from '../ui/camera.js';
import { playerPhone } from '../people/called-people.js';
import { footballTraining } from '../people/football-training.js';
import { mustard } from '../people/mustard/mustard.js';
import { facadeDetail } from '../city/facades.js';
import { roads } from './parts.js';
import { walk } from '../people/pedestrians.js';
import { placeBubbles } from '../people/reactions.js';

export let cityTime, last;
// Ein Fehler in einem Bild darf das Spiel nicht anhalten
export function frame(now) {
  try {
    step(now);
  } catch (e) {
    console.error(e);
  }
  requestAnimationFrame(frame);
}
export function step(now) {
  trigger.hidden = !document.getElementById('big').hidden;
  if (archive.open || info.open || settings.open) {
    last = now;
    return;
  }
  let gap = now - last,
    dt = Math.min(0.08, gap / 1000);
  last = now;
  if (!document.getElementById('big').hidden) dt = 0;
  else qualityStep(gap);
  if (starting) game.keys = {};
  let move = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown'),
    turn = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') || touchMove[0],
    walkTurn = 0;
  if (game.drive) driveVehicle(dt, move, turn);
  else {
    let pace = key('ShiftLeft', 'ShiftRight') ? 7 : 3.6,
      push = Math.min(1, hypot(...touchMove));
    // Joystick: in die gedrückte Richtung gehen, die Kamera dreht langsam nach
    if (push) {
      walkTurn = atan2(touchMove[0], -touchMove[1]);
      game.a += sin(walkTurn) * push * dt * 1.1;
      game.v = push * pace;
    } else {
      game.a += turn * dt * 1.78;
      game.v = move * pace;
    }
    game.pitch = Math.max(-1, Math.min(1.45, game.pitch + dt * (key('KeyQ') - key('KeyZ'))));
  }
  let fromX = game.x,
    fromZ = game.z,
    X = game.x + sin(game.a + walkTurn) * game.v * dt,
    Z = game.z - cos(game.a + walkTurn) * game.v * dt;
  if (!game.drive) {
    if (
      people.some(
        (p) =>
          p.group.visible &&
          hypot(X - p.group.position.x, Z - p.group.position.z) < 0.73 &&
          hypot(X - p.group.position.x, Z - p.group.position.z) <
            hypot(game.x - p.group.position.x, game.z - p.group.position.z),
      )
    ) {
      X = game.x;
      Z = game.z;
    }
    if (!blocked(X, game.z)) game.x = X;
    if (!blocked(game.x, Z)) game.z = Z;
  }
  levelStep();
  lifeStep(dt);
  districtStep(now);
  districtLife(dt);
  railwayStep(dt);
  moveHero(dt, hypot(game.x - fromX, game.z - fromZ), starting || move < 0 ? PI : -walkTurn);
  game.heroStep(dt);
  mustard.update(dt);
  playerPhone?.update(dt);
  footballTraining?.update(dt);
  placeCamera(dt, now - lastLook < 1500);
  if (starting) startCamera(now);
  if (hypot(game.x - game.sx, game.z - game.sz) > 42) {
    game.sx = game.x;
    game.sz = game.z;
    sun.position.set(game.x + 95, 181 + standY(), game.z + 28);
    sun.target.position.set(game.x, standY(), game.z);
    R.shadowMap.needsUpdate = true;
  }
  if (now - game.lastUI > 100) {
    game.lastUI = now;
    if (coreShown) facadeDetail();
    let nearest = Infinity,
      label = 'Altstadt';
    for (let [p, n] of roads)
      for (let [X, Z] of p) {
        let l = hypot(game.x - X, game.z - Z);
        if (l < nearest) {
          nearest = l;
          label = n;
        }
      }
    if (
      (!inCore(game.x, game.z) || game.x > 170 || game.x < -290 || game.z > 205 || game.z < -370) &&
      districtStreet(game.x, game.z)
    )
      label = districtStreet(game.x, game.z);
    for (let [X, Z, N] of targets) if (hypot(X - game.x, Z - game.z) < 14) label = N;
    if (game.z > 73 && game.z < 132 && game.x > -65 && game.x < 100) label = 'Klosterplatz';
    document.getElementById('loc').textContent =
      label + '  ·  ' + (game.drive ? Math.round(Math.abs(game.v) * 3.6) + ' km/h' : 'Zu Fuss');
    if (
      !game.exploring &&
      game.idx < targets.length &&
      hypot(game.x - targets[game.idx][0], game.z - targets[game.idx][1]) < 9
    )
      game.idx++;
    document.getElementById('count').textContent = 'ALTSTADTTOUR   ' + game.idx + ' / ' + targets.length;
    document.getElementById('msg').textContent =
      game.idx < targets.length
        ? targets[game.idx][2] +
          ' · ' +
          Math.round(hypot(game.x - targets[game.idx][0], game.z - targets[game.idx][1])) +
          ' m'
        : 'Tour geschafft';
    if (game.exploring) {
      document.getElementById('count').textContent = '';
      document.getElementById('msg').textContent = label;
      document.getElementById('loc').textContent = game.drive
        ? Math.round(Math.abs(game.v) * 3.6) + ' km/h'
        : 'St. Gallen　•　CH';
    }
    document.getElementById('help').innerHTML = document.getElementById('big').hidden
      ? game.busHelp() ||
        (game.drive
          ? '<strong>E</strong>　aussteigen'
          : nearVehicle()
            ? '<strong>E</strong>　einsteigen'
            : '')
      : '';
    drawMap(document.getElementById('map'), false);
    if (!document.getElementById('big').hidden) drawMap(document.getElementById('big'), true);
  }
  if (document.getElementById('big').hidden) {
    cityTime += dt * 1000;
    walk(cityTime);
    batchCrowd();
    placeBubbles();
    shadowTurn(now);
    R.render(S, C);
  }
}
export function setup() {
  game.exploring = true;
  cityTime = 0;
  last = performance.now();
  game.lastUI = -999;
  requestAnimationFrame(frame);
}
