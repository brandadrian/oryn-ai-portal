// SANGAL ONE · Qualität gut, mittel, niedrig: die Wahl gilt ab dem Laden. Am Desktop startet das Spiel mit gut, auf dem Handy mit niedrig
// near, hood, far, part, small: Sichtweite der feinen Fassadenteile in Metern · view: Kacheln, feine Häuser und Bäume · gap: Abstand zwischen zwei Schattenbildern in Millisekunden
import { session } from '../../../app/browser-session';
import { game } from '../state.js';

export let LEVELS, LEVEL, DETAIL, savedSpot;
// Andere Stufe: merken und am gleichen Ort neu laden, denn Bilder und Schatten entstehen beim Start
export function chooseLevel(n) {
  if (n == LEVEL) return;
  try {
    localStorage.setItem('qualitaet', n);
    sessionStorage.setItem(
      'ort',
      [game.x, game.z, game.a].map((v) => v.toFixed(2)),
    );
  } catch {}
  let u = new URL(location);
  u.searchParams.delete('qualitaet');
  u.hash = '';
  history.replaceState(null, '', u.href.replace(/#$/, ''));
  location.reload();
}
export function setup() {
  LEVELS = {
    gut: {
      name: 'Gut',
      pixels: 2,
      near: 75,
      hood: 120,
      far: Infinity,
      part: Infinity,
      small: Infinity,
      soft: true,
      shadow: 2048,
      bias: 0.048,
      gap: 0,
      sharp: 8,
      view: { load: 470, drop: 700, fine: 85, rough: 150, tree: 130, solid: 60 },
      walls: 150,
      ground: 1536,
      mirror: 45,
      picture: 8192,
      signs: 1,
      big: true,
      crowd: 28,
      lights: [160, 210],
      cars: 16,
      build: 4,
    },
    mittel: {
      name: 'Mittel',
      pixels: 1.5,
      near: 60,
      hood: 90,
      far: 260,
      part: 280,
      small: 170,
      soft: true,
      shadow: 2048,
      bias: 0.048,
      gap: 600,
      sharp: 4,
      view: { load: 400, drop: 610, fine: 65, rough: 120, tree: 90, solid: 60 },
      walls: 120,
      ground: 1024,
      mirror: 25,
      picture: 8192,
      signs: 1,
      big: true,
      crowd: 20,
      lights: [130, 175],
      cars: 12,
      build: 4,
    },
    niedrig: {
      name: 'Niedrig',
      pixels: 1.25,
      near: 41,
      hood: 60,
      far: 170,
      part: 190,
      small: 110,
      soft: false,
      shadow: 1024,
      bias: 0.08,
      gap: 1200,
      sharp: 2,
      view: { load: 330, drop: 520, fine: 50, rough: 100, tree: 60, solid: 60 },
      walls: 90,
      ground: 1024,
      mirror: 14,
      picture: 2200,
      signs: 0.6,
      big: false,
      crowd: 14,
      lights: [110, 150],
      cars: 8,
      build: 3,
    },
  };
  LEVEL = (() => {
    let wish = /[?&]qualitaet=(\w+)/.exec(location.search)?.[1];
    if (!wish)
      try {
        wish = localStorage.getItem('qualitaet');
      } catch {}
    return Object.hasOwn(LEVELS, wish || '')
      ? wish
      : document.documentElement.classList.contains('touch')
        ? 'niedrig'
        : 'gut';
  })();
  DETAIL = LEVELS[LEVEL];
  savedSpot = null;
  try {
    let s = sessionStorage.getItem('ort');
    sessionStorage.removeItem('ort');
    if (s) savedSpot = [0, ...s.split(',').map(Number)];
  } catch {}
  // Hat der Browser die Seite mitten im Spiel verworfen, geht es am gleichen Ort weiter
  let lost = session.takeInterrupted();
  if (lost) savedSpot ||= [0, lost.x, lost.z, lost.angle];
}
