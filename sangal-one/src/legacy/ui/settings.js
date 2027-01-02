// SANGAL ONE · Zahnrad: Bildqualität, Lautstärke, Startort und Spielfigur
import { game } from '../core/state.js';
import { LEVEL, LEVELS, chooseLevel } from '../core/quality/levels.js';
import { setSound, setVolume, soundOn, volume } from '../audio/sound.js';
import { showStart, starting } from './start.js';
import { archive } from './guide.js';
import { info } from './info.js';

export let showSettings, settings;
export function setup() {
  settings = document.createElement('dialog');
  settings.id = 'settings';
  {
    let root = document.documentElement,
      touch = root.classList.contains('touch'),
      button = document.createElement('button');
    settings.innerHTML =
      '<button class=close>Schliessen' +
      (touch ? '' : '　O') +
      '</button><h2>Einstellungen</h2><article><h3>Bildqualität</h3><p class=choice>' +
      Object.entries(LEVELS)
        .map(
          ([n, l]) =>
            '<button data-level=' + n + ' aria-pressed=' + (n == LEVEL) + '>' + l.name + '</button>',
        )
        .join('') +
      '</p><p>Gut zeigt alle Details in voller Auflösung. Mittel und Niedrig laufen flüssiger. Das Spiel lädt kurz neu, du bleibst am gleichen Ort.</p></article><article><h3>Lautstärke</h3>' +
      [
        ['all', 'Gesamt'],
        ['sfx', 'Stadt und Fahrzeuge'],
        ['radio', 'Radio'],
      ]
        .map(
          ([k, t]) =>
            '<label>' +
            t +
            '<input type=range min=0 max=100 data-volume=' +
            k +
            ' value=' +
            volume[k] +
            '><output>' +
            volume[k] +
            '</output></label>',
        )
        .join('') +
      '<p class=choice><button id=muteButton></button></p></article><article><h3>Spiel</h3><p class=choice><button id=newStart>Startort und Figur wählen</button></p></article>';
    button.id = 'settingsTrigger';
    button.title = 'Einstellungen';
    button.setAttribute('aria-label', 'Einstellungen: Bildqualität und Lautstärke');
    button.innerHTML =
      '<svg viewBox="0 0 24 24" width=20 height=20 fill=none stroke=currentColor stroke-width=1.8 aria-hidden=true><circle cx=12 cy=12 r=3.2 /><path d="M10.3 2.8h3.4l.5 2.7 1.9.8 2.3-1.6 2.4 2.4-1.6 2.3.8 1.9 2.7.5v3.4l-2.7.5-.8 1.9 1.6 2.3-2.4 2.4-2.3-1.6-1.9.8-.5 2.7h-3.4l-.5-2.7-1.9-.8-2.3 1.6-2.4-2.4 1.6-2.3-.8-1.9-2.7-.5v-3.4l2.7-.5.8-1.9-1.6-2.3 2.4-2.4 2.3 1.6 1.9-.8z" transform="translate(0 -1) scale(1 1.0)"/></svg>';
    document.body.append(settings, button);
    let mute = () =>
      (document.getElementById('muteButton').textContent = soundOn ? 'Ton ausschalten' : 'Ton einschalten');
    button.onclick = () => {
      button.blur();
      showSettings();
    };
    settings.querySelector('.close').onclick = () => settings.close();
    settings.onclose = () => (game.keys = {});
    settings.onclick = (e) => {
      if (e.target === settings) settings.close();
      else if (e.target.dataset.level) chooseLevel(e.target.dataset.level);
    };
    settings.oninput = (e) => {
      let k = e.target.dataset.volume;
      if (k) {
        e.target.nextSibling.value = e.target.value;
        setVolume(k, +e.target.value);
      }
    };
    document.getElementById('muteButton').onclick = () => {
      setSound(!soundOn);
      mute();
    };
    document.getElementById('newStart').onclick = () => {
      settings.close();
      showStart();
    };
    showSettings = () => {
      if (settings.open) {
        settings.close();
        return;
      }
      if (archive.open || info.open || starting) return;
      document.getElementById('big').hidden = true;
      game.keys = {};
      mute();
      settings.showModal();
    };
    addEventListener('keydown', (e) => {
      if (e.code == 'KeyO' && !e.repeat) showSettings();
    });
  }
}
