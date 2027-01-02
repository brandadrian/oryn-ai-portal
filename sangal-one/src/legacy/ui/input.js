// SANGAL ONE · Tastatur und Maus
import { game } from '../core/state.js';
import { showStart, starting } from './start.js';
import { settings } from './settings.js';
import { info, showInfo } from './info.js';
import { archive, guide } from './guide.js';
import { startHop } from './camera.js';
import { targets } from '../people/player.js';
import { mapView } from './citymap.js';
import { toggleRide } from '../traffic/vehicles.js';

export let lastLook;
export function key(...s) {
  return +s.some((k) => game.keys[k]);
}
export function setup() {
  window.onkeydown = (e) => {
    if (starting || settings.open) return;
    if (e.code == 'KeyL' && !e.repeat && !info.open) {
      guide();
      return;
    }
    if (archive.open) return;
    if (e.code == 'KeyI' && !e.repeat) {
      showInfo();
      return;
    }
    if (info.open) return;
    game.keys[e.code] = 1;
    if (e.repeat) return;
    if (e.code == 'Space' && document.getElementById('big').hidden) startHop();
    if (e.code == 'Escape') {
      document.getElementById('big').hidden = true;
    }
    if (/^Digit[0-9]$/.test(e.code)) {
      game.exploring = false;
      game.idx = (+e.code.at(-1) + 9) % 10;
      let t = targets[game.idx];
      game.x = t[0];
      game.z = t[1];
      game.a = t[4];
      game.pitch = t[5];
      game.drive = false;
      game.v = 0;
      document.getElementById('big').hidden = true;
    }
    if (e.code == 'KeyM') {
      document.getElementById('big').hidden = !document.getElementById('big').hidden;
      mapView.x = game.x;
      mapView.z = game.z;
    }
    if (e.code == 'KeyR' && !e.repeat) {
      showStart();
      return;
    }
    if (e.code == 'KeyE' && document.getElementById('big').hidden) toggleRide();
    if (e.code == 'KeyF' && document.getElementById('big').hidden) game.secondRide();
  };
  lastLook = -9999;
  window.onkeyup = (e) => (game.keys[e.code] = 0);
  window.onblur = () => (game.keys = {});
  window.onmousemove = (e) => {
    if (
      e.buttons &&
      !archive.open &&
      !info.open &&
      !starting &&
      !settings.open &&
      document.getElementById('big').hidden
    ) {
      if (game.drive) {
        game.carLook += e.movementX * 0.004;
        lastLook = performance.now();
      } else game.a += e.movementX * 0.004;
      game.pitch = Math.max(-1, Math.min(1.45, game.pitch - e.movementY * 0.004));
    }
  };
}
