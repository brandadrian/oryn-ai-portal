// SANGAL ONE · Hausangaben für die westlichen Gassen: Multergasse, Neugasse, Hinterlauben, Schmiedgasse, Gallusstrasse, Gallusplatz, Webergasse, Bankgasse
// Zusätzlich: bogen [Anzahl, Farbe] = Rundbogen im Erdgeschoss, face [x,z] = Hauptseite, Nummern mit angehängter Ziffer = Teilhaus
import * as T from 'three';
import { HOUSES, SLATE } from './houses.js';
import { PI, atan2, cos, hypot, mesh, quad, sin, tex, tri } from '../../core/renderer.js';
import { measured } from '../../core/loaded-data.js';
import { motif, painted, placed, put, shopGlasses, signMat } from '../facades.js';

export let HOUSES_WEST;
export function setup() {
  HOUSES_WEST = {
    // Schmiedgasse
    396666855: {
      color: 0xd9cfb2,
      stone: 0x8a2f2a,
      sash: 0xf2ecdc,
      axis: 2.3,
      shops: ['Restaurant La Follia'],
      signColor: '#4a4642',
      face: [-33, 16],
      lamp: -0.34, // 1, Erker an der Ecke
      oriel: {
        at: -0.42,
        W: 2.1,
        floors: 1,
        wins: 2,
        body: 0xe3d7b4,
        trim: 0x9a2f2a,
        accent: 0x2f6a4c,
        panel: ['ranken', '#e3d7b4', '#2f6a4c'],
        roof: 'walm',
        roofColor: SLATE,
        console: 0x2f6a4c,
      },
    },
    404569216: {
      color: 0xc9c0aa,
      stone: 0xa9a394,
      axis: 2.4,
      shops: ['Chronoart'],
      signColor: '#3a3f42',
      face: [-29, 6],
    }, // 2
    860694646: {
      kind: 'timber',
      beam: 0x56645f,
      color: 0xe9e6da,
      stone: 0x8b938c,
      axis: 1.6,
      shops: ['Atelier'],
      signColor: '#55605b',
    }, // 3
    404569217: {
      color: 0xb9b9b2,
      stone: 0x94958f,
      axis: 2.1,
      group: 1,
      shops: ['Tibet Corner'],
      signColor: '#35393b',
    }, // 4
    404569219: { color: 0xc4c5bf, stone: 0x9a9b95, axis: 2, shops: ['Atelier'], signColor: '#35393b' }, // 4
    396666849: {
      kind: 'timber',
      beam: 0x8c2c27,
      color: 0xefeae0,
      stone: 0xa8473c,
      axis: 1.6,
      shops: ['Werkstatt'],
      signColor: '#6a2a26',
    }, // 5
    396666845: {
      kind: 'timber',
      beam: 0x8c2c27,
      color: 0xefeae0,
      stone: 0x9a3a32,
      axis: 2.1,
      shops: ['La Folie', 'Exodus Gallery'],
      signColor: '#7b2b27',
    }, // 9
    396666844: {
      color: 0xf0eee8,
      stone: 0xb5b4ad,
      axis: 2.3,
      shops: ['Alpeglöggli'],
      signColor: '#25603f',
      lamp: -0.44,
    }, // 11
    396666843: {
      color: 0xe6e2d6,
      stone: 0x9aa3a5,
      shutter: 0x8796a0,
      axis: 2.9,
      shops: ['Hanami Nails'],
      signColor: '#4c565b',
    }, // 13
    396666842: {
      color: 0xf1ece0,
      stone: 0x8d959b,
      sash: 0xc98f45,
      axis: 3.2,
      group: 2,
      shops: ['formidable', 'Café Pelikan'],
      signColor: '#5a6268',
      signText: '#e6b85a',
      band: true,
      lamp: 0.47, // 15 zum Pelikan
      oriel: {
        at: -0.02,
        W: 2.9,
        floors: 2,
        wins: 4,
        depth: 1.1,
        body: 0x6f7a82,
        trim: 0x7f8a91,
        accent: 0x98a2a8,
        panel: ['pelikan', '#66717a', '#9aa5ac'],
        roof: 'walm',
        roofColor: 0x39443f,
        console: 0x6a757d,
        sash: 0xc98f45,
      },
    },
    404569229: {
      color: 0xcdb083,
      stone: 0x7c7768,
      sash: 0x4b5a5c,
      axis: 2.6,
      group: 2,
      shops: ['Fizzen'],
      signColor: '#4a4a42',
      face: [-84.4, 44.5],
    }, // 16
    404569234: {
      kind: 'timber',
      beam: 0x932d26,
      color: 0xf1ece0,
      stone: 0x932d26,
      sash: 0x8fa5a8,
      axis: 1.9,
      group: 2,
      shops: ['Weinstube Bäumli'],
      signColor: '#7f848a',
      signText: '#d9b04a',
    }, // 18 zum Bäumli
    404569186: {
      color: 0xeef0ef,
      stone: 0x9fb0ba,
      shutter: 0x8ba0ac,
      sash: 0xdfe7ea,
      axis: 2.9,
      shops: ['Indian Palace', 'Sara Iseli'],
      signColor: '#6f7a80',
    }, // 20
    404569203: {
      kind: 'timber',
      beam: 0x8a8577,
      color: 0xf1eee6,
      stone: 0xb5b0a2,
      axis: 2.15,
      shops: ['Doris Aepli'],
      signColor: '#7d7a70',
      face: [-102, 61.9],
    }, // 24, graues Fachwerk mit Giebel
    4045692032: {
      color: 0xecd9d0,
      stone: 0x8e4038,
      axis: 2.35,
      group: 2,
      w: 1.25,
      shops: ['Doris Aepli'],
      signColor: '#8a8d8c',
      face: [-98.5, 58.4],
    }, // 22, rote Fensterreihen
    404569208: {
      color: 0xe2e2df,
      stone: 0x8d8b83,
      shutter: 0xf0efeb,
      axis: 3.3,
      shops: ['Blüten & Blatt'],
      signColor: '#8d8c86',
      bogen: [4, 0xa9a79f],
    }, // 26 zum Meerpferd
    404569223: {
      kind: 'city',
      color: 0xf3f2ee,
      stone: 0x9d9a90,
      hood: true,
      axis: 1.95,
      band: true,
      dormers: 4,
      dormerColor: 0x4a4d50,
      shops: ['nobilis28', 'Denja Kosmetik', 'Lobell'],
      signColor: '#8a887f', // 28
      oriel: {
        at: 0.1,
        W: 2.7,
        floors: 2,
        wins: 2,
        body: 0xa09d93,
        trim: 0xaba89e,
        panel: ['feld', '#a09d93', '#8d8a80'],
        roof: 'balkon',
        console: 0x96938a,
      },
    },
    396666864: {
      kind: 'timber',
      beam: 0x8f2a2b,
      color: 0xf6f2e9,
      stone: 0xc4beb0,
      axis: 2.3,
      shops: ['National zum goldenen Leuen'],
      signColor: '#dcd8cc',
      signText: '#2f4a3f',
      face: [-131.5, 86.3],
      lamp: -0.45,
    }, // 30 Goldener Leuen
    396666866: {
      color: 0xeeece4,
      stone: 0xa5a299,
      shutter: 0x31493f,
      axis: 2.6,
      shops: [''],
      signColor: '#4b504c',
    }, // 32
    311107318: {
      color: 0xe3aea6,
      stone: 0xd6d0c6,
      axis: 2.5,
      shops: ['Gemperli'],
      signColor: '#e3aea6',
      signText: '#b3202c',
      face: [-157.2, 101.2],
      awning: 0xe9e4da,
    }, // 34 Gemperli
    396666840: {
      color: 0xe9e2c9,
      stone: 0xa9a697,
      shutter: 0x2c5245,
      axis: 2.7,
      shops: ['Amici Café & Bar', 'hermo', '’S Fachl'],
      signColor: '#8f8d82',
      face: [-90.6, 67.3],
    }, // 19, Ecke Rosengasse
    310025501: {
      color: 0xf0ede4,
      stone: 0x9a958a,
      sash: 0xa8323a,
      axis: 2.6,
      shop: false, // 21, hoher Erker an der Rosengasse
      oriel: {
        at: -0.12,
        W: 2,
        floors: 3,
        wins: 2,
        depth: 0.7,
        body: 0xa59c8d,
        trim: 0xada495,
        accent: 0xe9e4d8,
        panel: ['feld', '#a59c8d', '#e3ddd0'],
        roof: 'walm',
        roofColor: SLATE,
        sash: 0xa8323a,
      },
    },
    // Gallusstrasse
    396666848: {
      kind: 'timber',
      beam: 0x8a2623,
      color: 0xf3efe5,
      stone: 0x9a3a33,
      axis: 2.3,
      group: 2,
      shop: false,
    }, // 4 Wirtschaft zur alten Post
    860468859: {
      kind: 'timber',
      beam: 0xa3aaae,
      color: 0xeef0f1,
      stone: 0xa9b2b8,
      axis: 2.2,
      group: 2,
      shops: ['Atelier'],
      signColor: '#dfe2e3',
      signText: '#5b646a',
    }, // 6
    860468860: {
      color: 0xe4e8e9,
      stone: 0xaab4b9,
      axis: 2.6,
      group: 2,
      hood: true,
      shops: ['Werkstatt'],
      signColor: '#5f666a',
      dormers: 2,
      dormerColor: 0xdfe2e2,
    }, // 8
    396666846: {
      color: 0xd6c183,
      stone: 0xb5a676,
      shutter: 0x2f4436,
      axis: 2.5,
      shops: ['Atelier'],
      signColor: '#1f2123',
      face: [-41.6, 54.5],
    }, // 10
    770635352: { color: 0xd6dadb, stone: 0xb9c0c2, axis: 1.9, shops: [''], signColor: '#6b7376' }, // 12
    860694645: {
      color: 0xf1efe8,
      stone: 0xaaa79c,
      shutter: 0x6f7169,
      axis: 2.5,
      shops: ['Denkbar'],
      signColor: '#4c4f4b',
      face: [-33, 64],
    }, // 11
    396666839: { color: 0xf7f5f0, stone: 0x77818b, sash: 0x7d2226, axis: 3.1, shop: false, hood: true }, // 14 Stadthaus
    131849437: {
      color: 0xf3f1ea,
      stone: 0x93938b,
      shutter: 0x77776f,
      sash: 0x9a2b2b,
      axis: 2.45,
      hood: true,
      band: true,
      shop: false,
    }, // 16 zum Engelskopf
    131849436: {
      color: 0xf1efe8,
      stone: 0x9b9c96,
      shutter: 0x23483c,
      axis: 2.9,
      group: 2,
      shop: false,
      dormers: 3, // 18 Buchhandlung zur Rose
      oriel: {
        at: 0.2,
        W: 1.9,
        floors: 1,
        wins: 2,
        body: 0x9fa39f,
        trim: 0xa9ada9,
        panel: ['feld', '#9fa39f', '#8a8e8a'],
        roof: 'glocke',
        roofColor: 0x3f4446,
      },
    },
    131849443: { color: 0xe4e0d4, stone: 0xa9a79e, axis: 2.6, shop: false }, // 20, Anbau der Chocolaterie
    1318494432: {
      kind: 'timber',
      beam: 0x2c5f80,
      color: 0xf4f2ea,
      stone: 0x2c5f80,
      sash: 0xe3cf86,
      axis: 1.95,
      shop: false,
    }, // 20, blaues Fachwerk
    1318494433: { color: 0xf5f3ee, stone: 0x9aa0a2, shutter: 0x3f5054, axis: 2.7, shop: false }, // 20, weisser Giebel
    242696315: {
      color: 0xf4f2ec,
      stone: 0x7c7f78,
      sash: 0x4b5b66,
      axis: 2.9,
      group: 2,
      shop: false,
      face: [-97, 159.2],
      lamp: -0.47, // 22 zum Greif
      oriel: {
        at: -0.12,
        W: 2.4,
        floors: 1,
        wins: 3,
        depth: 1,
        body: 0x4b2c1c,
        trim: 0x5a3622,
        accent: 0x7a4e2c,
        panel: ['schnitzwerk', '#4f2e18', '#a8792f'],
        roof: 'glocke',
        roofColor: 0x545c68,
        console: 0x3c2416,
        sash: 0x6a4630,
      },
    },
    2426963152: { color: 0xf2f0ea, stone: 0x84877f, sash: 0xd2a13c, axis: 1.75, shop: false }, // 22, schmales Haus mit gelben Fenstern
    2426963162: {
      color: 0xd9d6ca,
      stone: 0x9aa2a6,
      axis: 1.9,
      hood: true,
      shops: ['Restaurant Klosterhof'],
      signColor: '#2f3436',
      signText: '#e0b53f',
    }, // Bankgasse 16
    242696312: {
      color: 0xbb5c52,
      stone: 0x9c8f80,
      sash: 0xe9e2d2,
      axis: 2.5,
      shop: false,
      dormers: 2,
      face: [-91.8, 176],
    }, // 24 am Gallusplatz
    242696294: {
      color: 0xe9eadc,
      stone: 0xa6a89c,
      shutter: 0x2b4a3a,
      axis: 2.3,
      w: 0.95,
      shops: ['Gloria Star'],
      signColor: '#e9eadc',
      signText: '#5a5c50',
      awning: 0x2e8f7a,
      face: [-85.6, 195],
    }, // 26
    2426962942: {
      kind: 'timber',
      beam: 0x9aa0aa,
      color: 0xf3f2f0,
      stone: 0xa9aeb6,
      axis: 2.6,
      group: 2,
      shop: false,
      bogen: [2, 0xb7b9b4],
    }, // 26, Fachwerk mit rundem Eckerker
    242696322: {
      color: 0xf4f2ec,
      stone: 0xb3afa5,
      shutter: 0x722738,
      axis: 2.2,
      w: 0.9,
      shops: ['Gasthof Schwanen'],
      signColor: '#efece4',
      signText: '#722738',
    }, // Webergasse 23 Schwanen
    2426963222: { color: 0xf2f2ee, stone: 0xa9aca8, shutter: 0xa3a9ab, axis: 2.5, shop: false }, // 28
    309651708: {
      kind: 'timber',
      beam: 0xa63a2e,
      color: 0xf4efe4,
      stone: 0xa63a2e,
      axis: 2.1,
      shop: false,
      face: [-74.6, 242.8],
    }, // 29 rotes Fachwerk
    3096517082: { kind: 'timber', beam: 0x8b8d86, color: 0xefeee8, stone: 0x9a9c95, axis: 1.8, shop: false }, // 33
    3096517083: {
      color: 0xdfc4b4,
      stone: 0x8e9c9a,
      axis: 2.3,
      hood: true,
      shops: ['Facincani', 'Cattaneo'],
      signColor: '#4a4f4d',
    }, // 37, 39
    242791354: {
      kind: 'timber',
      beam: 0x938d7e,
      color: 0xefece2,
      stone: 0xa8a293,
      axis: 2.1,
      shop: false, // 30 graues Fachwerk
      oriel: {
        at: 0.16,
        W: 2.2,
        floors: 1,
        wins: 2,
        body: 0x5f2e20,
        trim: 0x6d3726,
        panel: ['schnitzwerk', '#5a2a1c', '#7d4430'],
        roof: 'walm',
        roofColor: SLATE,
        console: 0x4f2619,
      },
    },
    242791355: {
      color: 0xf4f2ec,
      stone: 0x8c8f86,
      sash: 0xc79a4e,
      axis: 2.5,
      shop: false,
      face: [-102, 232.8],
      lamp: -0.47, // 32 zur Wahrheit
      oriel: {
        at: 0.2,
        W: 2.3,
        floors: 1,
        wins: 3,
        body: 0x8c8c78,
        trim: 0x98987f,
        accent: 0xc9c2a0,
        panel: ['feld', '#8c8c78', '#d9d3b8'],
        roof: 'glocke',
        roofColor: 0x6c7466,
        sash: 0xc79a4e,
      },
    },
    2427913552: {
      color: 0xf4f2ec,
      stone: 0x8a8d86,
      sash: 0x8c2f33,
      axis: 1.8,
      shop: false,
      bogen: [1, 0x8f928b],
    }, // 34, weisser Teil
    242696308: {
      color: 0xf4f2ec,
      stone: 0x8a8d86,
      sash: 0x8c2f33,
      axis: 2.6,
      shop: false,
      face: [-94.4, 243.5],
      bogen: [2, 0x8f928b],
    }, // 34 zur Jägerei
    2426963082: {
      kind: 'timber',
      beam: 0x858a80,
      color: 0xf3f1ea,
      stone: 0x8a8d86,
      sash: 0x8c2f33,
      axis: 2.4,
      shop: false,
      bogen: [1, 0x8f928b],
      face: [-90.6, 247.3], // 34, Fachwerk mit Erker über drei Stöcke
      oriel: {
        at: 0,
        W: 2.3,
        floors: 3,
        wins: 2,
        depth: 0.8,
        body: 0x93948a,
        trim: 0x9d9e94,
        accent: 0x858a80,
        panel: ['rosette', '#eceae2', '#9c3a3a'],
        roof: 'flach',
        sash: 0x8c2f33,
      },
    },
    309651706: {
      color: 0xf1f0ec,
      stone: 0xb0aea8,
      shutter: 0x85828c,
      axis: 2.4,
      shops: ['Klosterdrogerie', 'Naturland'],
      signColor: '#f1f0ec',
      signText: '#3a9a4a',
      face: [-49.5, 238.2],
    }, // Auf dem Damm 17
    242696306: {
      kind: 'timber',
      beam: 0x8d9188,
      color: 0xf4f2ec,
      stone: 0x8c8f88,
      axis: 2.4,
      shop: false,
      face: [0, 0],
    }, // Webergasse 26 zum Strauss, Giebelseiten
    2426963062: { color: 0xf4f2ec, stone: 0x9a988e, sash: 0xc9a04c, axis: 1.7, shop: false }, // 26, Seite zum Platz
    242696299: { color: 0xf0e5c4, stone: 0xb9b19c, shutter: 0xe3a51c, axis: 2.3, shop: false }, // Webergasse 24
    // Bankgasse
    131849438: {
      kind: 'timber',
      beam: 0x4d555a,
      color: 0xf3f2ee,
      stone: 0x6c7478,
      sash: 0x5d4a44,
      axis: 2,
      shop: false,
    }, // 7 mit Eckturm
    131849442: {
      color: 0xf4f2ec,
      stone: 0xa9a89f,
      sash: 0xa59d84,
      axis: 2.5,
      w: 1.35,
      shop: false,
      bogen: [4, 0xa3a39c],
      face: [-91.8, 146.2],
    }, // 9 Treppengiebel
    131849441: {
      kind: 'city',
      color: 0xe2dfd5,
      stone: 0xb3ae9f,
      axis: 3,
      shop: false,
      bogen: [3, 0xa8a394],
      face: [-94.2, 92.3],
    }, // 1 Bank
    242696293: {
      kind: 'city',
      color: 0xb9b7ac,
      stone: 0xa09e93,
      axis: 2.1,
      hood: true,
      shops: ['Dolce Lucia', 'Batt’s'],
      signColor: '#4a4d4a',
      awning: 0xe9e6dc,
      face: [-128.5, 110.5], // 2, 4
      oriel: {
        at: 0.1,
        W: 2.4,
        floors: 3,
        wins: 2,
        body: 0xa9a79c,
        trim: 0xb3b1a6,
        panel: ['feld', '#a9a79c', '#959388'],
        roof: 'balkon',
      },
    },
    242696298: {
      color: 0xf0eee6,
      stone: 0x7b6a58,
      sash: 0x7a5a42,
      axis: 2,
      shops: ['Genuss Manufaktur Neubad'],
      signColor: '#3b3f3c',
      lamp: -0.4,
    }, // 6
    242696316: {
      color: 0xcfcbbd,
      stone: 0xb5b1a4,
      axis: 2.3,
      w: 1.3,
      shops: ['Buchcafé Benedikt', 'Artisans'],
      signColor: '#3a3836',
      face: [-111.5, 135.8],
    }, // 12, 14
    // Hinterlauben
    311107321: {
      color: 0xeae2d4,
      stone: 0x9b9384,
      sash: 0x8c2f33,
      axis: 2.6,
      group: 2,
      dormers: 4,
      shop: false,
      bogen: [4, 0xa39b8b],
      face: [-87, -41], // 6
      oriel: {
        at: -0.02,
        W: 1.5,
        floors: 1,
        wins: 1,
        body: 0xaaa08d,
        trim: 0xb4aa97,
        accent: 0xc2b8a4,
        panel: ['ranken', '#a39986', '#8a806e'],
        roof: 'glocke',
        roofColor: 0xa59b88,
        console: 0xa39986,
        sash: 0x8c2f33,
      },
    },
    311107334: {
      color: 0xe3c6ac,
      stone: 0xaba392,
      axis: 2.35,
      dormers: 5,
      hood: true,
      shop: false,
      bogen: [5, 0xa9a191],
      face: [-100, -34],
      lamp: 0.46,
    }, // 8 zum Goldenen Apfel
    311107315: {
      color: 0xe3d8bf,
      stone: 0xa79c84,
      sash: 0x8c2f33,
      shutter: 0x85805f,
      axis: 3.2,
      group: 2,
      dormers: 1,
      dormerColor: 0xb9ad92,
      shops: ['Eigenart'],
      signColor: '#8c8370',
      face: [-111.5, -27.5], // 10 zum Tiefen Keller
      oriel: {
        at: -0.33,
        W: 2.7,
        floors: 2,
        wins: 4,
        body: 0xaea187,
        trim: 0xb8ab91,
        accent: 0xc6b99e,
        panel: ['ranken', '#b0a389', '#8f8369'],
        roof: 'walm',
        roofColor: 0x4f4a42,
        console: 0x9a8e76,
        sash: 0x8c2f33,
      },
    },
    311107329: {
      color: 0xe6dfd0,
      stone: 0x9f998a,
      shutter: 0x394641,
      axis: 2.5,
      group: 2,
      shop: false,
      face: [-132.9, -24.2], // 12 mit zwei runden Ecktürmen
      oriel: {
        at: 0.06,
        W: 1.7,
        floors: 2,
        wins: 2,
        depth: 0.7,
        body: 0xe0d9ca,
        trim: 0xaaa494,
        panel: ['feld', '#e0d9ca', '#cfc8b8'],
        roof: 'walm',
        roofColor: 0x7d8a80,
      },
    },
    311107313: { color: 0xd9d2c2, stone: 0xa39c8c, axis: 2.2, shops: ['Papagei'], signColor: '#3d4a41' }, // 4
    404569239: { color: 0xcfd5d3, stone: 0xb5b8b4, shutter: 0x8b8a7c, axis: 2.4, shop: false }, // corner of Marktgasse
    // Multergasse, south side from east to west. The shop fronts are in data/content/2027/multergasse.json, hence shop:false
    404569178: {
      kind: 'city',
      color: 0xd6b88e,
      stone: 0xc4a477,
      axis: 1.9,
      group: 2,
      dormers: 4,
      dormerColor: 0x7c4a38,
      shop: false,
      face: [-56.8, -24.2],
    }, // 1, zur Laterne
    404569226: {
      color: 0xeee3cb,
      stone: 0xd8d0c0,
      axis: 3,
      shop: false,
      face: [-63.7, -17.6], // 3 with a red oriel
      oriel: {
        at: 0,
        W: 2.5,
        floors: 1,
        wins: 3,
        body: 0x7c2226,
        trim: 0x8a2a2c,
        accent: 0xb98a5a,
        panel: ['ananas', '#2c4a46', '#4f8a68'],
        roof: 'walm',
        roofColor: SLATE,
        console: 0x6a1f22,
      },
    },
    404569224: { color: 0xebe7df, stone: 0xb9b9b3, axis: 1.95, shop: false, face: [-70.9, -10.6] }, // 5
    404569236: { color: 0xe9e6dd, stone: 0xb3b1a9, axis: 1.9, hood: true, shop: false, face: [-78.6, -3.2] }, // 7, 9
    404569179: {
      kind: 'city',
      color: 0xcac4b6,
      stone: 0xb7b0a0,
      axis: 2.05,
      h: 2.1,
      shop: false,
      face: [-96.8, 14.2],
    }, // 11 to 15
    404569227: {
      color: 0xe8bcb6,
      stone: 0xf3efe8,
      axis: 2.7,
      group: 2,
      dormers: 2,
      dormerColor: 0xe0b0aa,
      shop: false,
      face: [-105.3, 20.8],
    }, // 17
    404569215: {
      color: 0xeeebe3,
      stone: 0xcfcbc0,
      axis: 2.5,
      group: 2,
      dormers: 2,
      dormerColor: 0xe6e2d8,
      shop: false,
      face: [-112.3, 26.4],
    }, // 19
    404569192: {
      color: 0xc4bfb2,
      stone: 0xaba598,
      sash: 0x5f3d31,
      axis: 2,
      shop: false,
      face: [-119.5, 32.3], // 21 with a tall oriel tower
      oriel: {
        at: 0.2,
        W: 3,
        floors: 4,
        wins: 2,
        depth: 1.2,
        body: 0xb3aea2,
        trim: 0xbeb9ad,
        accent: 0x9d988c,
        panel: ['feld', '#b3aea2', '#a29d91'],
        roof: 'balkon',
        sash: 0x5f3d31,
      },
    },
    404569228: { color: 0xb9b696, stone: 0xa7a488, axis: 1.75, h: 1.95, shop: false, face: [-126.4, 38] }, // 27
    404569218: { color: 0xaba6b0, stone: 0xe6e4e1, axis: 1.9, shop: false, face: [-136.6, 46.8] }, // 29
    404569193: {
      kind: 'city',
      color: 0xc4c2ba,
      stone: 0xaeaca3,
      axis: 2.1,
      hood: true,
      h: 1.9,
      shop: false,
      face: [-144, 54.2],
    }, // 31, grey stone with red brick
    396666870: {
      kind: 'city',
      color: 0xbdbbb2,
      stone: 0xa8a69d,
      axis: 2,
      hood: true,
      h: 1.9,
      shop: false,
      face: [-151.5, 61.8],
    }, // 35, grauer Stein mit gelbem Backstein
    407226006: {
      kind: 'plain',
      color: 0xead7ac,
      stone: 0xcfcbbf,
      axis: 1.6,
      w: 1.25,
      h: 2,
      shop: false,
      face: [-159, 69.7], // 41
      oriel: {
        at: -0.05,
        W: 2.2,
        floors: 1,
        wins: 3,
        body: 0xd4af4a,
        trim: 0xdcb95a,
        panel: ['feld', '#d4af4a', '#e6c874'],
        roof: 'flach',
      },
    },
    311107319: { kind: 'city', color: 0xb9b0a1, stone: 0xa0978a, axis: 1.9, group: 2, shop: false }, // 43
    407226007: { color: 0xdcc4b1, stone: 0xe7ded3, axis: 2.2, shop: false, face: [-172.5, 81.3] }, // 45
    242696320: {
      color: 0xb8ab92,
      stone: 0xa4977f,
      sash: 0x3c4a44,
      axis: 2.9,
      group: 2,
      h: 1.9,
      band: true,
      shop: false,
      face: [-197.8, 103.8],
    }, // 47 at the Multertor
    // Multergasse, north side
    404569198: {
      kind: 'plain',
      color: 0xe0e1de,
      stone: 0xb7bbbb,
      axis: 3.5,
      group: 3,
      w: 1.15,
      h: 1.75,
      shop: false,
      face: [-57.1, -33.6],
    }, // light house at Bärenplatz
    404569180: { color: 0x8e9196, stone: 0xe4e4e0, axis: 2, shop: false }, // 2
    404569220: {
      color: 0xd5938b,
      stone: 0x9fab82,
      axis: 2,
      shop: false, // 4, pink with a green oriel
      oriel: {
        at: 0,
        W: 2.5,
        floors: 1,
        wins: 3,
        body: 0x9fab82,
        trim: 0xabb78f,
        accent: 0x7f8d66,
        panel: ['ranken', '#9fab82', '#c3cba8'],
        roof: 'flach',
      },
    },
    404569182: {
      color: 0x8fb295,
      stone: 0xc99c5a,
      axis: 2.1,
      shop: false,
      face: [-76.6, -15.3], // 6
      oriel: {
        at: 0.24,
        W: 2,
        floors: 1,
        wins: 2,
        body: 0xa98148,
        trim: 0xb58d52,
        accent: 0x6f4a24,
        panel: ['feld', '#b08a50', '#d8bd84'],
        roof: 'walm',
        roofColor: 0x4f4638,
        console: 0x8a4a22,
      },
    },
    404569197: {
      kind: 'plain',
      color: 0xb7afa6,
      stone: 0x5f666a,
      sash: 0x6d7478,
      axis: 2.7,
      w: 1.7,
      h: 2,
      shop: false,
      face: [-85.4, -7.1],
    }, // 8, granite slabs
    404569206: {
      kind: 'city',
      color: 0xb3b0a7,
      stone: 0xa09d94,
      axis: 2,
      shop: false,
      face: [-90.3, -2.3], // 10 with an oriel tower
      oriel: {
        at: -0.05,
        W: 3,
        floors: 3,
        wins: 2,
        depth: 1.15,
        body: 0xa6a39a,
        trim: 0xb1aea5,
        panel: ['ranken', '#a6a39a', '#8b887f'],
        roof: 'walm',
        roofColor: SLATE,
      },
    },
    404569233: {
      kind: 'plain',
      color: 0xbfbdb6,
      stone: 0x8d8f8e,
      axis: 2.5,
      w: 1.6,
      h: 1.9,
      shop: false,
      face: [-96.3, 3.1],
    }, // 12
    404569238: {
      kind: 'plain',
      color: 0xa9abaa,
      stone: 0x3a3e42,
      sash: 0x3a3e42,
      axis: 2.9,
      group: 2,
      w: 1.5,
      h: 2.2,
      shop: false,
      face: [-105.8, 7.3],
    }, // 14
    404569201: { kind: 'city', color: 0xb9b5ab, stone: 0xa5a197, axis: 2, shop: false }, // 16
    407226008: { color: 0xc5c2b9, stone: 0xaba89e, axis: 1.9, hood: true, shop: false, face: [-115.2, 17.9] }, // 18
    404569200: { color: 0xdbd5c6, stone: 0xb8b2a2, axis: 1.8, shop: false, face: [-119.1, 20.9] }, // 20
    404569221: {
      kind: 'city',
      color: 0xb0ada3,
      stone: 0x9c998f,
      axis: 2,
      hood: true,
      shop: false,
      face: [-124.3, 25.4], // 22 with oriel and balconies
      oriel: {
        at: 0.28,
        W: 2.5,
        floors: 3,
        wins: 2,
        body: 0xa5a298,
        trim: 0xb0ada3,
        panel: ['ranken', '#a5a298', '#8a877d'],
        roof: 'walm',
        roofColor: SLATE,
      },
    },
    404569177: {
      kind: 'plain',
      color: 0xecebe5,
      stone: 0x3f4549,
      sash: 0x555c60,
      axis: 4.6,
      group: 4,
      w: 1.1,
      h: 1.7,
      shop: false,
      face: [-133.5, 33.2],
    }, // 24, window bands
    4045691772: {
      color: 0xd6746b,
      stone: 0x9d9c98,
      sash: 0xd9b65a,
      axis: 2.4,
      group: 2,
      shop: false,
      face: [-143.1, 41.7],
    }, // 26, red house next to the Waage
    404569235: {
      kind: 'city',
      color: 0xc4ac90,
      stone: 0xb49a7c,
      axis: 2.1,
      hood: true,
      shop: false,
      face: [-152, 50],
    }, // 28 Haus zur Waage
    // Neugasse
    404569190: {
      color: 0xdcdcd2,
      stone: 0xaaa998,
      axis: 2.5,
      shops: ['Hotelplan', 'Alpstein'],
      signColor: '#8b8a72',
      signText: '#ffffff',
    }, // 12
    404569185: {
      color: 0xc8ac80,
      stone: 0xb09468,
      shutter: 0x3a9a3c,
      axis: 2,
      shops: ['Schwyter'],
      signColor: '#4b3626',
    }, // 16
    404569194: {
      color: 0xe9bd86,
      stone: 0xe9dcc6,
      shutter: 0x8d6558,
      axis: 2,
      shops: [''],
      signColor: '#d99f5f',
    }, // 18
    404569225: {
      color: 0xb58a90,
      stone: 0xc9b4b2,
      shutter: 0xcfc6c8,
      axis: 2.2,
      shops: ['Torso', 'Mr. Rice'],
      signColor: '#4b3a3e',
      face: [-140, -91],
    }, // 20
    404569202: {
      color: 0xc3cad4,
      stone: 0xd6dade,
      shutter: 0xe3e6e8,
      axis: 1.9,
      shops: ['The Notes'],
      signColor: '#3f4650',
    }, // 22
    404569187: {
      color: 0xbfc8d2,
      stone: 0xd6dade,
      shutter: 0xe3e6e8,
      axis: 2.2,
      shops: ['Männerwerk', 'Gentlemen’s Club'],
      signColor: '#33404a',
      face: [-147.5, -79],
    }, // 24
    404569199: {
      color: 0xc4d0a8,
      stone: 0xdadccc,
      shutter: 0x6f9a62,
      axis: 2.3,
      shops: [''],
      signColor: '#4a5a42',
      face: [-152.5, -71],
    }, // 26
    404569210: {
      color: 0xd9c27c,
      stone: 0xa39a80,
      axis: 1.8,
      shops: ['Calida'],
      signColor: '#e9d23c',
      signText: '#2b2b2b',
      awning: 0xe9d23c,
    }, // 53
    // Webergasse
    242696305: {
      kind: 'city',
      color: 0xc2aa80,
      stone: 0xac9468,
      axis: 2.3,
      group: 2,
      shops: ['Glen Fahrn'],
      signColor: '#3a2f24',
      bogen: [3, 0xb29a70],
    }, // 7, 9
    242696304: {
      kind: 'timber',
      beam: 0x96302c,
      color: 0xf2eee6,
      stone: 0x9c3a34,
      axis: 2.05,
      shops: ['Musikhaus Kubli'],
      signColor: '#8f8f8a',
      face: [-138, 167.7], // 15 zu den vier Winden
      oriel: {
        at: 0.14,
        W: 2.4,
        floors: 1,
        wins: 2,
        depth: 1.05,
        body: 0x5a4036,
        trim: 0x664a3e,
        accent: 0xb0956a,
        panel: ['schrift', '#d9cdb2', '#5a3a32'],
        roof: 'walm',
        roofColor: 0x3c3833,
        console: 0x4c342b,
        sash: 0x8fa39a,
      },
    },
    242791356: {
      color: 0xbcd2d4,
      stone: 0xd6dede,
      axis: 2,
      shops: ['Kündig', 'univo'],
      signColor: '#6b7476',
      face: [-131, 179], // 19
      oriel: {
        at: 0.05,
        W: 2.3,
        floors: 2,
        wins: 3,
        body: 0x6d4d44,
        trim: 0x7c5a4e,
        accent: 0xc9b48c,
        panel: ['feld', '#7c5a4e', '#d3c29c'],
        roof: 'walm',
        roofColor: 0x5b5048,
        console: 0x6d4d44,
        sash: 0xe9e2d2,
      },
    },
    242791353: {
      color: 0xa3a096,
      stone: 0x8b887e,
      axis: 3,
      w: 1.6,
      shops: ['CAPA Salon'],
      signColor: '#33363a',
      face: [-124.7, 189],
    }, // 21
    242696297: { color: 0xcdc2aa, stone: 0xd9d3c4, axis: 2.3, shops: ['Hair & Art'], signColor: '#8a9a90' }, // 10
    242696300: {
      color: 0xc9c3ae,
      stone: 0xb3ad98,
      axis: 2.3,
      shops: ['hifistudio inauen'],
      signColor: '#26323d', // 12
      oriel: {
        at: 0,
        W: 2.1,
        floors: 2,
        wins: 2,
        body: 0xb9b39e,
        trim: 0xc4beaa,
        panel: ['feld', '#b9b39e', '#a59f8a'],
        roof: 'walm',
        roofColor: SLATE,
      },
    },
    242696318: { color: 0xd9953f, stone: 0xe6ddcb, axis: 2.3, shops: ['OSKA'], signColor: '#3a3a3a' }, // 14
    242696302: { color: 0xa9c6d4, stone: 0xc9d6da, axis: 2, shops: ['PinChu'], signColor: '#5a2a3a' }, // 16
    242696325: {
      color: 0xb7bcc0,
      stone: 0xd6d9db,
      axis: 3,
      group: 2,
      shops: ['Stadtbistro'],
      signColor: '#5a2030',
      face: [-135, 187],
    }, // 22
    315435927: {
      color: 0xe3cbc4,
      stone: 0xb4b7b0,
      sash: 0x3b4440,
      axis: 2.75,
      band: true,
      dormers: 4,
      shop: false,
      bogen: [6, 0xb7b9b2],
      face: [-170, 131],
    }, // 8 zur grünen Tür
    3154359272: {
      color: 0xece8dc,
      stone: 0xaeb0a8,
      shutter: 0x2c463c,
      sash: 0x8c2f33,
      axis: 2.3,
      shop: false,
    }, // 8, Gartenseite
    // Oberer Graben
    242696319: {
      color: 0xefeee8,
      stone: 0xb0aea4,
      shutter: 0x3b4a42,
      axis: 2.5,
      shops: ['Stars and Stripes'],
      signColor: '#2f3f5a',
      face: [-181, 158.5],
    }, // 27
    242696292: {
      color: 0xcb7a5c,
      stone: 0xd9cdb8,
      shutter: 0x3f5b49,
      axis: 2.4,
      shops: [''],
      signColor: '#5a3a2f',
      face: [-176.5, 170],
    }, // 31
    117856059: { color: 0xf1eee6, shop: false }, // 2, Seegerhaus und Häuserzeile an der Bahnhofstrasse, Fassaden in graben.js
    117856083: { color: 0xf0ede5, shop: false }, // 4, 6, graben.js
    1344773920: { color: 0xf3f1ea, shop: false }, // 8, Tagblatt mit News, graben.js
    1344773919: { color: 0xf1efe9, shop: false }, // Poststrasse, graben.js
    1344773918: { color: 0xf3f1ec, shop: false }, // Poststrasse, graben.js
    1344773917: {
      color: 0xf0eee8,
      stone: 0xaeb0aa,
      shutter: 0xa4aca8,
      axis: 2.3,
      hood: true,
      floors: 2,
      dormers: 4,
      shop: false,
    }, // Poststrasse, weisse Zeile
    1344773916: {
      color: 0xf3f1ec,
      stone: 0xaeb0aa,
      axis: 2.4,
      hood: true,
      floors: 2,
      dormers: 4,
      shop: false,
    },
    1344773915: {
      color: 0xf0eee8,
      stone: 0xaeb0aa,
      shutter: 0xb4bab7,
      axis: 2.4,
      hood: true,
      floors: 2,
      dormers: 4,
      shop: false,
    },
    117856200: {
      color: 0xe8ebec,
      stone: 0xa9b0b3,
      axis: 2.9,
      w: 1.25,
      group: 1,
      floors: 5,
      shops: ['Golfyr', 'Altin Gold', 'Najib Coiffeur & Barber', 'Goldhaus'],
      signColor: '#7d9098',
      face: [-241.3, -176.4],
    }, // Bahnhofstrasse 2, Ecke Graben
    1285: { color: 0xd9d0bb, shop: false }, // 3, Geschäftshaus Union, graben.js
    1066: { color: 0xd6cdb9, shop: false }, // Anbau mit dem Blumenmarkt, graben.js
    117856053: { color: 0xe3e1da, shop: false }, // 12 bis 16, Bürohaus am Pärkli, graben.js
    4045691842: {
      color: 0xebe6da,
      stone: 0xb9b4a6,
      shutter: 0x8d9a96,
      axis: 2.6,
      shop: false,
      face: [-175, -63],
    }, // Grabenseite Neugasse 30
    2905125372: {
      color: 0xcfd3d6,
      stone: 0xf0f1f0,
      axis: 2.5,
      w: 1.05,
      shops: [''],
      signColor: '#2f3336',
      face: [-183.5, -46.5],
    }, // Grabenseite Neugasse 34, graues Giebelhaus
    2905125402: {
      color: 0xe6b8a0,
      stone: 0xf0e6dc,
      axis: 2.7,
      group: 2,
      shops: ['Neugass'],
      signColor: '#4a4f4e',
      signText: '#f0e6d2',
      face: [-188, -38],
    }, // Grabenseite Neugasse 36, lachsfarbenes Giebelhaus
    2905125362: {
      color: 0xeae1c9,
      stone: 0xd8cfb8,
      axis: 2.9,
      group: 2,
      shops: [''],
      signColor: '#e9e6df',
      awning: 0xf3f1ea,
      face: [-193, -26],
    }, // 9, cremefarben
    2905125352: {
      color: 0xe9dfc5,
      stone: 0xd4cab2,
      axis: 2.3,
      balcony: true,
      shops: ['haircut by krystina'],
      signColor: '#26282a',
      signText: '#f2efe6',
      face: [-197, -17],
    }, // 11
  };
  Object.assign(HOUSES, HOUSES_WEST);
  {
    // Zusammengebaute Häuser an ihren Wänden trennen: [Gebäude, Wandmitte, Teilhaus]
    const near = (w, x, z) => hypot((w[0] + w[2]) / 2 - x, (w[1] + w[3]) / 2 - z),
      walls = measured.houses.flatMap((h) => h[6].map((w) => [w, h])),
      own = ([w, h]) => w[10] || h[0];
    const wall = (id, x, z) =>
      walls.filter((q) => own(q) == id).sort((a, b) => near(a[0], x, z) - near(b[0], x, z))[0];
    const assign = (w, id) => {
      let l = hypot(w[0] - w[2], w[1] - w[3]) || 1,
        dx = ((w[3] - w[1]) / l) * -0.05,
        dz = ((w[2] - w[0]) / l) * 0.05;
      w[0] += dx;
      w[2] += dx;
      w[1] += dz;
      w[3] += dz;
      w[10] = id;
    };
    for (let [id, to, ...at] of [
      ['404569203', '4045692032', [-98.5, 58.4]],
      ['131849443', '1318494432', [-80.5, 129.5], [-80.8, 135.1], [-84.9, 136.4], [-87.2, 136.2]],
      ['131849443', '1318494433', [-80.5, 124.2], [-80.2, 118.7]],
      ['242696315', '2426963152', [-92.9, 166]],
      ['242696312', '2426963152', [-91.5, 169]],
      ['242696315', '2426963162', [-101, 152.5]],
      ['242696316', '2426963162', [-102.9, 149.5]],
      ['242696294', '2426962942', [-85.8, 184.9], [-88.2, 180.8]],
      ['242696322', '2426963222', [-101.8, 200.8], [-106.7, 202.9], [-100.6, 193.8], [-108, 190.5]],
      ['309651708', '3096517082', [-76.4, 255.7], [-75.7, 259.2]],
      [
        '309651708',
        '3096517083',
        [-72.6, 264.4],
        [-62.5, 261.8],
        [-60.3, 256.7],
        [-68.7, 265.5],
        [-72.5, 260.7],
      ],
      ['242791355', '2427913552', [-98, 238.6]],
      ['242696308', '2426963082', [-90.6, 247.3], [-89.7, 249.7]],
      ['242696306', '2426963062', [-115.5, 217]],
      ['315435927', '3154359272', [-189, 139]],
      ['404569177', '4045691772', [-143.1, 41.7], [-140, 39]],
      ['404569184', '4045691842', [-174.9, -63], [-177.6, -58.3]],
      ['290512537', '2905125372', [-183.5, -46.5], [-179.2, -48.8]],
      ['290512540', '2905125402', [-188.1, -38.1]],
      ['290512536', '2905125362', [-192, -30.3], [-194.6, -22.8]],
      ['290512535', '2905125352', [-197, -16.8]],
    ])
      for (let [x, z] of at) {
        let q = wall(id, x, z);
        if (q && near(q[0], x, z) < 1.2) assign(q[0], to);
      }
    // Grabenseiten zählen als Strassenseiten
    for (let [w] of walls) if (/^(40456918|29051253|29051254)\d2$/.test(w[10] || '')) w[7] = 1;
    // Oberkante einer Wand aus den vermessenen Dreiecken, für Giebel
    const tris = new Map();
    {
      let s = measured.shapes,
        o = measured.roofs;
      for (let h of measured.houses) {
        tris.set(h, [o, h[5]]);
        o += h[5];
      }
    }
    const topOf = (w, h) => {
      let l = hypot(w[2] - w[0], w[3] - w[1]),
        ux = (w[2] - w[0]) / l,
        uz = (w[3] - w[1]) / l,
        s = measured.shapes,
        [o, n] = tris.get(h),
        T3 = [];
      for (let i = o; i < o + n; i++) {
        let p = [0, 3, 6].map((k) => {
          let q = i * 9 + k,
            X = s[q] / 50 - w[0],
            Z = s[q + 2] / 50 - w[1];
          return [X * ux + Z * uz - l / 2, s[q + 1] / 50, Math.abs(X * uz - Z * ux)];
        });
        if (p.every((a) => a[2] < 0.35)) T3.push(p);
      }
      return (m) => {
        let y = 0;
        for (let p of T3)
          for (let i = 0; i < 3; i++) {
            let a = p[i],
              b = p[(i + 1) % 3];
            if ((a[0] - m) * (b[0] - m) <= 0 && Math.abs(a[0] - b[0]) > 0.01)
              y = Math.max(y, a[1] + ((b[1] - a[1]) * (m - a[0])) / (b[0] - a[0]));
          }
        return y;
      };
    };
    const frameOf = (w) => {
      let l = hypot(w[0] - w[2], w[1] - w[3]),
        rot = atan2(w[1] - w[3], w[2] - w[0]);
      return {
        l,
        rot,
        b: w[4],
        H: w[5] - w[4],
        pt: (m, y, d = 0) => [
          (w[0] + w[2]) / 2 + m * cos(rot) + d * sin(rot),
          w[4] + y,
          (w[1] + w[3]) / 2 - m * sin(rot) + d * cos(rot),
        ],
      };
    };
    // Fassade knapp vor die vermessene Wand setzen, damit nichts durchscheint
    for (let [w, h] of walls) {
      let id = w[10] || h[0];
      if (!HOUSES_WEST[id] || (!w[7] && !w[8])) continue;
      let l = hypot(w[2] - w[0], w[3] - w[1]),
        ux = (w[2] - w[0]) / l,
        uz = (w[3] - w[1]) / l,
        s = measured.shapes,
        [o, n] = tris.get(h),
        D = -1;
      if (l < 1) continue;
      for (let i = o; i < o + n; i++) {
        let m0 = 1e9,
          m1 = -1e9,
          a = 1e9,
          b = -1e9,
          top = -1e9;
        for (let k = i * 9; k < i * 9 + 9; k += 3) {
          let X = s[k] / 50 - w[0],
            Z = s[k + 2] / 50 - w[1],
            m = X * ux + Z * uz,
            d = Z * ux - X * uz;
          m0 = Math.min(m0, m);
          m1 = Math.max(m1, m);
          a = Math.min(a, d);
          b = Math.max(b, d);
          top = Math.max(top, s[k + 1] / 50);
        }
        if (b - a < 0.3 && a > -0.3 && b < 0.95 && m1 > 0.5 && m0 < l - 0.5 && top > w[4] + 4)
          D = Math.max(D, b);
      }
      let q = Math.max(0, D + (w[10] && w[10] != h[0] ? 0.04 : 0));
      w[0] -= uz * q;
      w[2] -= uz * q;
      w[1] += ux * q;
      w[3] += ux * q;
    }
    // Fachwerk im Giebel und Rundbogen im Erdgeschoss
    for (let q of walls) {
      let [w, h] = q,
        o = HOUSES[own(q)];
      if (!o || !(o.bogen || o.kind == 'timber') || (!w[7] && !w[8])) continue;
      let { l, rot, H, pt } = frameOf(w),
        add = (k, m, y, d, a, b, c, col, tilt) => put(k, ...pt(m, y, d), rot, a, b, c, col, tilt);
      if (o.kind == 'timber' && w[6] - w[5] > 1.6 && l > 4) {
        let top = topOf(w, h),
          e = w[5] - w[4];
        for (let y = e + 1.5; y < w[6] - w[4] - 0.6; y += 1.5) {
          let a = null,
            b = null;
          for (let m = -l / 2; m <= l / 2; m += 0.15)
            if (top(m) - w[4] > y + 0.1) {
              a ??= m;
              b = m;
            }
          if (b - a > 0.6) add('part', (a + b) / 2, y, 0.1, b - a, 0.17, 0.1, o.beam);
        }
        for (let m = -l / 2 + 1; m < l / 2 - 0.5; m += l / Math.round(l / 1.25)) {
          let t = top(m) - w[4] - 0.15;
          if (t > e + 0.5) add('part', m, (e + t) / 2, 0.09, 0.15, t - e, 0.08, o.beam);
        }
      }
      if (o.bogen && w[7] && !w[8] && l > 3) {
        let [n, c] = o.bogen,
          k = Math.min(n, Math.floor(l / 2)),
          s = l / k,
          gh = o.shop === false ? Math.min(3.5, H * 0.36) : Math.min(4.3, H * 0.4) - 0.95,
          a = Math.min(s * 0.62, gh * 0.56, 1.9);
        for (let i = 0; i < k; i++) {
          let m = (i + 0.5) * s - l / 2,
            y = gh * 0.46;
          add('arch', m, y, 0.3, a, (gh * 0.86) / 1.9, 1, 0xaab2b8);
          add('ring', m, y, 0.14, a * 1.02, (gh * 0.86) / 1.88, 1.4, c);
          add('part', m, y, 0.33, 0.06, gh * 0.8, 0.04, 0x4a4238);
          add('part', m, y + 0.2, 0.33, a * 0.96, 0.06, 0.04, 0x4a4238);
        }
      }
    }
    // Ecktürme: Körper, Fenster und Dach in einer gemeinsamen Form
    let P = [],
      N = [],
      K = [];
    const shape = (g, x, y, z, c) => {
      g = g.index ? g.toNonIndexed() : g;
      let p = g.attributes.position,
        n = g.attributes.normal,
        C3 = new T.Color(c);
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        K.push(C3.r, C3.g, C3.b);
      }
    };
    const ROOFS = {
      spitz: [
        [1.18, 0],
        [0.86, 0.13],
        [0.5, 0.42],
        [0.22, 0.74],
        [0.03, 1],
      ],
      zwiebel: [
        [1.15, 0],
        [0.98, 0.1],
        [0.97, 0.24],
        [0.78, 0.4],
        [0.42, 0.52],
        [0.16, 0.62],
        [0.1, 0.74],
        [0.02, 1],
      ],
      laterne: [
        [1.14, 0],
        [1.06, 0.12],
        [0.98, 0.26],
        [0.72, 0.38],
        [0.5, 0.42],
        [0.5, 0.6],
        [0.62, 0.62],
        [0.52, 0.74],
        [0.2, 0.82],
        [0.03, 0.86],
        [0.02, 1],
      ],
    };
    const tower = (
      [x, z],
      {
        R = 1.3,
        n = 20,
        lo,
        hi,
        body,
        trim,
        beam,
        sash = 0xffffff,
        roof = 'spitz',
        rc,
        rh,
        storeys = 2,
        out,
        w = 0.62,
        turn = 0,
      },
    ) => {
      let flat = (g) => (n < 13 ? ((g = g.toNonIndexed()), g.computeVertexNormals(), g) : g),
        cyl = (a, b, h, y, c) => {
          let g = new T.CylinderGeometry(a, b, h, n, 1);
          g.rotateY(turn);
          shape(flat(g), x, y, z, c);
        };
      cyl(R, R, hi - lo, (lo + hi) / 2, body);
      cyl(R * 1.07, R * 0.72, 0.55, lo - 0.27, trim);
      cyl(R * 0.72, R * 0.22, 0.7, lo - 0.9, trim);
      cyl(R * 1.1, R * 1.1, 0.22, hi, trim);
      let L = new T.LatheGeometry(
        ROOFS[roof].map(([a, b]) => new T.Vector2(a * R, b * rh)),
        n,
      );
      L.rotateY(turn);
      shape(flat(L), x, hi + 0.1, z, rc);
      shape(new T.SphereGeometry(0.13, 8, 6), x, hi + rh + 0.1, z, 0xcfa23a);
      shape(new T.CylinderGeometry(0.025, 0.025, 0.9, 5), x, hi + rh + 0.5, z, 0x3a3a36);
      let f = (hi - lo) / storeys,
        A = n < 13 ? n : 8,
        r = n < 13 ? R * cos(PI / n) : R;
      for (let i = 0; i < storeys; i++) {
        if (i) cyl(R * 1.05, R * 1.05, 0.14, lo + i * f, trim);
        for (let k = 0; k < A; k++) {
          let a = turn + ((k + 0.5) * 2 * PI) / A;
          if (sin(a) * out[0] + cos(a) * out[1] < 0.05) continue;
          let W = Math.min(w, 2 * r * sin(PI / A) * 0.72),
            y = lo + (i + 0.54) * f,
            q = [x + (r + 0.03) * sin(a), y, z + (r + 0.03) * cos(a), a, W, Math.min(1.45, f * 0.56), 1];
          put('pane', ...q);
          put('frame', ...q, trim);
          put('sash', ...q, sash);
          put('frameFar', ...q, trim);
        }
      }
      if (beam)
        for (let k = 0; k < n; k++) {
          let a = turn + (k * 2 * PI) / n;
          if (n < 13 && sin(a) * out[0] + cos(a) * out[1] > -0.2)
            put(
              'part',
              x + (R - 0.02) * sin(a),
              (lo + hi) / 2,
              z + (R - 0.02) * cos(a),
              a,
              0.14,
              hi - lo,
              0.1,
              beam,
            );
        }
    };
    const dir = (x, z) => {
      let l = hypot(x, z);
      return [x / l, z / l];
    };
    for (let c of [
      [-135.4, -28.2],
      [-130.3, -20.2],
    ])
      tower(c, {
        R: 1.45,
        lo: 4.4,
        hi: 17.6,
        body: 0xe6dfd0,
        trim: 0xa59f90,
        roof: 'spitz',
        rc: 0x84968a,
        rh: 3.8,
        storeys: 4,
        out: dir(-0.86, c[1] < -25 ? -0.5 : 0.5),
      }); // Hinterlauben 12
    tower([-86.3, 180.8], {
      R: 1.4,
      n: 12,
      lo: 8.5,
      hi: 13,
      body: 0xf1f0ee,
      trim: 0x9aa0aa,
      beam: 0x9aa0aa,
      rc: 0x74a590,
      rh: 4.2,
      storeys: 1,
      out: dir(0.8, -0.6),
      w: 0.5,
    }); // Gallusstrasse 26
    tower([-98.6, 199.2], {
      R: 1.55,
      n: 8,
      lo: 13.2,
      hi: 19.4,
      body: 0xe3e5e2,
      trim: 0xb0b6b4,
      beam: 0xb0b6b4,
      rc: 0x96685c,
      rh: 5,
      storeys: 2,
      out: dir(0.6, 0.8),
    }); // Gallusstrasse 28
    for (let c of [
      [-78.4, 133.7],
      [-83.2, 136.2],
    ])
      tower(c, {
        R: 1.3,
        n: 8,
        lo: 10.4,
        hi: 16.9,
        body: 0xe9e6d8,
        trim: 0x2c5f80,
        beam: 0x2c5f80,
        sash: 0xe3cf86,
        rc: 0x86ab96,
        rh: 3.4,
        storeys: 2,
        out: c[0] > -80 ? dir(0.95, 0.3) : dir(-0.4, 0.9),
      }); // Gallusstrasse 20
    tower([-112.5, 120.3], {
      R: 1.75,
      n: 8,
      lo: 7.4,
      hi: 17.2,
      body: 0xf0efeb,
      trim: 0x4d555a,
      beam: 0x4d555a,
      sash: 0x6a4a40,
      roof: 'zwiebel',
      rc: 0x5f666b,
      rh: 3.8,
      storeys: 3,
      out: dir(-0.95, -0.25),
    }); // Bankgasse 7
    tower([-95.7, 148.6], {
      R: 1.5,
      n: 8,
      lo: 8.4,
      hi: 18.4,
      body: 0xf1efe9,
      trim: 0xa9a89f,
      sash: 0xa59d84,
      roof: 'zwiebel',
      rc: 0x4f5458,
      rh: 3.8,
      storeys: 3,
      out: dir(-0.5, 0.86),
    }); // Bankgasse 9
    tower([-165, 58.5], {
      R: 3.1,
      n: 8,
      lo: 6.4,
      hi: 22.8,
      body: 0xc4ac90,
      trim: 0xb09678,
      roof: 'laterne',
      rc: 0x7fa48e,
      rh: 9.5,
      storeys: 4,
      out: dir(-0.5, 0.86),
      w: 1.1,
    }); // Haus zur Waage
    {
      let g = new T.LatheGeometry(
        ROOFS.zwiebel.map(([a, b]) => new T.Vector2(a * 2.5, b * 6)),
        12,
      );
      shape(g, -191.6, 28.7, 97.9, 0x4a5154);
    } // Multertor-Ecke
    const window2 = (pt, rot, m, y, w, h, d, stone = 0xa9a89f, sash = 0xa59d84) => {
      let q = [...pt(m, y, d), rot, w, h, 1];
      put('pane', ...q);
      put('frame', ...q, stone);
      put('sash', ...q, sash);
      put('frameFar', ...q, stone);
    };
    // Treppengiebel an der Bankgasse 9 mit Ziegelabdeckung und drei Vordächern
    {
      let w = wall('131849442', -91.8, 146.2)[0],
        { rot, pt } = frameOf(w),
        c = 1.3,
        L = 12,
        e = 12.2,
        add = (m, y, d, a, b, t, col) => put('part', ...pt(m + c, y, d), rot, a, b, t, col);
      for (let i = 0; i < 7; i++) {
        let W = L * (1 - i / 7) - 0.4,
          y = e + i;
        add(0, y + 0.5, 0.12, W, 1, 0.5, 0xf4f2ec);
        for (let s of [-1, 1]) add(s * (W / 2 - 0.42), y + 1.06, 0.2, 0.95, 0.16, 0.72, 0xb4583a);
      }
      for (let [y, a] of [
        [7.1, L],
        [e - 0.2, L],
        [e + 3, 6.4],
      ])
        for (let k = 0; k < 3; k++) add(0, y + 0.2 - k * 0.16, 0.45 + k * 0.28, a + 0.3, 0.17, 0.5, 0xb4583a);
      for (let j of [-1, 0, 1]) window2(pt, rot, j * 2.1 + c, e + 1.6, 1.1, 1.5, 0.14);
      window2(pt, rot, c, e + 4.6, 0.8, 1.1, 0.14);
    }
    // Zum Pelikan: goldener Vogel auf dem Erkerdach, zwei Tragfiguren
    {
      let w = wall('396666842', -72, 46)[0],
        { l, rot, H, pt } = frameOf(w),
        m = -0.02 * l,
        gh = Math.min(4.3, H * 0.4),
        n = Math.max(1, Math.round((H - gh) / 3.15)),
        fh = (H - gh - 0.35) / n,
        t = gh + fh * 2 + 0.8,
        G = 0xe0a92e,
        add = (k, a, y, d, ww, h, c, col, tilt) => put(k, ...pt(m + a, y, d), rot, ww, h, c, col, tilt);
      add('part', 0, t + 0.25, 0.55, 0.5, 0.14, 0.4, G);
      add('part', 0, t + 0.62, 0.55, 0.3, 0.62, 0.3, G);
      for (let s of [-1, 1])
        for (let i = 0; i < 3; i++)
          add('part', s * (0.34 + i * 0.16), t + 0.72 + i * 0.13, 0.5, 0.3, 0.5 - i * 0.07, 0.1, G, -s * 0.5);
      add('part', 0.05, t + 1.04, 0.62, 0.14, 0.34, 0.14, G);
      add('part', 0.14, t + 1.16, 0.74, 0.24, 0.08, 0.08, G);
      for (let s of [-1, 1]) {
        let a = s * 1.05,
          c = 0x737e86;
        add('part', a, gh - 0.25, 0.55, 0.34, 0.5, 0.5, c);
        add('part', a, gh - 0.75, 0.42, 0.3, 0.66, 0.36, c);
        add('part', a, gh - 0.33, 0.68, 0.2, 0.24, 0.22, 0x87929a);
        add('part', a + s * 0.16, gh - 0.42, 0.55, 0.12, 0.6, 0.14, c, s * 0.5);
        add('part', a, gh - 1.3, 0.3, 0.24, 0.6, 0.26, c);
        add('part', a, gh - 1.7, 0.24, 0.3, 0.24, 0.3, c);
      }
    }
    // Chocolaterie: Glasfront im niedrigen Anbau
    for (let [x, z] of [
      [-77, 126.1],
      [-77.6, 129.9],
      [-78.3, 131.5],
      [-78.5, 135.3],
    ]) {
      let q = wall('131849443', x, z);
      if (!q) continue;
      let w = q[0],
        { l, rot, H, pt } = frameOf(w),
        a = Math.max(1, Math.round(l / 1.7)),
        s = l / a;
      w[7] = 0;
      w[9] = '';
      quad(
        shopGlasses[2],
        pt(-l / 2, 0.35, 0.16),
        pt(l / 2, 0.35, 0.16),
        pt(l / 2, 2.55, 0.16),
        pt(-l / 2, 2.55, 0.16),
        l / 3,
        1,
      );
      for (let i = 0; i <= a; i++)
        put('part', ...pt(i * s - l / 2, 1.4, 0.2), rot, 0.09, 2.4, 0.12, 0x2f2b28);
      put('part', ...pt(0, 2.95, 0.3), rot, l + 0.1, 0.75, 0.6, 0xdcd8cc);
      put('part', ...pt(0, 0.2, 0.18), rot, l, 0.35, 0.14, 0x8a877e);
      if (l > 5) {
        let S2 = signMat('Chocolaterie Kölbener', '#dcd8cc', '#4a2a1a'),
          W = Math.min(4.4, l * 0.8);
        quad(
          S2,
          pt(-W / 2, 2.68, 0.62),
          pt(W / 2, 2.68, 0.62),
          pt(W / 2, 3.22, 0.62),
          pt(-W / 2, 3.22, 0.62),
          1,
          1,
        );
      }
    }
    // Eigene Motive für Erkerfelder
    const field = (name, bg, ink, draw) =>
      (motif[name + bg + ink] = placed(
        tex(256, 96, (g, f) => {
          f(0, 0, 256, 96, bg);
          draw(g, f, (X, Y, r, c) => {
            g.fillStyle = c;
            g.beginPath();
            g.arc(X, Y, r, 0, 7);
            g.fill();
          });
        }),
      ));
    field('pelikan', '#66717a', '#9aa5ac', (g, f, o) => {
      for (let j = 0; j < 3; j++) {
        let X = 46 + j * 82;
        f(X - 36, 10, 72, 76, '#4f5a62');
        f(X - 32, 14, 64, 68, '#7b868e');
        for (let i = 0; i < 16; i++) {
          let a = i * 2.4,
            r = i * 1.7;
          o(X + r * cos(a), 48 + r * sin(a), 6, i % 2 ? '#a9b3b9' : '#5c6770');
        }
        o(X, 46, 11, '#b9c2c7');
      }
      for (let X of [5, 87, 169, 251]) {
        f(X - 5, 8, 10, 80, '#a3adb3');
        o(X, 20, 8, '#c2cace');
      }
    });
    field('ananas', '#2c4a46', '#4f8a68', (g, f, o) => {
      for (let j = 0; j < 2; j++) {
        let X = 66 + j * 124;
        g.lineWidth = 5;
        g.strokeStyle = '#8a2a2c';
        g.strokeRect(X - 56, 8, 112, 80);
        for (let i = 0; i < 9; i++) {
          let a = i * 0.7;
          g.fillStyle = i % 2 ? '#5f9a72' : '#3f7a6a';
          g.beginPath();
          g.ellipse(X + 34 * cos(a), 48 + 24 * sin(a), 15, 7, a, 0, 7);
          g.fill();
        }
        for (let i = -2; i < 3; i++) {
          o(X + i * 13, 50 + (i % 2) * 9, 9, '#d9a33c');
          o(X + i * 13, 48 + (i % 2) * 9, 4, '#f0c76a');
        }
      }
    });
    field('rosette', '#eceae2', '#9c3a3a', (g, f, o) => {
      for (let X of [66, 190]) {
        g.strokeStyle = '#858a80';
        g.lineWidth = 5;
        g.strokeRect(X - 50, 10, 100, 76);
        g.strokeStyle = '#7d8a92';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(X, 48, 38, 26, 0, 0, 7);
        g.stroke();
        o(X, 48, 12, '#9c3a3a');
        o(X, 48, 5, '#e6c98a');
      }
    });
    field('schrift', '#d9cdb2', '#5a3a32', (g, f) => {
      g.strokeStyle = '#8c6a4c';
      g.lineWidth = 4;
      g.strokeRect(6, 8, 244, 80);
      g.fillStyle = '#4a3a30';
      g.font = 'italic bold 31px Georgia';
      g.textAlign = 'center';
      g.fillText('Zu den vier Winden', 128, 58, 226);
    });
    // Schriftzüge an den Hauswänden, alle auf einem Blatt
    const WORDS = [
      ['Wirtschaft zur Alten Post', '#2b2b2b'],
      ['Zur Wahrheit', '#5a3a34'],
      ['Zum Strauss', '#3b3b38'],
      ['GASTHOF SCHWANEN', '#4b2a30'],
      ['RESTAURANT KLOSTERHOF', '#5a2e36'],
      ['Buchhandlung zur Rose', '#85857f'],
      ['AM GALLUSPLATZ', '#f0d9c9'],
      ['GLORIA STAR', '#8b8d80'],
    ];
    const clear = (map) => {
      let m = new T.MeshStandardMaterial({ map, roughness: 0.9, transparent: true, alphaTest: 0.25 });
      m.userData.placed = true;
      return m;
    };
    const ink = clear(
      tex(1024, 512, (g) => {
        g.clearRect(0, 0, 1024, 512);
        g.textAlign = 'center';
        WORDS.forEach(([t, c], i) => {
          g.fillStyle = c;
          g.font = (t == t.toUpperCase() ? 'bold 44px ' : 'italic bold 50px ') + 'Georgia';
          g.fillText(t, 512, i * 64 + 48, 1000);
        });
      }),
    );
    const word = (i, id, x, z, m, y, W) => {
      let q = wall(id, x, z);
      if (!q) return;
      let { pt } = frameOf(q[0]),
        h = W / 16,
        v = 1 - i / 8,
        u = v - 1 / 8,
        A = pt(m - W / 2, y - h / 2, 0.1),
        B = pt(m + W / 2, y - h / 2, 0.1),
        D = pt(m + W / 2, y + h / 2, 0.1),
        E = pt(m - W / 2, y + h / 2, 0.1);
      tri(ink, A, B, D, [0, u, 1, u, 1, v]);
      tri(ink, A, D, E, [0, u, 1, v, 0, v]);
    };
    word(0, '396666848', -28, 38.5, 0, 3.05, 7);
    word(1, '242791355', -102, 232.8, -1, 7.2, 6);
    word(2, '2426963062', -115.5, 217, 0.6, 6.6, 6);
    word(3, '242696322', -112, 204.2, 0, 3.6, 9);
    word(4, '2426963162', -102.9, 149.5, 0, 7, 7);
    word(5, '131849436', -87.4, 107.7, 3, 3.9, 9);
    word(6, '242696312', -91.8, 176, 0, 3.8, 8);
    word(7, '242696294', -85.6, 195, 0, 3.6, 6);
    // Haus zum Greif: eigenes Wandbild mit Figuren in Erdfarben
    {
      let w = wall('242696315', -97, 159.2)[0],
        { l, H, pt } = frameOf(w),
        pic = clear(
          tex(512, 384, (g, f) => {
            g.clearRect(0, 0, 512, 384);
            g.fillStyle = '#dfa777';
            g.beginPath();
            g.moveTo(20, 60);
            g.bezierCurveTo(60, 0, 220, 10, 330, 20);
            g.bezierCurveTo(400, 30, 380, 110, 470, 120);
            g.bezierCurveTo(520, 180, 500, 340, 440, 350);
            g.bezierCurveTo(330, 390, 210, 370, 205, 290);
            g.bezierCurveTo(210, 200, 100, 200, 50, 150);
            g.fill();
            let blob = (x, y, a, b, r, c) => {
              g.fillStyle = c;
              g.beginPath();
              g.ellipse(x, y, a, b, r, 0, 7);
              g.fill();
            };
            for (let i = 0; i < 26; i++)
              blob(
                90 + ((i * 67) % 370),
                40 + ((i * 43) % 290),
                34,
                14,
                i,
                ['#e9c39a44', '#c9875a44', '#f0d9b844'][i % 3],
              );
            blob(80, 70, 46, 20, -0.5, '#efe6cf');
            blob(120, 100, 30, 13, -0.3, '#8d9a5c');
            blob(330, 70, 24, 40, 0.3, '#b9744a');
            blob(300, 120, 44, 18, 0.2, '#c98a6a');
            for (let [x, y, c, d] of [
              [232, 190, '#c9a24e', '#8a5a34'],
              [290, 220, '#5f8a7c', '#e3c9a8'],
              [330, 235, '#b5664a', '#7c4a34'],
              [400, 210, '#a8705a', '#d9b08a'],
              [440, 240, '#8c5a4a', '#c99a74'],
            ]) {
              blob(x, y + 30, 20, 58, 0.05, c);
              blob(x + 9, y + 40, 8, 46, 0.1, d);
              blob(x, y - 36, 11, 13, 0, '#e6bd98');
            }
            blob(360, 318, 86, 15, -0.05, '#e9c4a0');
            blob(282, 312, 13, 12, 0, '#d9a884');
            blob(330, 330, 70, 10, 0, '#f0e6d3');
            g.strokeStyle = '#8a5a3a';
            g.lineWidth = 4;
            for (let x of [420, 466]) {
              g.beginPath();
              g.moveTo(x, 140);
              g.lineTo(x - 8, 330);
              g.stroke();
            }
          }),
        );
      tri(
        pic,
        ...[
          [-0.04, 0.5],
          [0.46, 0.5],
          [0.46, 0.93],
        ].map(([a, y]) => pt(a * l, y * H, 0.075)),
        [0, 0, 1, 0, 1, 1],
      );
      tri(
        pic,
        ...[
          [-0.04, 0.5],
          [0.46, 0.93],
          [-0.04, 0.93],
        ].map(([a, y]) => pt(a * l, y * H, 0.075)),
        [0, 0, 1, 1, 0, 1],
      );
    }
    let g = new T.BufferGeometry();
    for (let [k, a] of [
      ['position', P],
      ['normal', N],
      ['color', K],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    let towers = mesh(g, painted);
    towers.receiveShadow = true;
    // Oberer Graben: diese Wände zeichnet graben.js von Hand
    measured.graben = {};
    for (let h of measured.houses) {
      let id = h[0],
        mine = (w) =>
          !w[10] &&
          ([
            '117856059',
            '117856083',
            '1344773920',
            '1344773919',
            '1344773918',
            '1285',
            '1066',
            '117856053',
          ].includes(id) ||
            (id == '290512538' && w[0] < -198));
      for (let w of h[6]) if (mine(w)) (measured.graben[id] ||= []).push(w);
      h[6] = h[6].filter((w) => !mine(w));
    }
  }
}
