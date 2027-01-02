// SANGAL ONE · Hausangaben für die östlichen Gassen: Marktgasse, Kugelgasse, Turmgasse, Zeughausgasse, Goliathgasse, Metzgergasse, Engelgasse
// face: Punkt vor der Hauptseite. Nummern mit angehängter Ziffer sind Teile eines Gebäudes, unten mit teile() abgetrennt
import * as T from 'three';
import { COPPER, HOUSES, SLATE } from './houses.js';
import { measured } from '../../core/loaded-data.js';
import { PI, atan2, cos, hypot, mat, mesh, quad, roof, sin, tex, tri } from '../../core/renderer.js';
import { KIT, flatColor, motif, placed, plasterTex, put } from '../facades.js';
import { leafGeo } from '../../core/parts.js';

export function setup() {
  Object.assign(HOUSES, {
    // Marktgasse Ostseite
    310025498: { color: 0xeeebe4, stone: 0xb2aca0, axis: 2.4, shops: ['Rietmann'], signColor: '#3a3f4a' }, // 3
    310025496: {
      color: 0xe4dcd2,
      stone: 0xb5ada0,
      axis: 2.1,
      hood: true,
      dormers: 4,
      shops: ['Papeterie zum Schiff', 'schiffchuchi'],
      signColor: '#b3262b',
    }, // 5
    310025495: {
      color: 0xe3b09a,
      stone: 0xb9ad97,
      axis: 2.3,
      shops: ['Goldschmied Gut'],
      signColor: '#3b352c',
      signText: '#e7cf9a', // 7
      oriel: {
        at: -0.05,
        W: 2.3,
        floors: 1,
        wins: 2,
        body: 0xcdbf9f,
        trim: 0xd8cba8,
        panel: ['feld', '#cdbf9f', '#b3a481'],
        roof: 'walm',
        roofColor: 0x5a4538,
      },
    },
    311107310: {
      color: 0xeceae4,
      stone: 0xa8a397,
      axis: 2.3,
      hood: true,
      dormers: 3,
      shops: ['Starbucks'],
      signColor: '#0f4a38',
      signText: '#ffffff',
    }, // 9
    311107332: {
      color: 0xf0ede2,
      stone: 0xa59d8c,
      axis: 2.6,
      hood: true,
      band: true,
      dormers: 5,
      shops: ['Valiant'],
      signColor: '#4b3f74',
      face: [-41, -102],
    }, // 11
    311107308: {
      color: 0xdfe3cc,
      stone: 0xd3d5c6,
      axis: 2.3,
      hood: true,
      dormers: 3,
      shops: ['Vero Moda'],
      signColor: '#eceae4',
      signText: '#3c3c3a',
      awning: 0xe9e7e0,
      face: [-38, -91],
    }, // 13
    311107333: {
      color: 0xe6e4df,
      stone: 0x85857d,
      axis: 3.1,
      w: 1.5,
      h: 2.2,
      dormers: 3,
      shops: ['H&M'],
      signColor: '#a9aaa4',
      signText: '#b3202c',
      face: [-38, -83],
    },
    3111073331: {
      color: 0xf0e3b4,
      stone: 0x90918a,
      axis: 4,
      group: 3,
      w: 0.95,
      dormers: 1,
      dormerColor: 0x6a2f2a,
      shops: ['Zum Granatapfel'],
      signColor: '#85867f', // 15
      oriel: {
        at: -0.02,
        W: 2.5,
        floors: 1,
        wins: 2,
        body: 0x8f2a27,
        trim: 0xa23831,
        accent: 0xc79a62,
        panel: ['frucht', '#2f5668', '#d9962e'],
        roof: 'walm',
        roofColor: SLATE,
        console: 0x2f6a50,
      },
    },
    3111073332: {
      color: 0xe6c9bd,
      stone: 0x999b98,
      axis: 3,
      group: 2,
      dormers: 3,
      dormerColor: 0x6a2f2a,
      shops: [''],
      signColor: '#85867f', // 17
      oriel: {
        at: 0.01,
        W: 2.5,
        floors: 1,
        wins: 2,
        body: 0x9a2c28,
        trim: 0xab3a33,
        accent: 0x3f7a6a,
        panel: ['frucht', '#2f6a72', '#cf9a3a'],
        roof: 'walm',
        roofColor: SLATE,
        console: 0xa23a30,
      },
    },
    311107327: {
      color: 0xc9e0d8,
      stone: 0xe3e6e1,
      shutter: 0x1f5a3c,
      axis: 3.1,
      group: 2,
      w: 1.05,
      dormers: 3,
      shops: ['Blue Tomato'],
      signColor: '#2a2c2c',
      signText: '#58b6e8', // 19
      oriel: {
        at: 0.02,
        W: 3.5,
        floors: 1,
        wins: 3,
        body: 0x6d5650,
        trim: 0x8d675c,
        accent: 0x3f7f5c,
        panel: ['laub', '#4a3532', '#3f8a5a'],
        roof: 'walm',
        roofColor: COPPER,
        sash: 0x2f4a42,
        console: 0x77828a,
      },
    },
    396666859: {
      color: 0xe0b3a6,
      stone: 0x8a8d92,
      axis: 2.2,
      hood: true,
      shops: ['SOMA'],
      signColor: '#26282a', // 23
      oriel: {
        at: 0.02,
        W: 2.3,
        floors: 1,
        wins: 2,
        body: 0x8f949a,
        trim: 0x9da2a7,
        panel: ['feld', '#8f949a', '#7c8288'],
        roof: 'flach',
      },
    },
    // Marktgasse Westseite
    311107305: {
      color: 0xc3c9cb,
      stone: 0x7f888c,
      axis: 2.1,
      w: 1.5,
      h: 2.1,
      shops: ['Interdiscount'],
      signColor: '#c8102e',
      signText: '#ffffff',
    }, // 12
    311107312: {
      color: 0xeceae3,
      stone: 0x5e6263,
      axis: 3.9,
      group: 3,
      w: 1.25,
      shops: ['DQ Solutions'],
      signColor: '#2b2d2f',
      face: [-54, -88],
    }, // 14
    311107304: {
      color: 0xe3d3a0,
      stone: 0xa39d8e,
      shutter: 0x5f7a6c,
      kind: 'city',
      axis: 2.5,
      shops: ['Studer & Hänni'],
      signColor: '#d8d3c4',
      signText: '#3a3833',
    }, // 16
    311107311: {
      color: 0xdcd7c9,
      stone: 0xb0a999,
      kind: 'city',
      hood: true,
      axis: 2.6,
      shops: ['Marionnaud'],
      signColor: '#4a2a68',
      signText: '#ffffff',
      plate: 'Kleine Engelburg',
      face: [-48, -76],
    }, // 18 zur kleinen Engelburg
    404569232: {
      color: 0xe3dac4,
      stone: 0xa39c8c,
      axis: 2.4,
      shops: [''],
      signColor: '#22272b',
      face: [-27, -10], // 24
      oriel: {
        at: 0,
        W: 2.6,
        floors: 3,
        wins: 2,
        body: 0x4f1c20,
        trim: 0x642529,
        panel: ['feld', '#4f1c20', '#6d3034'],
        roof: 'flach',
        sash: 0x3a1518,
      },
    },
    396666853: {
      color: 0xc59a34,
      stone: 0x5d656b,
      axis: 2.1,
      shops: ['Antiquitäten'],
      signColor: '#b38a2a',
      signText: '#fff3d2',
      lamp: -0.45,
    }, // 26
    396666851: {
      color: 0xdfa090,
      stone: 0x59625f,
      baseColor: 0x75675f,
      sash: 0x8a4a38,
      axis: 2.3,
      dormers: 2,
      shops: ['Confiserie Scherrer'],
      signColor: '#3b3538',
      signText: '#e7cf9a', // 28
      oriel: {
        at: 0.03,
        W: 3.3,
        floors: 1,
        wins: 2,
        body: 0x7a4032,
        trim: 0x93503d,
        accent: 0xc79a3a,
        panel: ['rosette', '#d9b98a', '#3f7a4a'],
        roof: 'walm',
        roofColor: 0x3d3530,
        sash: 0x2f5a45,
      },
    },
    860694644: {
      color: 0xf1efe8,
      stone: 0xaba391,
      axis: 2.15,
      dormers: 7,
      dormerColor: 0x7a5242,
      shop: false,
      face: [-5, 59],
    }, // 30
    // Turmgasse
    396666857: {
      color: 0xf1f0ec,
      stone: 0x96988e,
      axis: 3.1,
      group: 2,
      shops: ['Einstoffen'],
      signColor: '#4b4f4c',
      lamp: -0.42,
      face: [-15, -6], // 1
      oriel: {
        at: 0.27,
        W: 2.3,
        floors: 1,
        wins: 2,
        body: 0xa3a596,
        trim: 0xb0b2a3,
        accent: 0x8b8d80,
        panel: ['feld', '#a3a596', '#b9bbad'],
        roof: 'glocke',
        roofColor: 0x50565a,
        spire: true,
      },
    },
    3966668571: {
      color: 0xdedcd4,
      stone: 0x8b8d84,
      axis: 3.3,
      group: 2,
      kind: 'city',
      hood: true,
      shops: ['Einstoffen'],
      signColor: '#4b4f4c', // 1, Seite Marktgasse
      oriel: {
        at: 0.12,
        W: 2.5,
        floors: 3,
        wins: 2,
        body: 0x94968c,
        trim: 0xa4a69b,
        panel: ['feld', '#94968c', '#83857b'],
        roof: 'balkon',
      },
    },
    3966668572: { color: 0xf1f0ec, stone: 0x96988e, axis: 3, shop: false }, // 1, hinterer Teil mit Portal
    404547784: {
      color: 0xf2eee6,
      stone: 0xd9d2c4,
      kind: 'timber',
      beam: 0x7c2b2b,
      axis: 2.7,
      group: 2,
      shop: false,
      face: [32, -10],
    }, // 6
    // Kugelgasse
    404547814: {
      color: 0xddd6c4,
      stone: 0xa8a292,
      axis: 3.4,
      w: 1.3,
      band: true,
      shops: ['Eveline Frischknecht'],
      signColor: '#cfc8b6',
      signText: '#4a463c',
      face: [28, -130],
    }, // 2
    404547805: {
      color: 0xe9dfd2,
      stone: 0x9a9488,
      kind: 'timber',
      beam: 0x6e2a26,
      sash: 0xf3efe4,
      axis: 2.2,
      shops: ['Atelier Stella', 'House of the Nose'],
      signColor: '#5b534a',
      lamp: 0.3,
      face: [30, -116],
    }, // 4
    404547788: {
      color: 0xeadcd6,
      stone: 0xcfc2ba,
      kind: 'timber',
      beam: 0x85766c,
      axis: 2.5,
      shops: ['Agostino'],
      signColor: '#1f4034',
      signText: '#d9b45a',
      baseColor: 0x3a5a4c,
      face: [30, -104],
    }, // 6
    404547790: {
      color: 0xf0eeea,
      stone: 0x9a9fa4,
      axis: 3.2,
      group: 2,
      w: 1.1,
      dormers: 2,
      shops: ['Beryl'],
      signColor: '#dedbd2',
      signText: '#4a4a48',
      lamp: -0.47,
      face: [30, -83], // 8 zur Kugel
      oriel: {
        at: -0.1,
        W: 2.7,
        floors: 2,
        wins: 3,
        depth: 1.05,
        body: 0x75726a,
        trim: 0x837f76,
        accent: 0xb98a4a,
        panel: ['welt', '#6e5a4c', '#c9a95a'],
        roof: 'walm',
        roofColor: 0x4d5250,
        console: 0x7a4a30,
      },
    },
    404547810: {
      color: 0xf1f0ed,
      stone: 0x93989e,
      axis: 2.9,
      group: 2,
      w: 1.05,
      dormers: 2,
      dormerColor: 0xd8d4ca,
      shops: ['Kinderbuchladen'],
      signColor: '#dedbd2',
      signText: '#7a2f2a', // 10 zum Schwan
      oriel: {
        at: -0.08,
        W: 2.7,
        floors: 2,
        wins: 3,
        depth: 1.05,
        body: 0x6b6860,
        trim: 0x7b776d,
        accent: 0xa8854e,
        panel: ['putten', '#7a2f2c', '#e6d9bd'],
        roof: 'walm',
        roofColor: 0x4d5250,
        console: 0xa87858,
      },
    },
    404547789: {
      color: 0xe3dfd3,
      stone: 0xa9a496,
      shutter: 0x2f4f42,
      axis: 2.4,
      shops: ['Häberli'],
      signColor: '#3b403e',
      face: [22, -19],
    }, // 16
    404540517: {
      color: 0xdcdad3,
      stone: 0xa19f97,
      kind: 'city',
      hood: true,
      axis: 2.5,
      shops: ['Hans im Glück'],
      signColor: '#2f3a2c',
      face: [35, -129],
    }, // 3
    4045405171: { color: 0xdcae52, stone: 0x6f787c, axis: 1.2, shop: false }, // 3, schmaler gelber Teil
    404540467: {
      color: 0xb9563f,
      stone: 0x8d8a84,
      axis: 1.9,
      shops: ['Klang und Kleid'],
      signColor: '#59514d',
      face: [37, -115],
    }, // 5
    404540505: {
      color: 0xf0efec,
      stone: 0xc9cac6,
      axis: 2.6,
      w: 1.45,
      h: 2.2,
      band: true,
      shops: ['San Lorenzo'],
      signColor: '#eceae4',
      signText: '#2f4f8a',
      baseColor: 0xa5523a,
      face: [37, -81],
    }, // 7
    404547815: {
      color: 0xf1f0eb,
      stone: 0x8e8b80,
      kind: 'city',
      axis: 1.8,
      w: 0.95,
      h: 1.5,
      shop: false,
      dormers: 2,
      face: [41, 16],
    }, // 19
    4045478151: {
      color: 0xcfc8b6,
      stone: 0x9f998a,
      axis: 2.3,
      hood: true,
      shops: ['BIMA'],
      signColor: '#55524a',
    }, // 19, Seite Turmgasse
    // Zeughausgasse: Häuserzeile im Süden, Garagen und Werkstätten im Norden
    131608041: { color: 0xefebe0, stone: 0xa9a79f, axis: 2.3, shop: false },
    1316080411: {
      color: 0xf3f1ea,
      stone: 0xc9c4b6,
      shutter: 0xcbbf86,
      axis: 2.2,
      floors: 1,
      shop: false,
      lamp: 0.46,
    }, // Restaurant Zeughaus
    1316080412: {
      color: 0xeee6cb,
      stone: 0x8f949a,
      shutter: 0x868d93,
      sash: 0xb5443a,
      axis: 2.3,
      shop: false,
      lamp: 0.3,
    },
    1316080413: { color: 0xeeddaa, stone: 0xa4a6a4, shutter: 0x8a3434, axis: 1.8, shop: false },
    1316080414: { color: 0xdedcd6, stone: 0xa4a6a4, axis: 2.9, shop: false, lamp: -0.4 },
    1316080415: { color: 0xf0eee8, stone: 0x9da0a0, shutter: 0x2f4a44, axis: 2.2, shop: false },
    1316080416: { color: 0xe6e0d0, stone: 0x9da0a0, shutter: 0x5f6d63, axis: 2.2, shop: false },
    131608043: {
      color: 0xd6d0bb,
      stone: 0xa9a595,
      shutter: 0x3b4a48,
      axis: 2,
      shops: ['Trüffelschnüffler'],
      signColor: '#4a4a3c',
      signText: '#e6c95a',
      shop: false,
      plate: 'Trüffelschnüffler',
      face: [139, 38],
    }, // 14
    407508333: { color: 0xf0e9d4, stone: 0xc9c4b6, axis: 1.4, shop: false }, // 1
    407508332: { color: 0xf1efe8, stone: 0xc9c4b6, axis: 1.6, shop: false }, // 1a
    404547795: { color: 0xf3f1ec, stone: 0xc4c4bf, axis: 1.7, shop: false, plate: 'Saint City Tattoo' }, // 3
    404547803: { color: 0xf2f0ea, stone: 0xc4c4bf, axis: 2, shop: false, face: [87, 13] }, // 5
    404547792: { color: 0xf0eee8, stone: 0xbdbdb8, axis: 2.2, shop: false, face: [105, 19] }, // 7
    407508335: { color: 0xefe6cc, stone: 0xbdbdb8, axis: 2.2, shop: false }, // 11
    // Goliathgasse
    431464607: {
      color: 0xdcd3cf,
      stone: 0x6f7274,
      axis: 3.2,
      group: 3,
      w: 1.05,
      shops: ['Ryser'],
      signColor: '#3b4045',
      face: [-88, -230],
    }, // Metzgergasse 2
    729386769: {
      floors: 3,
      color: 0xe6e9da,
      stone: 0x9fa9ae,
      axis: 1.75,
      shops: ['Falken Drogerie'],
      signColor: '#cfdcc8',
      signText: '#23803c',
    }, // 1
    311107324: {
      floors: 3,
      color: 0xeeece6,
      stone: 0xc9c8c2,
      kind: 'timber',
      beam: 0x8d9290,
      axis: 1.6,
      shops: ['Unikat'],
      signColor: '#4a4038',
      face: [-69, -239],
    }, // 3
    311107320: {
      floors: 3,
      color: 0xecd592,
      stone: 0xb7a67c,
      shutter: 0x69432f,
      sash: 0x7a3c30,
      axis: 2.2,
      dormers: 0,
      shops: ['Schneider'],
      signColor: '#4b3a2b',
      awning: 0xe3ddd0,
      face: [-67, -250],
    }, // 5
    431464608: {
      floors: 3,
      color: 0xeadfc2,
      stone: 0xa99b80,
      sash: 0x7a2f28,
      axis: 2.3,
      shops: ['Gschwend'],
      signColor: '#4d2f26',
      signText: '#f1dfae',
      face: [-64, -258],
    }, // 7
    404572396: {
      color: 0xe9dfc2,
      stone: 0xc9bb98,
      kind: 'city',
      hood: true,
      axis: 2.3,
      shop: false,
      face: [-48, -287],
    }, // 12
    // Metzgergasse
    311104312: {
      color: 0xdfdfcc,
      stone: 0xb9b6a2,
      shutter: 0xd3c9b0,
      axis: 2.3,
      shops: ['Palma'],
      signColor: '#6b4630',
    }, // 3
    311104319: {
      floors: 3,
      color: 0xe0d4c6,
      stone: 0x59554e,
      sash: 0x772c32,
      hood: true,
      axis: 1.9,
      shop: false,
      plate: 'Goldenes Schäfli',
      lamp: 0.46,
      face: [-107, -239],
    }, // 5
    311104320: { color: 0xdfa047, stone: 0xe3ddcc, axis: 1.8, dormers: 3, shops: [''], signColor: '#54402f' },
    // Engelgasse
    311073782: {
      color: 0xa4583f,
      stone: 0xb0ab9d,
      axis: 2.3,
      group: 2,
      w: 1,
      shops: ['Claro', 'Teresa Coiffure'],
      signColor: '#8d8f92',
      signText: '#ffffff',
      face: [-179, -221],
    }, // 5
    311073772: {
      color: 0xeeeeea,
      stone: 0xb4b5b0,
      shutter: 0x2f5648,
      axis: 2,
      shops: ['Bagutta Bistro Bar'],
      signColor: '#7a2626',
      face: [-181, -233],
    },
    3110737721: { color: 0xe8d08a, stone: 0x7d8796, axis: 2.6, shop: false },
    311073789: {
      color: 0xdccba8,
      stone: 0x9d978a,
      kind: 'city',
      axis: 1.5,
      shops: ['Sauceria'],
      signColor: '#4a4f52',
      face: [-182, -241], // 13
      oriel: {
        at: 0,
        W: 2.3,
        floors: 3,
        wins: 2,
        body: 0xcdbb97,
        trim: 0xa9a294,
        panel: ['feld', '#cdbb97', '#a9a294'],
        roof: 'flach',
      },
    },
    311073791: { color: 0x8d4d3e, stone: 0x6b5a50, axis: 2.3, shop: false, face: [-170, -216] }, // 10
    311073769: {
      color: 0xbdb5a8,
      stone: 0x85827b,
      axis: 2.5,
      shops: ['La Vigna'],
      signColor: '#22262a',
      plate: 'La Vigna',
      face: [-173, -228], // 12
      oriel: {
        at: -0.05,
        W: 2.3,
        floors: 3,
        wins: 2,
        body: 0x80868c,
        trim: 0x92989d,
        panel: ['girlande', '#80868c', '#a9adb0'],
        roof: 'flach',
      },
    },
    311073816: {
      color: 0xe6c14c,
      stone: 0xefeade,
      axis: 2.1,
      dormers: 2,
      shops: ['samosa'],
      signColor: '#6b3d2a',
    }, // 20
  });
  {
    // Häuserzeilen, die in den Daten ein Gebäude sind, in ihre Teile trennen: Wand nächst X,Z, von links nach rechts [Nummer, Anteil]
    const wall = (id, X, Z) => {
      let best = null,
        near = 1e9;
      for (let h of measured.houses)
        for (let w of h[6])
          if ((w[10] || h[0]) == id && w[7]) {
            let d = hypot((w[0] + w[2]) / 2 - X, (w[1] + w[3]) / 2 - Z);
            if (d < near) ((near = d), (best = [w, h]));
          }
      return best;
    };
    function teile(id, X, Z, list, vor = 0.04) {
      let [w, h] = wall(id, X, Z),
        [x, z, u, v] = w,
        l = hypot(u - x, v - z),
        dx = ((z - v) / l) * vor,
        dz = ((u - x) / l) * vor,
        f = 0;
      h[6].splice(
        h[6].indexOf(w),
        1,
        ...list.map(([n, g]) => {
          let a = f,
            c = w.slice();
          f += g;
          c[0] = x + (u - x) * a + dx;
          c[1] = z + (v - z) * a + dz;
          c[2] = x + (u - x) * f + dx;
          c[3] = z + (v - z) * f + dz;
          c[9] = '';
          c[10] = n;
          return c;
        }),
      );
    }
    teile('311107333', -34, -70, [
      ['3111073331', 0.35],
      ['3111073332', 0.65],
    ]);
    teile('396666857', -21, -11, [['3966668571', 1]]);
    teile('396666857', -5, -10, [['3966668572', 1]]);
    teile('404540517', 36, -122.7, [['4045405171', 1]]);
    teile('404547815', 38, 7, [['4045478151', 1]]);
    teile('311073772', -180, -227, [['3110737721', 1]]);
    teile('311107320', -68.6, -244, [['311107320', 1]]);
    [
      [81, 22.5],
      [93.5, 26],
      [102, 28],
      [111, 30.5],
      [123, 34],
      [132, 36],
    ].forEach(([X, Z], i) => teile('131608041', X, Z, [['131608041' + (i + 1), 1]]));

    // Marktgasse 28: die vermessene Front ist uneben, darum davor eine gerade
    teile('396666851', -21, 28, [['396666851', 1]], 0.45);

    // Eigene Erkerfelder
    let felder = (name, bg, ink, n, draw) => {
      motif[name + bg + ink] = placed(
        tex(256, 96, (g, f) => {
          let w = 256 / n,
            disc = (X, Y, r, c) => {
              g.fillStyle = c;
              g.beginPath();
              g.arc(X, Y, r, 0, 7);
              g.fill();
            },
            leaf = (X, Y, a, c, s = 1) => {
              g.fillStyle = c;
              g.beginPath();
              g.ellipse(X, Y, 15 * s, 6 * s, a, 0, 7);
              g.fill();
            };
          f(0, 0, 256, 96, bg);
          for (let i = 0; i < n; i++) {
            g.save();
            g.beginPath();
            g.rect(i * w, 0, w, 96);
            g.clip();
            draw(g, f, i * w + w / 2, disc, leaf, i, w);
            g.restore();
          }
        }),
      );
    };
    let rahmen = (g, X, w, c) => {
      g.strokeStyle = c;
      g.lineWidth = 7;
      g.strokeRect(X - w / 2 + 4, 4, w - 8, 88);
    };
    // Granatäpfel und Trauben
    felder('frucht', '#2f5668', '#d9962e', 2, (g, f, X, d, l, i, w) => {
      frucht(g, X, d, l, '#d9962e');
      rahmen(g, X, w, '#a23831');
    });
    felder('frucht', '#2f6a72', '#cf9a3a', 2, (g, f, X, d, l, i, w) => {
      frucht(g, X, d, l, '#cf9a3a');
      rahmen(g, X, w, '#ab3a33');
    });
    function frucht(g, X, d, l, c) {
      for (let i = 0; i < 9; i++) {
        let a = i * 0.7 + 0.2;
        l(X + 40 * cos(a), 48 + 26 * sin(a), a, i % 2 ? '#3f7a4a' : '#2f6248', 1.15);
      }
      for (let [x, y, r] of [
        [0, 38, 15],
        [-20, 46, 11],
        [20, 46, 11],
        [-9, 62, 11],
        [10, 63, 11],
        [-30, 62, 7],
        [31, 61, 7],
        [0, 77, 8],
      ]) {
        d(X + x, y, r, c);
        d(X + x - r * 0.3, y - r * 0.3, r * 0.45, '#f0c05a');
      }
      for (let k = 0; k < 5; k++) d(X - 34 + k * 17, 28 - 4 * (k % 2), 5, '#c2453a');
    }
    // Ranken mit roten Früchten
    felder('laub', '#4a3532', '#3f8a5a', 3, (g, f, X, d, l, i, w) => {
      g.strokeStyle = '#3f8a5a';
      g.lineWidth = 8;
      g.beginPath();
      for (let k = 0; k < 22; k++) {
        let a = k * 0.33,
          r = 30 - k * 1.2;
        g.lineTo(X + r * cos(a), 48 + r * sin(a));
      }
      g.stroke();
      for (let k = 0; k < 7; k++)
        l(X + 30 * cos(k * 0.9), 48 + 28 * sin(k * 0.9), k * 0.9 + 0.6, k % 2 ? '#4f9a68' : '#2f6f4a');
      for (let k = 0; k < 5; k++) d(X + 22 * cos(k * 1.3), 48 + 20 * sin(k * 1.3), 6, '#cf6a55');
      d(X, 48, i == 1 ? 10 : 8, i ? '#d9785f' : '#4f7aa8');
      rahmen(g, X, w, '#a87868');
    });
    // Drei gemalte Rosetten
    felder('rosette', '#d9b98a', '#3f7a4a', 3, (g, f, X, d, l, i, w) => {
      for (let k = 0; k < 8; k++)
        l(
          X + 20 * cos((k * PI) / 4),
          48 + 20 * sin((k * PI) / 4),
          (k * PI) / 4,
          k % 2 ? '#3f7a4a' : '#b5382f',
          1.1,
        );
      d(X, 48, 10, '#e0b03a');
      rahmen(g, X, w, '#93503d');
    });
    // Meeresputten zum Schwan: helle Figuren auf rotem Grund
    felder('putten', '#7a2f2c', '#e6d9bd', 3, (g, f, X, d, l, i, w) => {
      l(X, 72, 0.1, '#5f7a80', 2.1);
      l(X - 16, 62, 0.9, '#a9b0a0', 1.3);
      d(X + 4, 50, 13, '#e6c9a8');
      d(X + 2 * (i - 1) * 4, 30, 9, '#ecd2b2');
      d(X + 2 * (i - 1) * 4, 24, 8, '#b58a4a');
      l(X + 20, 46, -0.6, '#e6c9a8', 1);
      l(X - 14, 46, 0.6, '#e6c9a8', 1);
      l(X + 20, 66, 0.4, '#e6c9a8', 1.1);
      rahmen(g, X, w, '#9a5148');
    });
    // Zur Kugel: zwei Krieger und in der Mitte die goldene Weltkugel
    felder('welt', '#6e5a4c', '#c9a95a', 3, (g, f, X, d, l, i, w) => {
      if (i == 1) {
        d(X, 48, 37, '#d9ae4a');
        for (let [x, y, a, s] of [
          [-10, 38, 0.3, 1.4],
          [14, 56, -0.5, 1.3],
          [-6, 66, 0.1, 1],
        ])
          l(X + x, y, a, '#4f7a9a', s);
        return;
      }
      f(X - 34, 12, 68, 72, '#8f937c');
      f(X + (i ? 8 : -26), 18, 20, 60, '#b9a88a');
      d(X, 28, 8, '#d9b48c');
      f(X - 8, 36, 16, 28, i ? '#a8583f' : '#5f7f8a');
      f(X - 7, 62, 6, 20, '#c9a95a');
      f(X + 2, 62, 6, 20, '#c9a95a');
      f(X + 13, 18, 3, 62, '#d9c9a0');
      rahmen(g, X, w, '#8a4a3c');
    });

    // Wand mit denselben Massen wie in facade(): m quer, y hoch, d vor der Wand
    function wand(id, X, Z) {
      let [w] = wall(id, X, Z),
        s = HOUSES[id] || {},
        [x, z, u, v, b, e] = w,
        l = hypot(u - x, v - z),
        rot = atan2(z - v, u - x),
        H = e - b,
        shop = s.shop !== false,
        gh = shop ? Math.min(4.3, H * 0.4) : Math.min(3.5, H * 0.36),
        n = s.floors || Math.max(1, Math.round((H - gh) / 3.15)),
        fh = (H - gh - 0.35) / n,
        lift = w[10] ? 0 : 0.04;
      let pt = (m, y, d = 0) => [
        (x + u) / 2 + m * cos(rot) + (d + lift) * sin(rot),
        b + y,
        (z + v) / 2 - m * sin(rot) + (d + lift) * cos(rot),
      ];
      return {
        l,
        H,
        gh,
        fh,
        n,
        rot,
        pt,
        add: (k, m, y, d, W, h, t, c, a) => put(k, ...pt(m, y, d), rot, W, h, t, c, a),
        pane: (m, t, W, b, h, d) =>
          quad(m, pt(W[0], b, d), pt(W[1], b, d), pt(W[1], b + h, d), pt(W[0], b + h, d), 1, 1),
      };
    }
    let ball = new T.SphereGeometry(0.5, 10, 7);
    KIT.kugel = [ball, flatColor];
    KIT.laub = [leafGeo, flatColor];
    // Gemauertes Erdgeschoss mit Rundbogen
    function bogen(q, n, c, w, ring = c) {
      let s = q.l / n;
      q.add('part', 0, q.gh / 2, 0.15, q.l, q.gh, 0.4, c);
      q.add('part', 0, q.gh + 0.02, 0.2, q.l + 0.06, 0.2, 0.5, ring);
      for (let i = 0; i < n; i++) {
        let m = (i + 0.5) * s - q.l / 2,
          W = Math.min(w, s * 0.74),
          h = Math.min(q.gh * 0.84, W * 1.75);
        q.add('arch', m, h / 2 + 0.1, 0.37, W, h / 1.9, 1, 0xd0d4d4);
        q.add('ring', m, h / 2 + 0.1, 0.33, W, h / 1.9, 0.8, ring);
        q.add('part', m, h * 0.55, 0.37, W, 0.07, 0.06, 0x4a4a46);
        q.add('part', m, h * 0.3, 0.37, 0.07, h * 0.55, 0.06, 0x4a4a46);
      }
    }
    function balkon(q, m, i, W, D, c) {
      let y = q.gh + 0.1 + q.fh * i;
      q.add('part', m, y, D / 2, W, 0.16, D, c);
      q.add('part', m, y + 1, D, W, 0.06, 0.06, 0x24262a);
      let n = Math.round(W / 0.17);
      for (let j = 0; j <= n; j++)
        q.add('trim', m + (j / n - 0.5) * (W - 0.04), y + 0.54, D, 0.03, 0.92, 0.03, 0x24262a);
      for (let s of [-1, 1]) {
        q.add('part', m + (s * W) / 2, y + 1, D / 2, 0.05, 0.06, D, 0x24262a);
        for (let j = 0; j < 4; j++)
          q.add('trim', m + (s * W) / 2, y + 0.54, (D * (j + 0.5)) / 4, 0.03, 0.92, 0.03, 0x24262a);
        q.add('part', m + s * W * 0.36, y - 0.26, D * 0.3, 0.2, 0.36, D * 0.6, c);
      }
    }
    // Giebelhaus auf dem Dach, mit Fachwerk bei beam
    const giebelZiegel = mat(roof.map, 0xb77c62);
    giebelZiegel.userData.placed = true;
    function giebel(q, m, W, h, c, beam, wins = 1) {
      let y = q.H - 0.1,
        k = W * 0.48,
        t = y + h,
        p = q.pt,
        o = 0.35,
        D = -3.4,
        F = 0.3;
      q.add('part', m, y + h / 2, (D + F) / 2, W, h, F - D, c);
      let g = (giebel[c] ||= placed(null, c));
      tri(g, p(m - W / 2, t, F), p(m + W / 2, t, F), p(m, t + k, F), [0, 0, 1, 0, 0.5, 1]);
      for (let s of [-1, 1]) {
        let a = p(m + s * (W / 2 + o), t - o * 0.96, F + o),
          b = p(m, t + k, F + o),
          e = p(m, t + k, D),
          f = p(m + s * (W / 2 + o), t - o * 0.96, D);
        for (let w of [
          [a, b, e, f],
          [a, f, e, b],
        ])
          quad(giebelZiegel, ...w, 2, 1.5);
        q.add(
          'part',
          m + s * (W / 4 + o / 2),
          t + k / 2 - o * 0.48 - 0.1,
          F + o + 0.02,
          hypot(W / 2 + o, k + o * 0.96),
          0.16,
          0.1,
          beam || 0x5a4c40,
          -s * atan2(k + o * 0.96, W / 2 + o),
        );
      }
      if (beam) {
        for (let i = 0; i <= 4; i++)
          q.add('part', m + (i / 4 - 0.5) * (W - 0.16), y + h / 2, F + 0.05, 0.14, h, 0.08, beam);
        for (let e of [0.05, h * 0.3, h - 0.05]) q.add('part', m, y + e, F + 0.06, W, 0.15, 0.09, beam);
        for (let s of [-1, 1])
          q.add('part', m + s * W * 0.3, y + h * 0.62, F + 0.05, 0.12, h * 0.66, 0.08, beam, s * 0.45);
        q.add('part', m, t + k * 0.35, F + 0.05, 0.13, k * 0.7, 0.08, beam);
      }
      for (let i = 0; i < wins; i++) {
        let X = m + (i - (wins - 1) / 2) * 1;
        q.add('curtain', X, y + h * 0.62, F + 0.09, 0.8, h * 0.52, 1);
        q.add('frame', X, y + h * 0.62, F + 0.06, 0.8, h * 0.52, 1, beam || 0xcfc8b8);
        q.add('sash', X, y + h * 0.62, F + 0.07, 0.8, h * 0.52, 1);
      }
    }

    {
      let q = wand('396666851', -21, 28);
      for (let s of [-1, 1]) q.add('part', s * (q.l / 2 - 0.02), q.H / 2, -0.24, 0.04, q.H, 0.48, 0xdfa090);
    }
    // Marktgasse: Bogen an 17 und 30, Balkone, Uhr an 23
    bogen(wand('3111073332', -32, -67), 4, 0xa9aaa5, 2);
    bogen(wand('860694644', -5, 59), 7, 0xb3a78d, 2.3, 0xc6bba2);
    {
      let q = wand('3111073331', -35.5, -75);
      for (let s of [-1, 1]) q.add('part', s * 1.7, q.gh / 2, 0.3, 0.55, q.gh, 0.5, 0x85867f);
    }
    balkon(wand('311107332', -41, -102), 1.3, 0, 2.8, 0.8, 0x8f8b80);
    balkon(wand('311107304', -51, -82), 0, 1, 2.9, 0.8, 0x9a9486);
    {
      let q = wand('311107311', -48.5, -76);
      bogen(q, 1, 0xa39d90, 3.6, 0xb8b2a4);
      balkon(q, 0, 0, q.l - 0.3, 0.95, 0x8f897c);
      q = wand('311107333', -38, -83);
      let n = Math.floor((q.l - 0.5) / 3.1);
      for (let i = 0; i < q.n; i++)
        for (let j = 0; j < n; j++) {
          let m = ((j + 0.5) * q.l) / n - q.l / 2,
            y = q.gh + 0.15 + q.fh * (i + 0.5) - 0.55;
          q.add('part', m, y + 0.3, 0.14, 1.5, 0.05, 0.05, 0x2c2e30);
          for (let k = 0; k < 9; k++)
            q.add('trim', m + (k / 8 - 0.5) * 1.46, y - 0.1, 0.14, 0.03, 0.8, 0.03, 0x2c2e30);
        }
      q = wand('396666859', -23, -20);
      let c = q.pt(-q.l / 2 + 0.5, q.gh + 1.9, 0.95),
        e = q.rot + PI / 2;
      q.add('part', -q.l / 2 + 0.5, q.gh + 2.55, 0.5, 0.07, 0.07, 1, 0x24262a);
      for (let s of [0, PI]) {
        let o = mesh(
          new T.CircleGeometry(0.62, 28),
          uhr(),
          c[0] + 0.1 * sin(e + s),
          c[1],
          c[2] + 0.1 * cos(e + s),
        );
        o.rotation.y = e + s;
      }
      put('part', c[0], c[1], c[2], e, 0.9, 0.9, 0.16, 0x22262a);
      put('part', c[0], c[1], c[2], e, 0.9, 0.9, 0.16, 0x22262a, PI / 4);
    }
    function uhr() {
      return placed(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#22262a');
          g.translate(64, 64);
          g.fillStyle = '#f1eee4';
          g.beginPath();
          g.arc(0, 0, 58, 0, 7);
          g.fill();
          for (let i = 0; i < 12; i++) {
            g.rotate(PI / 6);
            f(-2.5, -54, 5, 12, '#22262a');
          }
          g.rotate(3.6);
          f(-3.5, -32, 7, 40, '#22262a');
          g.rotate(1.9);
          f(-2.5, -46, 5, 54, '#22262a');
        }),
      );
    }
    // Turmgasse: Wappenrelief und Portal
    {
      let q = wand('3966668572', -5, -10),
        m = -q.l / 2 + 1.5;
      q.pane(
        placed(
          tex(192, 256, (g, f) => {
            f(0, 0, 192, 256, '#f1f0ec');
            let b = (x, y, r, s, c) => {
              g.fillStyle = c;
              g.beginPath();
              g.ellipse(x, y, r, s, 0, 0, 7);
              g.fill();
            };
            for (let i = 0; i < 22; i++) {
              let a = (i * PI) / 11;
              b(96 + 66 * cos(a), 134 + 92 * sin(a), 17, 14, i % 2 ? '#a9aba0' : '#8f9187');
            }
            b(96, 138, 48, 70, '#b9bbb0');
            b(96, 138, 38, 58, '#a3a599');
            f(74, 104, 12, 68, '#dcdcd2');
            b(100, 122, 20, 18, '#dcdcd2');
            b(100, 154, 22, 18, '#dcdcd2');
            b(100, 122, 10, 9, '#a3a599');
            b(100, 154, 12, 9, '#a3a599');
            b(96, 34, 26, 18, '#9a9c91');
            b(60, 22, 16, 9, '#a9aba0');
            b(132, 22, 16, 9, '#a9aba0');
          }),
          0xf1f0ec,
        ),
        0,
        [m - 1.1, m + 1.1],
        q.gh + q.fh * 1.75,
        2.9,
        0.05,
      );
      m = q.l * 0.12;
      q.add('ring', m, 1.5, 0.05, 1.9, 1.5, 1.4, 0xa3a596);
      q.add('part', m, 1.15, 0.1, 1.7, 2.3, 0.14, 0x6b4226);
      q.add('arch', m, 1.5, 0.18, 1.7, 1.45, 1, 0xa87850);
      q.add('kugel', m, 3.15, 0.2, 1.5, 0.8, 0.35, 0xa3a596);
    }
    // Kugelgasse: Trägerfiguren unter den Erkern, goldene Kugel, Schwan mit offenen Flügeln
    function figuren(id, X, Z, schwan) {
      let q = wand(id, X, Z),
        o = HOUSES[id].oriel,
        M = o.at * q.l,
        b = q.gh + 0.5,
        K = (...a) => q.add('kugel', ...a);
      for (let j of schwan ? [-1, 1] : [-1, 0, 1]) {
        let m = M + j * (o.W / 2 - 0.28),
          c = schwan || !j ? 0xb07a55 : 0x7d3d34;
        K(m, b - 0.14, 0.78, 0.26, 0.26, 0.26, schwan ? 0xc49070 : 0xc08a64);
        K(m, b - 0.03, 0.76, 0.3, 0.14, 0.3, schwan ? 0x3a2a20 : 0x5a3a24);
        K(m, b - 0.36, 0.62, 0.36, 0.36, 0.36, c);
        K(m, b - 0.56, 0.42, 0.34, 0.3, 0.4, schwan ? 0x3f5a54 : 0x8a5a34);
        for (let s of [-1, 1])
          q.add('part', m + s * 0.17, b - 0.16, 0.64, 0.09, 0.36, 0.1, schwan ? 0xb07a55 : 0xb5835e);
      }
      if (schwan) {
        K(M, b - 0.3, 0.66, 0.34, 0.46, 0.4, 0xe9e2cc);
        K(M, b - 0.08, 0.86, 0.14, 0.26, 0.16, 0xe9e2cc);
        for (let s of [-1, 1])
          for (let i = 0; i < 4; i++)
            q.add(
              'part',
              M + s * (0.28 + i * 0.14),
              b - 0.12 - i * 0.045,
              0.74,
              0.46 - i * 0.05,
              0.09,
              0.05,
              0xe3d9be,
              s * (0.16 + i * 0.05),
            );
      } else {
        let f = ((2 * q.fh - 0.6) / 2) * 0.34;
        K(M, b + f * 0.55, 1.12, 0.72, 0.72, 0.4, 0xd9ae4a);
        K(M - 0.1, b + f * 0.6, 1.25, 0.3, 0.24, 0.2, 0x4f7a9a);
        K(M + 0.15, b + f * 0.4, 1.25, 0.2, 0.16, 0.2, 0x4f7a9a);
      }
    }
    figuren('404547790', 30, -84);
    figuren('404547810', 29, -72, true);
    // San Lorenzo: Backsteinbogen, grünes Band, Bogenfenster mit Gittern
    for (let [X, Z] of [
      [38, -82],
      [45, -89],
    ]) {
      let q = wand('404540505', X, Z),
        n = Math.floor((q.l - 0.5) / 2.6),
        s = q.l / n;
      bogen(q, n, 0xa5523a, 1.9, 0xd6d5cf);
      q.add('part', 0, q.gh + 0.45, 0.06, q.l, 0.7, 0.14, 0x9db08f);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < q.n; i++) {
          let m = (j + 0.5) * s - q.l / 2,
            y = q.gh + 0.15 + q.fh * (i + 0.5);
          q.add('part', m, y - 0.45, 0.16, 1.5, 0.05, 0.05, 0x24282c);
          for (let k = 0; k < 8; k++)
            q.add('trim', m + (k / 7 - 0.5) * 1.44, y - 0.75, 0.16, 0.03, 0.6, 0.03, 0x24282c);
          if (i == q.n - 1) q.add('ring', m, y, 0.02, 1.55, 1.28, 1, 0xd6d5cf);
        }
    }
    bogen(wand('4045478151', 38, 7), 3, 0xa39d90, 1.8);
    bogen(wand('404547789', 12, -13), 7, 0xb5b0a3, 2.2);
    // Kugelgasse 19: Wappen, Bogentür, roter Giebel
    {
      let q = wand('404547815', 42, 17);
      q.pane(motif('wappen', '#3a3a38', '#d9a63a'), 0, [-0.5, 0.5], q.gh + 0.15, 1, 0.14);
      q.add('part', 0, q.gh + 0.65, 0.02, 1.25, 1.25, 0.1, 0x8e8b80);
      q.add('ring', 0, 1.45, 0.05, 1.5, 1.4, 1.6, 0x8e8b80);
      q.add('arch', 0, 1.45, 0.14, 1.46, 1.4, 1, 0xa0503f);
      giebel(q, 0, 2.8, 1.9, 0x7c2f2b, 0x6a2624, 2);
    }
    // Zeughausgasse: Tor, Garagen, Zwerchgiebel, Efeu, Wandbild am Restaurant
    {
      let q = wand('407508333', 70, 7),
        g = (q, m, w, h, c) => {
          q.add('part', m, h / 2, 0.06, w, h, 0.1, c);
          for (let i = 1; i < 4; i++) q.add('part', m, (h * i) / 4, 0.1, w, 0.04, 0.1, 0x3a4246);
        };
      q.add('ring', 0, 1.5, 0.05, 2.9, 1.55, 1, 0xc9c4b6);
      q.add('arch', 0, 1.5, 0.16, 2.8, 1.5, 1, 0x4f9a62);
      q.add('part', 0, 1.3, 0.14, 0.06, 2.6, 0.08, 0x1f4a30);
      q = wand('404547795', 79, 10);
      g(q, -1.7, 2.6, 2.3, 0x55606a);
      g(q, 1.7, 2.6, 2.3, 0x3f5f86);
      q = wand('404547803', 88, 14);
      g(q, -2, 2.8, 2.3, 0x8a9298);
      g(q, 1.6, 2.8, 2.3, 0x55606a);
      giebel(wand('1316080412', 93.5, 26), 3.2, 3, 1.1, 0xeee6cb);
      q = wand('1316080414', 111, 30.5);
      giebel(q, 2, 3.6, 1, 0xdedcd6);
      g(q, -3.4, 2.6, 2.3, 0x9fa5a8);
      for (let i = 0; i < 130; i++) {
        let u = ((i * 37) % 131) / 131,
          m = -0.6 + u * 6.2,
          y = q.H - 0.15 - (((i * 53) % 127) / 127) * (u < 0.3 ? 3.6 : u < 0.75 ? 1.4 : 2.4);
        q.add(
          'laub',
          m,
          y,
          0.08,
          0.5 + (i % 4) * 0.1,
          0.42,
          0.3,
          [0x3f5a2c, 0x4f6b33, 0x46622f, 0x5a7238][i % 4],
          i,
        );
      }
      q = wand('131608041', 75.3, 22.6);
      q.pane(
        placed(
          tex(256, 256, (g, f) => {
            f(0, 0, 256, 256, '#f3f1ea');
            g.fillStyle = '#e0913a';
            g.beginPath();
            g.moveTo(10, 200);
            g.bezierCurveTo(40, 60, 150, 10, 250, 20);
            g.lineTo(250, 120);
            g.bezierCurveTo(190, 110, 120, 170, 90, 236);
            g.fill();
            g.strokeStyle = '#f4d79a';
            g.lineWidth = 9;
            for (let i = 0; i < 5; i++) {
              g.beginPath();
              g.moveTo(40 + i * 26, 206 - i * 6);
              g.quadraticCurveTo(90 + i * 26, 90 - i * 10, 236, 46 + i * 15);
              g.stroke();
            }
            g.fillStyle = '#c9662a';
            g.beginPath();
            g.ellipse(150, 96, 15, 18, 0, 0, 7);
            g.fill();
            f(140, 112, 22, 66, '#d9b08a');
            g.lineWidth = 12;
            g.strokeStyle = '#d9b08a';
            g.beginPath();
            g.moveTo(96, 110);
            g.lineTo(150, 124);
            g.lineTo(214, 70);
            g.moveTo(146, 176);
            g.lineTo(126, 232);
            g.moveTo(156, 176);
            g.lineTo(188, 226);
            g.stroke();
          }),
          0xffffff,
        ),
        0,
        [-q.l / 2 + 0.2, q.l / 2 - 0.2],
        2.9,
        3.1,
        0.1,
      );
    }
    // Falken Drogerie: Wandmalerei, rote Fachwerkgiebel, Blumenband
    {
      let q = wand('729386769', -74, -233);
      q.pane(
        placed(
          tex(512, 800, (g, f) => {
            f(0, 0, 512, 800, '#eceee0');
            let e = (x, y, a, b, c, r = 0) => {
              g.fillStyle = c;
              g.beginPath();
              g.ellipse(x, y, a, b, r, 0, 7);
              g.fill();
            };
            for (let s of [0, 1]) {
              let X = s ? 480 : 32;
              g.strokeStyle = '#7fa37a';
              g.lineWidth = 4;
              g.beginPath();
              g.moveTo(X, 660);
              g.bezierCurveTo(X + 20, 500, X - 20, 300, X, 60);
              g.stroke();
              for (let i = 0; i < 26; i++)
                e(X + 15 * sin(i * 2.1), 80 + i * 17, 12, 7, i % 2 ? '#8fb487' : '#6f9c70', i);
            }
            e(256, 150, 74, 74, '#dfe4c6');
            f(150, 330, 212, 62, '#a9d0d4');
            for (let i = 0; i < 7; i++) e(165 + i * 30, 338, 18, 7, '#d6e9e6');
            g.fillStyle = '#c98f52';
            g.beginPath();
            g.moveTo(140, 270);
            g.lineTo(372, 270);
            g.lineTo(340, 334);
            g.lineTo(176, 334);
            g.fill();
            f(186, 236, 54, 36, '#b5713f');
            f(290, 240, 46, 32, '#c9a46a');
            g.fillStyle = '#efe4c4';
            g.beginPath();
            g.moveTo(330, 120);
            g.quadraticCurveTo(400, 190, 346, 262);
            g.lineTo(322, 262);
            g.fill();
            e(256, 108, 15, 18, '#c9895c');
            f(242, 124, 28, 60, '#d99e70');
            f(238, 178, 36, 40, '#d9b04a');
            g.strokeStyle = '#c9895c';
            g.lineWidth = 11;
            g.beginPath();
            g.moveTo(206, 160);
            g.lineTo(256, 136);
            g.lineTo(306, 112);
            g.moveTo(248, 214);
            g.lineTo(240, 262);
            g.moveTo(264, 214);
            g.lineTo(276, 262);
            g.stroke();
            f(110, 470, 292, 46, '#b5473a');
            g.fillStyle = '#f3e3b4';
            g.font = 'bold 34px Georgia';
            g.textAlign = 'center';
            g.fillText('Falken-Drogerie', 256, 505);
            for (let X of [176, 336]) {
              e(X, 590, 34, 64, '#cfe0c8');
              g.strokeStyle = '#86a980';
              g.lineWidth = 5;
              g.strokeRect(X - 4, 560, 8, 140);
            }
            e(44, 600, 18, 54, '#b5372f');
            e(44, 540, 11, 12, '#e6c4a0');
            f(0, 748, 512, 46, '#b5513f');
            for (let i = 0; i < 16; i++) e(18 + i * 32, 771, 7, 7, '#f3ead0');
          }),
          0xffffff,
        ),
        0,
        [-q.l / 2, q.l / 2],
        q.gh + 0.15,
        q.H - q.gh - 0.3,
        0.013,
      );
      giebel(q, 0.25, 2.3, 1.9, 0xf1ece0, 0x8c2228);
      for (let s of [-1, 1]) giebel(q, s * 2.25 + 0.15, 1, 0.8, 0x8c2228, 0x7a1d22);
      q = wand('311107324', -69.4, -239);
      balkonHolz(q);
      q = wand('311107320', -67, -250);
      giebel(q, -1, 2.4, 2.1, 0xecd592, null);
      q = wand('431464608', -64, -258);
      giebel(q, -1.6, 2.1, 1.7, 0xefe6d2, 0x7a2622);
      giebel(q, 2, 1.9, 1.5, 0xefe6d2, 0x7a2622);
    }
    function balkonHolz(q) {
      let y = q.gh + 0.2;
      q.add('part', 0, y, 0.5, q.l, 0.14, 1, 0x5c4230);
      q.add('part', 0, y + 0.95, 1, q.l, 0.1, 0.08, 0x5c4230);
      let n = Math.round(q.l / 0.16);
      for (let i = 0; i <= n; i++)
        q.add('trim', (i / n - 0.5) * (q.l - 0.1), y + 0.5, 1, 0.11, 0.86, 0.04, 0x6e5038);
    }
    // Goliathgasse 12: runder Eckturm mit Haube
    {
      let [w] = wall('404572396', -49, -287),
        [a, b] = w[1] > w[3] ? [w[0], w[1]] : [w[2], w[3]],
        t = w[5],
        y = w[4] + 3.4,
        m = placed(plasterTex(16), 0xe9dfc2);
      for (let [r, R, Y, h, c] of [
        [1.5, 1.5, (y + t) / 2, t - y, 0],
        [1.5, 0.5, y - 0.4, 0.8, 0xc9bb98],
        [1.7, 1.7, t, 0.3, 0xc9bb98],
        [1.05, 1.65, t + 0.7, 1.2, 0x55504c],
        [0.5, 1.05, t + 1.6, 0.6, 0x55504c],
        [0.03, 0.45, t + 3, 2.2, 0x55504c],
      ]) {
        mesh(new T.CylinderGeometry(r, R, h, 16), c ? placed(null, c) : m, a, Y, b);
      }
      let out = atan2(a - w[0] + a - w[2], b - w[1] + b - w[3]);
      for (let i = 0; i < 3; i++)
        for (let k = -2; k < 3; k++) {
          let e = atan2(-1, 0.25) + k * 0.55 + 0.75,
            Y = y + 1.7 + (i * (t - y - 0.6)) / 3;
          for (let p of ['pane', 'frame', 'sash'])
            put(
              p,
              a + 1.52 * sin(e),
              Y,
              b + 1.52 * cos(e),
              e,
              0.6,
              1.6,
              1,
              p == 'frame' ? 0xc9bb98 : 0xffffff,
            );
        }
    }
    // Metzgergasse 5: Fensterband und Aufzugsgiebel
    {
      let q = wand('311104319', -107, -239),
        y = q.gh + 0.15 + q.fh * 0.5;
      q.add('part', 0, y, 0.05, q.l - 0.3, 1.55, 0.1, 0x59554e);
      for (let i = 0; i < 9; i++) {
        let m = ((i - 4) * (q.l - 0.5)) / 9;
        q.add('pane', m, y, 0.17, 0.52, 1.3, 1);
        q.add('sash', m, y, 0.16, 0.54, 1.3, 1, 0x8a3038);
      }
      giebel(q, 0.4, 2, 2.3, 0xefe8da, 0xb9ab96);
    }
    // Engelgasse 13: spitzes Turmdach
    {
      let q = wand('311073789', -182, -240);
      q.add('hip', 0, q.H, -3, 3, 5.6, 3.2, 0x59636c);
      q.add('part', 0, q.H + 5.9, -1.4, 0.07, 1.6, 0.07, 0x59636c);
    }
  }
}
