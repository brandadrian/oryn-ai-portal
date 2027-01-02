// SANGAL ONE · Spisergasse, Haus für Haus: Farben, Fenster, Erker und Läden (Schlüssel: OSM-Gebäude)
// at: Lage des Erkers von -0.5 (links) bis 0.5 (rechts), group: gekoppelte Fenster, axis: Achsabstand

export let HOUSES;
export const SLATE = 0x4a5054;
export const COPPER = 0x6fa08a;
export function setup() {
  HOUSES = {
    // Nordseite
    311107303: {
      color: 0xb9b7a8,
      stone: 0x8f8e86,
      axis: 2.9,
      shops: ['Bäckerei Kuhn'],
      signColor: '#7d1f26',
      lamp: -0.46,
    }, // 1
    338276005: {
      color: 0xe9e8e4,
      stone: 0x85908f,
      shutter: 0x21463c,
      axis: 3.2,
      group: 2,
      shops: ['Tiefenbacher'],
      awning: 0xd8d4c8,
      lamp: 0.47, // 3
      oriel: {
        at: 0.06,
        W: 3,
        floors: 2,
        body: 0x6f8086,
        trim: 0x7d8d92,
        accent: 0x2f6e58,
        panel: ['ranken', '#31586b', '#3a8a68'],
        roof: 'balkon',
        console: 0xb5703f,
      },
    },
    404547812: {
      color: 0xe8e2d0,
      stone: 0x626d72,
      axis: 3.1,
      group: 2,
      shops: ['Schuhe'],
      awning: 0xcfcabc, // 5
      oriel: {
        at: 0.1,
        W: 2.2,
        floors: 2,
        wins: 2,
        body: 0x65727a,
        trim: 0x65727a,
        accent: 0xd9a95a,
        panel: ['wappen', '#dcb36a', '#2f6a4a'],
        roof: 'walm',
        roofColor: SLATE,
      },
    },
    404547811: {
      color: 0xe2bdb4,
      stone: 0xd9d2c8,
      axis: 2.2,
      hood: true,
      shops: ['Second Season'],
      awning: 0xe6e2d8,
      plate: 'Second Season',
    }, // 7
    404547802: {
      color: 0xe3cc8a,
      stone: 0xb0aca0,
      sash: 0x8a3a34,
      axis: 2.9,
      group: 2,
      shops: ['Haus zur Nachtigall'],
      awning: 0xd9a92a, // 9
      oriel: {
        at: 0.2,
        W: 2.1,
        floors: 1,
        wins: 2,
        body: 0x6e2529,
        trim: 0x7a2c2e,
        accent: 0xd0a548,
        panel: ['ranken', '#d6b14c', '#2c5a44'],
        roof: 'walm',
        roofColor: SLATE,
        sash: 0x8a3a34,
      },
    },
    404547804: {
      color: 0xeeece6,
      stone: 0x9a9a92,
      shutter: 0x2b5548,
      axis: 2.7,
      shops: ['Restaurant Bierfalken'],
      awning: 0x4a4d4c,
      plate: 'Bierfalken',
      signText: '#e8c66a',
      turret: true,
    }, // 9a
    404540501: {
      color: 0xefeeec,
      stone: 0x8c8c85,
      shutter: 0xa82a38,
      axis: 3.3,
      group: 2,
      band: true,
      shops: ['Stadtlandkind', 'Rrrevolve'],
      awning: 0xe9e7e0,
      plate: 'Rrrevolve', // 11
      oriel: {
        at: -0.2,
        W: 2.6,
        floors: 1,
        body: 0x4c211f,
        trim: 0x58282a,
        accent: 0x7a2f2c,
        panel: ['girlande', '#a32f2a', '#d9ac45'],
        roof: 'walm',
        roofColor: SLATE,
      },
    },
    404540490: {
      color: 0xd3d1c8,
      stone: 0x8a8880,
      axis: 3.1,
      group: 2,
      band: true,
      dormers: 3,
      shops: ['Reformhaus'],
      signColor: '#c9692a',
      lamp: -0.47, // 13
      oriel: {
        at: 0.02,
        W: 2.8,
        floors: 1,
        body: 0x8f8b74,
        trim: 0x9a967e,
        accent: 0xc2b88f,
        panel: ['baeren', '#5d7a6c', '#8aa06a'],
        roof: 'glocke',
        roofColor: COPPER,
        console: 0x6a5148,
      },
    },
    404540473: {
      color: 0xcfcfca,
      stone: 0xa9a79f,
      axis: 2.3,
      hood: true,
      kind: 'city',
      dormers: 3,
      shops: ['Papeterie'],
      awning: 0xdedbd2,
    }, // 15
    404540469: {
      color: 0xdcdad2,
      stone: 0x9f9d94,
      axis: 2.4,
      dormers: 3,
      shops: ['AHOI'],
      signColor: '#2f6f8a',
    }, // 17
    404540508: {
      color: 0xf0efeb,
      stone: 0xaaa79c,
      axis: 3.2,
      group: 2,
      shops: ['Herrenmode'],
      lamp: -0.47, // 19 zum Sternen
      oriel: {
        at: 0.06,
        W: 2.7,
        floors: 1,
        body: 0xaeb0b2,
        trim: 0xb9bbbd,
        accent: 0xc25a4e,
        panel: ['stern', '#2f6fa8', '#5f9a78'],
        roof: 'glocke',
        roofColor: COPPER,
        console: 0x96938c,
      },
    },
    404540476: {
      color: 0x86a9b0,
      stone: 0xe6d9ae,
      sash: 0xf6efd8,
      axis: 2.5,
      mural: true,
      dormers: 1,
      dormerColor: 0xc98a68,
      shops: ['Baumann Mode'],
      awning: 0xb9b5aa,
      plate: 'Baumann',
      lamp: 0.44,
    }, // 21
    404540503: { color: 0xf1f0ec, stone: 0xb4b6b6, axis: 1.75, shops: ['Gold und Uhren'], awning: 0xdfe0de }, // 23
    404540468: {
      color: 0xeecab2,
      stone: 0x94948e,
      sash: 0xb23a24,
      axis: 3.2,
      group: 2,
      shops: ['Foldini'],
      signColor: '#e9cdb6',
      signText: '#7a2a1c', // 25
      oriel: {
        at: 0.02,
        W: 2.2,
        floors: 1,
        body: 0x8b8d88,
        trim: 0x989a94,
        accent: 0xd9b84a,
        panel: ['blumen', '#dfe3d4', '#4f7a44'],
        roof: 'glocke',
        roofColor: SLATE,
        sash: 0xb23a24,
      },
    },
    404540464: { color: 0xb98a62, stone: 0xcbb79a, axis: 2.3, shops: ['Atelier'], awning: 0xe9e4d6 }, // 27
    404540475: {
      color: 0xe6cf94,
      stone: 0xb9b09a,
      shutter: 0x54695c,
      axis: 2.4,
      shops: ['Blum Kaffee'],
      awning: 0xe9e4d6,
      plate: 'Blum Kaffee',
      lamp: 0.45,
    }, // 29
    404540495: { color: 0xdcd6c8, stone: 0xa39d8f, axis: 2.5, shops: ['Mewis'], signColor: '#3a3f4a' }, // 31
    // Südseite
    311107322: {
      color: 0xc4bda9,
      stone: 0xaaa28e,
      axis: 2.8,
      shops: ['ONLY'],
      signColor: '#1c1c1e',
      signText: '#ffffff',
    }, // 2
    404547798: {
      color: 0x9ca78a,
      stone: 0xb0b2aa,
      sash: 0x7a2f2a,
      axis: 2.9,
      shops: ['Atelier Distel'],
      signColor: '#4b5553', // 4 zum Disteli
      oriel: {
        at: 0.12,
        W: 2.7,
        floors: 3,
        body: 0xa5a9a6,
        trim: 0xb4b7b3,
        accent: 0x9a3a34,
        panel: ['blumen', '#f0eee4', '#4f7a44'],
        roof: 'flach',
      },
    },
    404547809: {
      color: 0xdba284,
      stone: 0x9a9c98,
      axis: 2.2,
      hood: true,
      shops: ['Dampfelix'],
      awning: 0xe2ded2,
      lamp: 0.46,
    }, // 6
    404547800: {
      color: 0xcbb9ac,
      stone: 0x9c9a95,
      axis: 2.6,
      shops: [''],
      awning: 0xbdb9ae, // 8
      oriel: {
        at: 0.1,
        W: 2,
        floors: 2,
        wins: 2,
        body: 0x8d9da8,
        trim: 0x9aaab4,
        panel: ['feld', '#8d9da8', '#2f74b5'],
        roof: 'walm',
        roofColor: SLATE,
      },
    },
    404547806: {
      color: 0xdcd3c0,
      stone: 0xa39f92,
      axis: 2.6,
      group: 2,
      shops: ['Alja Stoffe', 'Mercerie'],
      awning: 0xd6d0c0,
      lamp: -0.46, // 10
      oriel: {
        at: 0.15,
        W: 2.1,
        floors: 2,
        wins: 2,
        body: 0xc9bda4,
        trim: 0xd6cbb3,
        panel: ['feld', '#c9bda4', '#b3a68a'],
        roof: 'balkon',
      },
    },
    404547808: {
      color: 0xe8e1d0,
      stone: 0xaba698,
      axis: 2.6,
      shops: ['Café Olé'],
      awning: 0x6b3d2a,
      plate: 'Café Olé',
    }, // 12
    404547793: {
      color: 0xbfb7a0,
      stone: 0x8f8878,
      axis: 2.8,
      group: 2,
      shops: ['Goldschmied'],
      signColor: '#4a463c',
    }, // 14
    404547813: {
      color: 0xd6d1c4,
      stone: 0xa09c90,
      axis: 2.6,
      shops: ['Werkstatt 9000'],
      signColor: '#2f3f46',
    }, // 16
    404547791: {
      color: 0xc9b9a9,
      stone: 0xd6d3ca,
      axis: 2.7,
      hood: true,
      shops: ['Buchhandlung Opal'],
      signColor: '#33363a',
      signText: '#e6d23c',
    }, // 18
    404547801: {
      color: 0xe3c4d0,
      stone: 0x8fa0b2,
      axis: 3,
      group: 2,
      shops: ['Boutique Späti'],
      signColor: '#55616e', // 20
      oriel: {
        at: -0.02,
        W: 3.6,
        floors: 1,
        wins: 4,
        depth: 0.8,
        body: 0x93a5b8,
        trim: 0xa0b1c2,
        panel: ['feld', '#93a5b8', '#e9ecee'],
        roof: 'flach',
      },
    },
    404547797: {
      color: 0xf0efec,
      stone: 0x8f8f88,
      sash: 0x7a5236,
      axis: 3,
      shops: ['Chicorée'],
      signColor: '#55605a',
      signText: '#b8e04a',
      plate: 'Chicorée',
      lamp: 0.47, // 22 mit dem geschnitzten Erker
      oriel: {
        at: 0,
        W: 2.9,
        floors: 2,
        depth: 1.05,
        body: 0x8a5220,
        trim: 0x9a6228,
        accent: 0xc08a3e,
        panel: ['schnitzwerk', '#7a4418', '#a9692a', '#c8923f'],
        roof: 'glocke',
        roofColor: 0x7d868a,
        spire: true,
        console: 0x4a2a16,
        sash: 0x7a4a22,
      },
    },
    349195667: {
      color: 0xe9d59c,
      stone: 0xaaa79c,
      axis: 2.5,
      shops: ['Viu Optik'],
      signColor: '#4d5258', // 24
      oriel: {
        at: 0.1,
        W: 2,
        floors: 1,
        wins: 2,
        body: 0x8f9592,
        trim: 0x9da39f,
        panel: ['feld', '#8f9592', '#c9cdc6'],
        roof: 'glocke',
        roofColor: 0x7d868a,
        spire: true,
      },
    },
    349195663: { color: 0xe2ddd0, stone: 0xa8a396, axis: 2.6, shops: ['Venus Beauty'], signColor: '#7b5a66' }, // 26
    349195662: {
      color: 0xd9c7a8,
      stone: 0xaea590,
      shutter: 0x5d6b5c,
      axis: 2.6,
      shops: ['Schneiderei'],
      awning: 0xd9d3c4,
      lamp: 0.4,
    }, // 28
    349195660: { color: 0xe9e5da, stone: 0xa5a195, axis: 2.5, shops: ['Keramik'], signColor: '#6a5a48' }, // 30
    349195659: { color: 0xd8b9a2, stone: 0xb5ab98, axis: 2.4, shops: ['EF Reisen'], signColor: '#2b2e33' }, // 32
    349195658: {
      color: 0xeee8d8,
      stone: 0xa9a496,
      shutter: 0x3f5b49,
      axis: 2.4,
      shops: ['Spisergass Drogerie'],
      signColor: '#2f6a4a',
    }, // 34
    349195672: {
      color: 0xdcd7cb,
      stone: 0xa29d90,
      axis: 2.6,
      shops: ['tarzan'],
      signColor: '#2f2f2c',
      lamp: 0.45,
    }, // 40
    404540461: {
      color: 0xe6dcc6,
      stone: 0xb0a891,
      axis: 2.7,
      shops: ['Haus des Döners', 'Burgermeister', 'Kultkosmetik'],
      signColor: '#383c40',
    }, // 41, 43
  };
}
