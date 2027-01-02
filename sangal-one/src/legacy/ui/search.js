// SANGAL ONE · Suche in den Hotspots: bekannte Orte zuerst, dann Läden, Lokale, Haltestellen und Strassen der ganzen Stadt
import { dataFolder } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { archive, spotButton } from './guide.js';
import { HOTSPOTS } from './hotspots.js';
import { districts } from '../city/districts.js';
import { hypot } from '../core/renderer.js';

export function setup() {
  {
    // Andere Namen, unter denen man einen Hotspot auch findet
    const ALSO = {
      Universität: 'hsg uni square martullo jakob',
      Stadion: 'kybunpark kybun fcsg afg arena fussball',
      'Drei Weieren': 'weiher dreilinden baden mannenweier familienbad',
      Kathedrale: 'stiftskirche dom kloster',
      Kantonsspital: 'kssg spital rega helikopter',
      Bahnhof: 'hauptbahnhof sbb',
      Olma: 'messe offa',
      'Roter Platz': 'stadtlounge raiffeisen',
      'Oberer Graben': 'seeger suedbar sudbar news cafe tagblatt',
      Grabenhalle: 'konzert club',
      'Waaghaus und Bohl': 'calatrava us-mex mcdonalds',
      Marktplatz: 'rondelle vadian scala kino rietmann',
      Blumenbergplatz: 'palace',
      'Theater und Tonhalle': 'stadttheater konzert',
      Stiftsbibliothek: 'bibliothek buecher',
    };
    // Vergleich ohne Umlaute und Satzzeichen: Zürcher, Zuercher und Zurcher treffen alle
    const plain = (t) =>
      t
        .toLowerCase()
        .replace(/ä|ae/g, 'a')
        .replace(/ö|oe/g, 'o')
        .replace(/ü|ue/g, 'u')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    const field = document.createElement('input'),
      found = document.createElement('nav'),
      none = document.createElement('p');
    field.type = 'search';
    field.id = 'spotSearch';
    field.placeholder = 'Ort, Laden oder Strasse suchen';
    field.setAttribute('aria-label', 'Ort, Laden oder Strasse suchen');
    field.autocomplete = 'off';
    field.spellcheck = false;
    field.enterKeyHint = 'go';
    found.hidden = none.hidden = true;
    none.textContent = 'Nichts gefunden. Vielleicht ein kürzeres Wort?';
    archive.querySelector('p').after(field, found, none);
    let all = Object.values(HOTSPOTS)
        .flat()
        .map((p) => ({
          p,
          key: plain(p[0]),
          more: plain(p[0] + ' ' + p[1] + ' ' + (ALSO[p[0]] || '')),
          rank: 0,
        })),
      loading = null;
    function fetchPlaces() {
      loading ||= fetch(dataFolder + 'search.json')
        .then((r) => (r.ok ? r.json() : []))
        .then((l) => {
          let [w, e, n, s] = districts.area;
          for (let [name, kind, X, Z] of l)
            if (X > w + 150 && X < e - 150 && Z > n + 150 && Z < s - 150)
              all.push({
                p: [name, kind, X, Z, X, Z],
                key: plain(name),
                more: plain(name + ' ' + kind),
                rank: kind == 'Strasse' ? 2 : kind == 'Bushaltestelle' || kind == 'Parkplatz' ? 3 : 1,
              });
          show();
        })
        .catch(() => (loading = null));
    }
    function show() {
      let words = plain(field.value).split(' ').filter(Boolean),
        on = words.length > 0,
        list = archive.querySelectorAll('h3,nav');
      for (let e of list) if (e != found) e.hidden = on;
      found.hidden = !on;
      none.hidden = true;
      found.replaceChildren();
      if (!on) return;
      let q = words.join(' '),
        hits = all
          .filter((e) =>
            words.every((w) => (' ' + e.more).includes(' ' + w) || (w.length > 2 && e.more.includes(w))),
          )
          .map((e) => ({
            e,
            s:
              e.rank * 10 +
              (e.key == q
                ? 0
                : e.key.startsWith(q)
                  ? 2
                  : (' ' + e.key).includes(' ' + q)
                    ? 5
                    : e.rank
                      ? 12
                      : plain(e.p[1]).includes(q)
                        ? 6
                        : 13) +
              Math.min(8, hypot(e.p[2] - game.x, e.p[3] - game.z) / 700),
          }))
          .sort((a, b) => a.s - b.s)
          .slice(0, 18);
      // Bei Läden mit gleichem Namen hilft die Entfernung
      for (let { e } of hits) {
        let b = spotButton(e.p);
        if (e.rank) {
          let d = hypot(e.p[2] - game.x, e.p[3] - game.z);
          b.lastChild.textContent +=
            ', ' +
            (d < 950 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km');
        }
        found.append(b);
      }
      none.hidden = hits.length > 0;
    }
    field.oninput = show;
    field.onfocus = fetchPlaces;
    // Tippen steuert nicht die Spielfigur; Enter springt zum ersten Treffer
    for (let t of ['keydown', 'keyup'])
      field.addEventListener(t, (e) => {
        e.stopPropagation();
        if (t == 'keydown' && e.key == 'Enter') found.querySelector('button')?.click();
      });
    archive.addEventListener('close', () => {
      field.value = '';
      field.blur();
      show();
    });
    game.guideOpened = () => {
      fetchPlaces();
      if (!document.documentElement.classList.contains('touch')) field.focus();
    };
  }
}
