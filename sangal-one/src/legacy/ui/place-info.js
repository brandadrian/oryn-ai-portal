// SANGAL ONE · Infotexte: wer bei einem bekannten Ort ankommt, liest kurz, was er sieht
import { dataFolder } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { hypot } from '../core/renderer.js';
import { archive } from './guide.js';
import { info } from './info.js';
import { starting } from './start.js';
import { settings } from './settings.js';

export function setup() {
  {
    const card = document.createElement('article');
    card.id = 'placeCard';
    card.hidden = true;
    card.setAttribute('role', 'status');
    document.body.append(card);
    const seen = new Map(),
      RADIUS = 38,
      PAUSE = 240,
      SHOWN = 11;
    let list = [],
      next = 0,
      hide = 0,
      now = null;
    fetch(dataFolder + 'place-texts.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((l) => (list = l))
      .catch(() => {});
    card.onclick = () => {
      card.hidden = true;
    };
    setInterval(() => {
      let t = performance.now() / 1000;
      if (!card.hidden && (t > hide || (now && hypot(now[1] - game.x, now[2] - game.z) > RADIUS * 2.5)))
        card.hidden = true;
      if (
        t < next ||
        !document.getElementById('big').hidden ||
        archive.open ||
        info.open ||
        starting ||
        settings.open ||
        (game.drive && Math.abs(game.v) > 6)
      )
        return;
      let best = null,
        d = RADIUS;
      for (let p of list) {
        let q = hypot(p[1] - game.x, p[2] - game.z);
        if (q < d && !(t - (seen.get(p) ?? -1e9) < PAUSE)) {
          best = p;
          d = q;
        }
      }
      if (!best) return;
      seen.set(best, t);
      now = best;
      card.innerHTML = '<b></b><p></p>';
      card.firstChild.textContent = best[0];
      card.lastChild.textContent = best[3];
      card.hidden = false;
      hide = t + SHOWN;
      next = t + SHOWN + 4;
    }, 600);
  }
}
