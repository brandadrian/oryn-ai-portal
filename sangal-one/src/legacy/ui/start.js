// SANGAL ONE · Startbildschirm: Spielfigur und Startort wählen. Dahinter steht die Figur schon am gewählten Ort
import { game } from '../core/state.js';
import { hotspot } from './hotspots.js';
import { CHARACTERS, character, chooseCharacter } from '../people/characters.js';
import { jumpTo } from './travel.js';
import { keepSession } from '../../app/browser-session';
import { travelTarget } from './citymap.js';
import { C, R, atan2, cos, sin, sky } from '../core/renderer.js';
import { toggleRide } from '../traffic/vehicles.js';
import { feet } from '../city/decks.js';
import { leafClear } from '../city/trees.js';
import { hero } from '../people/people.js';
import { savedSpot } from '../core/quality/levels.js';

export let START_PLACES, starting, showStart, beginGame, startCamera;
export function setup() {
  START_PLACES = ['Marktplatz', 'Bahnhof', 'Universität', 'Olma', 'Drei Weieren', 'Stadion'].map(hotspot);
  starting = false;
  {
    const root = document.documentElement,
      panel = document.createElement('main');
    panel.id = 'start';
    panel.hidden = true;
    panel.innerHTML =
      '<h1>SANGAL <i>ONE</i></h1><p class=lead>St. Gallen im Sommer, zu Fuss und auf Rädern.</p><h2>Wer bist du?</h2><div class=figures>' +
      Object.entries(CHARACTERS)
        .map(
          ([k, c]) =>
            '<button data-figure=' + k + '><b>' + c.name + '</b><span>' + c.text + '</span></button>',
        )
        .join('') +
      '</div><h2>Wo geht es los?</h2><div class=spots>' +
      START_PLACES.map(
        (p, i) => '<button data-place=' + i + '><b>' + p[0] + '</b><span>' + p[1] + '</span></button>',
      ).join('') +
      '</div><button id=go>Los gehts</button><footer>Karte: © <a href="https://www.openstreetmap.org/copyright" target=_blank rel=noopener>OpenStreetMap-Mitwirkende</a>, ODbL. Gelände und Gebäude: © swisstopo. Stadt St.Gallen. Alle Nachweise im Infosymbol.</footer>';
    document.body.append(panel);
    let place = 0,
      moving = 0;
    let mark = () => {
      for (let b of panel.querySelectorAll('[data-figure]'))
        b.setAttribute('aria-pressed', b.dataset.figure == character);
      for (let b of panel.querySelectorAll('[data-place]'))
        b.setAttribute('aria-pressed', +b.dataset.place == place);
    };
    function goTo(i) {
      place = i;
      mark();
      let [, , X, Z, u, w] = START_PLACES[i],
        turn = ++moving;
      document.getElementById('go').disabled = true;
      jumpTo(X, Z, () => {
        if (turn != moving) return;
        game.a = atan2(u - game.x, game.z - w);
        game.pitch = 0.065;
        game.lastUI = -999;
        document.getElementById('go').disabled = false;
      });
    }
    panel.onclick = (e) => {
      let b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.figure) {
        chooseCharacter(b.dataset.figure);
        mark();
      } else if (b.dataset.place) {
        goTo(+b.dataset.place);
      } else if (b.id == 'go') beginGame();
    };
    showStart = () => {
      if (starting) return;
      if (game.drive) toggleRide(true);
      document.getElementById('big').hidden = true;
      game.keys = {};
      game.exploring = true;
      starting = true;
      panel.hidden = false;
      root.classList.add('starting');
      goTo(0);
      document.getElementById('go').focus({ preventScroll: true });
    };
    beginGame = () => {
      if (!starting || document.getElementById('go').disabled) return;
      starting = false;
      panel.hidden = true;
      root.classList.remove('starting');
      game.keys = {};
      game.lastUI = -999;
      document.getElementById('go').blur();
    };
    addEventListener('keydown', (e) => {
      if (starting && (e.code == 'Enter' || e.code == 'NumpadEnter') && e.target.tagName != 'BUTTON')
        beginGame();
    });
    // Kamera vor der Figur: sie steht neben der Tafel, auf dem Hochformat darüber
    startCamera = (now) => {
      let wide = innerWidth > innerHeight,
        sway = 0.16 * sin(now * 0.00022),
        yaw = game.a + sway,
        d = wide ? 2.55 : 3.3,
        shift = wide ? -Math.min(0.5, ((0.28 * innerWidth) / innerHeight) * 0.62) : 0;
      C.position.set(game.x - sin(yaw) * d, feet() + 1.42, game.z + cos(yaw) * d);
      C.rotation.set(wide ? -0.06 : -0.36, -(yaw + shift), 0, 'YXZ');
      sky.position.copy(C.position);
      leafClear.value = d;
      hero.group.visible = true;
    };
    // Mit Ort in der Adresse oder nach dem Umschalten der Qualität geht es direkt weiter
    if (!savedSpot && !/^#-?\d/.test(location.hash)) showStart();
    keepSession(
      () => (starting ? null : { x: game.x, z: game.z, ...travelTarget, angle: game.a }),
      R.domElement,
    );
  }
}
