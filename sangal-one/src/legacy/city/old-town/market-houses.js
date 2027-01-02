// SANGAL ONE · Häuser am Marktplatz und Bohl: Angaben für den Baukasten (face: Lage der Hauptseite), HAND: Häuser mit eigener Fassade aus market.js
import { HOUSES } from './houses.js';
import { dice, placed, plasterTex, whiteWall } from '../facades.js';
import { grain, mat, roof, tex } from '../../core/renderer.js';

export let rubble, slateRoof, sandstone, schiefer, HAND, backstein, dunkleZiegel;
export function setup() {
  Object.assign(HOUSES, {
    // Nordseite Bohl
    729386769: {
      color: 0xc3d0b8,
      stone: 0xe9e5d6,
      axis: 2.1,
      shops: ['Falken Drogerie'],
      signColor: '#2f5f46',
      signText: '#f6ecd2',
      dormers: 1,
      face: [-73.6, -233.3],
    },
    311107335: {
      color: 0xeae8df,
      stone: 0xb5b3a8,
      shutter: 0x93a5a2,
      axis: 2.7,
      shops: ['Scala', 'Hecht'],
      signColor: '#54595c',
      face: [-51.6, -225.3],
    }, // Hecht
    309961308: {
      color: 0xefeee9,
      stone: 0xa9a7a1,
      axis: 3.9,
      group: 3,
      shops: ['Markt am Bohl'],
      signColor: '#2a2c2a',
      face: [-5, -225.7],
    },
    309961306: {
      color: 0xf1f0ea,
      stone: 0xb9b7b0,
      axis: 2.5,
      shops: ['Holy Cow!'],
      signColor: '#3b3f42',
      face: [29, -225],
    },
    // Nordseite Marktplatz
    311104310: {
      color: 0xcdc9b9,
      stone: 0xbfb6a3,
      axis: 2.15,
      shops: ['House of Jeans'],
      signColor: '#33363a',
      face: [-94, -214],
    },
    311104322: {
      color: 0xbdd2bf,
      stone: 0xa9afa6,
      shutter: 0x5a6b66,
      axis: 2.4,
      shops: [''],
      signColor: '#3f4a46',
      face: [-115.7, -201],
    },
    311104323: {
      color: 0xf1f2ef,
      stone: 0xb9b4a6,
      shutter: 0x6f7f7a,
      axis: 2.6,
      dormers: 2,
      shops: ['Kiosk-shop'],
      awning: 0xd8d2c4,
      face: [-125.7, -193.8],
    },
    311104318: {
      color: 0xefd5c6,
      stone: 0xe2ddcd,
      axis: 2.3,
      dormers: 1,
      shops: ['Löwen Apotheke'],
      signColor: '#2f6a4a',
      face: [-132, -189],
    },
    311073801: {
      color: 0xe9eae4,
      stone: 0xbab19c,
      axis: 2.5,
      hood: true,
      dormers: 3,
      shops: ['Frischknecht'],
      signColor: '#2f3f46',
      face: [-147.5, -179.6],
    },
    311073803: { color: 0xefe8d3, stone: 0xb5b6ae, axis: 2.6, w: 1.5, shop: false, face: [-168, -175] },
    311073818: { color: 0xefede4, stone: 0xbdb39c, axis: 2.8, w: 1.5, shop: false, face: [-177, -174] },
    1066: {
      color: 0xdedacd,
      stone: 0xcfcbbf,
      axis: 2.2,
      w: 1.5,
      h: 1.9,
      floors: 2,
      shop: false,
      face: [-178, -156],
    },
    1285: { color: 0xdfddd3, stone: 0xcbc8bd, axis: 2.1, w: 1.55, h: 1.8, shop: false, face: [-171, -122] },
    // Neugasse und Spitalgasse: Ecke zum Marktplatz
    404569214: {
      color: 0xc4b48d,
      stone: 0xa89a78,
      axis: 1.3,
      w: 1,
      h: 1.5,
      shops: [''],
      signColor: '#3a352c',
      face: [-128, -131],
    },
    404569209: {
      color: 0xd9d3c0,
      stone: 0x8b8577,
      axis: 1.9,
      w: 1.2,
      shops: ['Regioherz'],
      signColor: '#3c4a38',
      face: [-134, -134],
    },
    404569211: {
      color: 0xc9c5b8,
      stone: 0x8f8c82,
      axis: 2.6,
      group: 2,
      shops: ['Shems', 'Così Pizza', 'Zur Werkstatt'],
      signColor: '#24272a',
      face: [-152, -118],
    },
    310025495: {
      color: 0xf1f0ec,
      stone: 0x8d8c86,
      axis: 2.4,
      dormers: 2,
      shops: ['Goldschmied Gut'],
      signColor: '#33363a',
      signText: '#e7cf9a',
      face: [-47, -144],
    },
    310025496: {
      color: 0xedebe5,
      stone: 0xb9b6ac,
      axis: 2.5,
      dormers: 3,
      shops: ['Papeterie zum Schiff', 'schiffchuchi'],
      signColor: '#dcdad2',
      signText: '#d2372c',
    },
    310025492: {
      color: 0xecc4b8,
      stone: 0xb9b3a0,
      axis: 2.3,
      dormers: 2,
      shops: ['WMF'],
      signColor: '#3b3f42',
      face: [-46, -137],
      oriel: {
        at: 0.02,
        W: 2.1,
        floors: 1,
        wins: 2,
        body: 0xcdbf9f,
        trim: 0xd8cba8,
        panel: ['feld', '#cdbf9f', '#b3a481'],
        roof: 'walm',
        roofColor: 0x5a4538,
      },
    },
    // Ecke Metzgergasse und Goliathgasse
    404572017: {
      color: 0xf1f0ec,
      stone: 0xa9aaa8,
      shutter: 0xa4a6a8,
      axis: 2.9,
      shop: false,
      face: [44, -232],
    },
    431464607: { color: 0xf3f3f0, stone: 0xa9a79f, axis: 2.6, shop: false, face: [-78, -227] },
    // Südseite Bohl
    310025500: {
      color: 0xc9c8c1,
      stone: 0x8e9092,
      axis: 3.4,
      group: 3,
      shops: ['Coop City'],
      signColor: '#2b2d30',
      signText: '#f0562a',
      awning: 0x3c4043,
      face: [-14, -192],
    },
    310025494: {
      color: 0xebe8df,
      stone: 0xcfc5b0,
      axis: 2.2,
      shops: ['US-MEX'],
      signColor: '#3a3532',
      signText: '#e2553a',
      face: [-33, -190.5],
    },
    310025499: {
      color: 0xdfe3e2,
      stone: 0x6c7377,
      axis: 3.6,
      group: 3,
      shops: ['Läderach'],
      signColor: '#3b2417',
      signText: '#ecd9b0',
      face: [-53.5, -177],
    },
    314260161: {
      color: 0xecebe5,
      stone: 0xc4b088,
      axis: 2.4,
      shops: [''],
      signColor: '#4a463c',
      face: [-117, -138.5],
    },
    // Beim Karlstor: helle Bauten mit Schieferdach
    131608045: { color: 0xf1efe8, stone: 0xb7b4a6, axis: 3, shop: false, face: [146, 67] },
    131608040: { color: 0xefede6, stone: 0xb7b4a6, axis: 3.2, shop: false, face: [136, 107] },
    131608047: { color: 0xefece2, stone: 0xb7b4a6, axis: 2.6, shop: false, face: [145, 135] },
    131608033: { color: 0xf1efe8, stone: 0xb7b4a6, axis: 3, shop: false },
    131608031: { color: 0xf1efe8, stone: 0xb7b4a6, axis: 3, shop: false, face: [145, 91] },
    // Roter Platz: Restaurant mit blauen Läden, Eckhaus Schreinerstrasse, Warenhaus
    145470773: {
      color: 0xe8d5a6,
      stone: 0xa39b90,
      shutter: 0x8399c2,
      axis: 2.6,
      shops: ['Rubens'],
      signColor: '#a8242a',
      awning: 0xe9e6de,
      face: [-292.4, 256.5],
    },
    145470794: { color: 0xe3d6cd, stone: 0xcfc0b5, axis: 2.5, hood: true, shop: false, face: [-307, 230] },
    145470814: {
      color: 0xe3d6cd,
      stone: 0xcfc0b5,
      axis: 2.5,
      hood: true,
      shops: ['Cler Bank'],
      signColor: '#2b2d30',
      face: [-328, 200],
    },
    145470783: {
      color: 0xcbc2b6,
      stone: 0xb7ada0,
      axis: 3,
      hood: true,
      shops: ['Globus'],
      signColor: '#3d4042',
      face: [-310.5, 197.7],
    },
    // Kantonsschule am Burggraben, Altbau
    33121719: {
      color: 0xe9e4d6,
      stone: 0xbab4a4,
      axis: 3.1,
      w: 1.25,
      h: 2.1,
      hood: true,
      kind: 'city',
      shop: false,
      floors: 3,
    },
  });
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
  // Blumenbergplatz, Unterer Graben und Anfang der Rosenbergstrasse
  Object.assign(HOUSES, {
    396544239: {
      color: 0xc99d63,
      stone: 0xaeaca2,
      axis: 3.05,
      group: 2,
      w: 1.2,
      h: 2.05,
      hood: true,
      floors: 4,
      shops: ['Escape Bar', 'mit & ohne'],
      signColor: '#2b2d2f',
      signText: '#f1ead8',
      baseColor: 0x8f8f89,
      face: [-217.7, -194],
    }, // Unterer Graben 1, gelber Backstein
    396544235: {
      color: 0xc99d63,
      stone: 0xaeaca2,
      axis: 3.05,
      group: 2,
      w: 1.2,
      h: 2.05,
      hood: true,
      floors: 4,
      shops: ['Escape Company', 'mit & ohne'],
      signColor: '#2b2d2f',
      signText: '#f1ead8',
      baseColor: 0x8f8f89,
      face: [-220.7, -214],
    },
    396544237: {
      color: 0xefd9b4,
      stone: 0x9c9d98,
      axis: 2.3,
      w: 1,
      h: 1.65,
      floors: 3,
      shops: ['Marija Coiffeur', 'Hair Lounge'],
      signColor: '#efe9dc',
      signText: '#5a4a44',
      face: [-242.1, -227],
    }, // Blumenbergplatz 2 und 4
    396544240: {
      color: 0xe9dcc4,
      stone: 0x9fa09a,
      shutter: 0x6d7671,
      axis: 2.2,
      floors: 2,
      shops: ['Paparazzo Bar'],
      signColor: '#26282b',
      signText: '#e9c15a',
      face: [-242.9, -239.2],
    }, // 6
    311073800: {
      color: 0xe6ddc9,
      stone: 0xb3ac9b,
      shutter: 0x6c7a72,
      axis: 2.5,
      floors: 3,
      shops: ['Star Worldwide', 'Little'],
      signColor: '#3a3f44',
      awning: 0x6a7ba3,
      face: [-224.6, -244.5],
    }, // Unterer Graben 13
    311073795: {
      color: 0xd9d2c2,
      stone: 0xa8a294,
      axis: 2.4,
      shops: ['Barber Swiss'],
      signColor: '#20262c',
      signText: '#ffffff',
      face: [-223.5, -236],
    }, // 11
    396544238: {
      color: 0xe3e1da,
      stone: 0xb5b4ae,
      axis: 2.7,
      group: 2,
      shops: [''],
      signColor: '#4c5154',
      face: [-222.3, -226.6],
    }, // 9
    311104321: {
      color: 0xc25a3d,
      stone: 0xe9e0cb,
      sash: 0xf3ecda,
      shutter: 0xa9ada6,
      axis: 2.25,
      w: 0.95,
      h: 1.5,
      hood: true,
      floors: 2,
      shop: false,
      face: [-205, -279.5],
    }, // Augustinergasse 23, Alt St. Gallen
    311073794: {
      color: 0xd9c7a6,
      stone: 0xa59b87,
      axis: 2.2,
      floors: 1,
      shops: ['Maverick’s'],
      signColor: '#33241b',
      signText: '#e6b65a',
      face: [-209, -265.5],
    },
    424712635: {
      color: 0xefe6cf,
      stone: 0xb9b09c,
      shutter: 0x9c3a30,
      axis: 2.1,
      w: 0.9,
      h: 1.45,
      floors: 2,
      shop: false,
      face: [-296, -213.4],
    }, // Rosenbergstrasse 2
    308735868: {
      color: 0xe6dfd0,
      stone: 0xb9b6ac,
      axis: 2.9,
      group: 2,
      w: 1.1,
      h: 1.9,
      hood: true,
      band: true,
      floors: 4,
      shops: [''],
      signColor: '#8f8f8a',
      baseColor: 0x94958f,
      face: [-307, -200],
    }, // 4 bis 12
    117856200: {
      color: 0xd9dad6,
      stone: 0x8d9294,
      axis: 2.6,
      group: 2,
      w: 1.3,
      h: 1.6,
      floors: 5,
      shops: ['Golfyr', 'Goldhaus'],
      signColor: '#3c4642',
      baseColor: 0x8d9a90,
      face: [-250.4, -188.7],
    }, // Blumenbergplatz 1
    117856196: {
      color: 0xc3ccd3,
      stone: 0x6f7c87,
      sash: 0x59646d,
      axis: 3.8,
      group: 3,
      w: 1.25,
      h: 1.75,
      floors: 6,
      shops: ['Reisebüro Agustoni', 'Kulturbüro'],
      signColor: '#2d4a66',
      signText: '#ffffff',
      face: [-262.6, -200],
    }, // 3
    117856182: {
      color: 0xefefec,
      stone: 0xc3c6c6,
      sash: 0x6c7378,
      axis: 3,
      group: 2,
      w: 1.2,
      h: 1.45,
      floors: 7,
      shop: false,
    }, // Rosenbergstrasse 3
    117856160: {
      color: 0xdedbd1,
      stone: 0xa7a59d,
      axis: 2.8,
      group: 2,
      w: 1.2,
      h: 1.6,
      floors: 5,
      shops: ['Migros Bank'],
      signColor: '#1f6b46',
      signText: '#ffffff',
      face: [-264, -159.5],
    },
    629798002: {
      color: 0xf1f1ee,
      stone: 0xd3d5d4,
      sash: 0x4c5459,
      axis: 3.6,
      group: 3,
      w: 1.3,
      h: 1.75,
      shop: false,
    }, // Zwinglistrasse 2
  });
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
