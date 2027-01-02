// SANGAL ONE · Hotspots: Orte und Läden zum Hinspringen
import { game } from '../core/state.js';
import { info } from './info.js';
import { settings } from './settings.js';
import { starting } from './start.js';
import { jumpTo } from './travel.js';
import { atan2, hypot } from '../core/renderer.js';
import { HOTSPOTS } from './hotspots.js';

export let archive, trigger;
export function guide() {
  if (archive.open) {
    archive.close();
    return;
  }
  if (info.open || settings.open || starting) return;
  document.getElementById('big').hidden = true;
  game.keys = {};
  archive.showModal();
  game.guideOpened();
}
// Eine Liste je Gruppe, das Ziel liegt danach in der Bildmitte
export function spotButton([name, area, X, Z, tx, tz]) {
  let b = document.createElement('button'),
    note = document.createElement('small');
  b.textContent = name;
  note.textContent = area;
  b.append(note);
  b.onclick = () => {
    archive.close();
    game.exploring = true;
    game.drive = false;
    game.v = 0;
    game.keys = {};
    jumpTo(X, Z, () => {
      if (hypot(tx - game.x, tz - game.z) > 1.5) game.a = atan2(tx - game.x, game.z - tz);
      game.pitch = 0.108;
      game.lastUI = -999;
    });
  };
  return b;
}
export function setup() {
  archive = document.createElement('dialog');
  archive.id = 'guide';
  archive.innerHTML = `<button id="exitGuide">Schliessen　L</button><small>ST. GALLEN　 /　 SOMMER</small><h2>Hotspots</h2><p>Wähle einen Ort und du stehst davor.</p>`;
  document.body.append(archive);
  game.guideOpened = () => {};
  trigger = document.createElement('button');
  trigger.id = 'guideTrigger';
  trigger.textContent = document.documentElement.classList.contains('touch') ? 'Hotspots' : 'Hotspots　L';
  document.body.append(trigger);
  trigger.onclick = guide;
  document.getElementById('exitGuide').onclick = guide;
  archive.onclose = () => (game.keys = {});
  for (let [group, list] of Object.entries(HOTSPOTS)) {
    let h = document.createElement('h3'),
      nav = document.createElement('nav');
    h.textContent = group;
    nav.append(...list.map(spotButton));
    archive.append(h, nav);
  }
}
