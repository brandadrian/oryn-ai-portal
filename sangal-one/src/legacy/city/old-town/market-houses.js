// SANGAL ONE · Häuser am Marktplatz und Bohl: Angaben für den Baukasten (face: Lage der Hauptseite), HAND: Häuser mit eigener Fassade aus market.js
import { HOUSES } from './houses.js';
import { formerOldTownHouses } from './houses-west.js';
import { content } from '../../core/loaded-data.js';
import { dice, placed, plasterTex, whiteWall } from '../facades.js';
import { grain, mat, roof, tex } from '../../core/renderer.js';

export let rubble, slateRoof, sandstone, schiefer, HAND, backstein, dunkleZiegel;
export function setup() {
  Object.assign(HOUSES, formerOldTownHouses(content.marketSquare));
  rubble = placed(
    tex(512, 512, (g, f) => {
      let r = dice(4711);
      f(0, 0, 512, 512, '#6f6a60');
      for (let y = 0; y < 512;) {
        let h = 13 + r() * 21;
        for (let x = -r() * 40; x < 512;) {
          let w = 18 + r() * 52,
            l = 92 + r() * 74,
            k = r(),
            d = h * (r() * 0.3);
          g.fillStyle = `rgb(${(l * (k < 0.25 ? 1.14 : 1)) | 0},${(l * (k < 0.25 ? 1 : 0.98)) | 0},${(l * (k < 0.25 ? 0.78 : 0.9)) | 0})`;
          for (let X of [x, x - 512]) {
            g.beginPath();
            g.moveTo(X + 2, y + 2 + d * 0.4);
            g.lineTo(X + w * 0.5, y + 1);
            g.lineTo(X + w - 2, y + 3);
            g.lineTo(X + w - 1, y + h - 3 - d * 0.5);
            g.lineTo(X + w * 0.45, y + h - 1);
            g.lineTo(X + 1, y + h - 2);
            g.fill();
          }
          f(x + 4, y + 3, w - 9, 2, '#ffffff18');
          x += w;
        }
        y += h;
      }
      grain(g, 26);
    }),
    0xf0e6d2,
  );
  slateRoof = mat(roof.map, 0x6a6360);
  sandstone = placed(plasterTex(22, true), 0xdcc69b);
  slateRoof.userData.placed = true;
  schiefer = placed(plasterTex(30), 0x686b6d);
  HAND = {
    33118382: { wall: placed(plasterTex(12), 0xf1eadb), roof: slateRoof, own: true },
    99877754: { wall: whiteWall, own: true },
    '131608031:147': { wall: rubble, roof: slateRoof, own: true },
    131608031: { roof: slateRoof },
    131608045: { roof: slateRoof },
    131608040: { roof: slateRoof },
    314260160: { wall: sandstone, own: true },
    309961305: { wall: placed(plasterTex(14), 0xf1ebdc), own: true },
    // Häuser am Platz nach den Fassadenfotos (platz: übrige Wände aus dem Baukasten)
    ...Object.fromEntries(
      [
        '311107335',
        '309961308',
        '309961306',
        '311104310',
        '311104322',
        '311104323',
        '311104318',
        '311073801',
        '311073803',
        '311073818',
        '310025500',
        '310025494',
        '310025498',
        '314260161',
        '404572017',
        '431464607',
        '1066',
        '1285',
      ].map((k) => [k, { own: true, platz: true }]),
    ),
    '311104323:-132': { wall: placed(plasterTex(16), 0xf1e3b3), own: true, platz: true },
    '311073801:-149': { wall: placed(plasterTex(16), 0xb3b4a7), own: true, platz: true },
    310560133: { own: true },
    '310025494:-40': { wall: placed(plasterTex(16), 0xe3e6e5), own: true, platz: true },
    // Aus oldtown-details.js: UBS-Palast, Geschäftshaus am Broderbrunnen, Textilmuseum; St. Mangen mit grüngrauem Helm
    290512542: { wall: placed(plasterTex(20, true), 0xb9b1a1), roof: schiefer, own: true },
    295062461: { wall: placed(null, 0xd9dcdc), own: true },
    295062463: { wall: placed(plasterTex(16), 0xbd7c5e), roof: schiefer, own: true },
    109648925: { wall: placed(plasterTex(14), 0xf1eee6), helm: placed(plasterTex(18), 0x5c7268) },
    // Roter Platz und Umgebung
    145470796: { wall: placed(plasterTex(16), 0xb9b4ac), own: true },
    1527: { wall: placed(plasterTex(12), 0xd3d4d5), own: true },
  };
  // Blumenbergplatz, Unterer Graben and start of Rosenbergstrasse: content/2027/market-square.json
  backstein = placed(
    tex(256, 256, (g, f) => {
      let r = dice(611);
      f(0, 0, 256, 256, '#b9ad94');
      for (let y = 0; y < 32; y++)
        for (let x = -1; x < 11; x++) {
          let l = r(),
            s = 0.84 + r() * 0.26;
          f(
            x * 25.6 + (y % 2) * 12.8 + 1,
            y * 8 + 1,
            23.6,
            6.4,
            l < 0.12
              ? `rgb(${(190 * s) | 0},${(112 * s) | 0},${(66 * s) | 0})`
              : `rgb(${(214 * s) | 0},${(168 * s) | 0},${(104 * s) | 0})`,
          );
        }
      grain(g, 16);
    }),
    0xf4ead8,
  );
  for (let id of ['396544239', '396544235'])
    Object.defineProperty(HOUSES[id], 'wall', { get: () => backstein, set() {}, enumerable: true });
  dunkleZiegel = mat(roof.map, 0x9a7566);
  dunkleZiegel.userData.placed = true;
  Object.assign(HAND, {
    396544239: { wall: backstein, roof: slateRoof },
    396544235: { wall: backstein, roof: slateRoof },
    396544237: { roof: dunkleZiegel },
    311104321: { roof: dunkleZiegel },
    // Eigene Fassaden: Palace, Blumenbergplatz 5/7 und 9 in blumenbergplatz.js, Grabenhalle in grabenhalle.js
    424712634: { wall: placed(plasterTex(22, true), 0xc2beb2), roof: dunkleZiegel, own: true },
    308388005: { wall: placed(plasterTex(14), 0xf0e6cd), roof: dunkleZiegel, own: true },
    308388007: { wall: placed(plasterTex(12), 0xaab7c2), own: true },
    308388008: { wall: placed(plasterTex(20, true), 0xa39c90), roof: dunkleZiegel, own: true },
  });
}
