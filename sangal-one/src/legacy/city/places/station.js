// SANGAL ONE · Bahnhof St. Gallen und Umgebung von Hand: Aufnahmegebäude, Ankunftshalle, Perrons, Züge, Bahnhofplatz, Hauptpost, Rathaus, Fachhochschule, Lokremise
import * as T from 'three';
import { game } from '../../core/state.js';
import { PI, atan2, cos, cube, grain, hypot, mat, quad, rand, sin, tex, tri } from '../../core/renderer.js';
import { KIT, dice, flatColor, plasterTex, put, shopGlasses } from '../facades.js';
import {
  GROUND_COLORS,
  QUARTER_HOUSES,
  collect,
  landmark,
  paintGround,
  plantTile,
} from '../district-build.js';
import { DETAIL } from '../../core/quality/levels.js';
import { tileHeight } from '../districts.js';

export function setup() {
  {
    // Achsen: s entlang der Gleise nach Nordosten, n quer dazu zu den Gleisen hin, Nullpunkt an der Ostecke des Aufnahmegebäudes
    const OX = -519,
      OZ = 127,
      TX = 0.648,
      TZ = -0.762,
      NX = -0.762,
      NZ = -0.648,
      AX = atan2(0.762, 0.648);
    const W = (s, n) => [OX + s * TX + n * NX, OZ + s * TZ + n * NZ],
      SN = (x, z) => [(x - OX) * TX + (z - OZ) * TZ, (x - OX) * NX + (z - OZ) * NZ];
    // Öffnungen der Unterführungen [x1,z1,x2,z2,Breite]: dort steht nichts
    const OPEN = [
      [-582.3, 48.8, -583, 47.9, 2.5],
      [-585.4, 49.6, -580.7, 55.7, 2.5],
      [-580.2, 88.7, -597.9, 108.9, 2.6],
      [-571.1, 100.4, -586.5, 118.5, 2.6],
      [-568.4, 120.3, -581.8, 136, 2.6],
      [-535.4, 109.5, -550.8, 127.5, 2.6],
      [-548.5, 97.3, -553.8, 103.4, 2.6],
      [-535.6, 82.2, -529.2, 74.6, 2.6],
      [-517.4, 110.4, -510.9, 115.9, 9.4],
      [-686.1, 159.9, -688.9, 155.3, 2.8],
      [-660.8, 182, -656.3, 176.9, 2.6],
      [-649.8, 192.6, -645.8, 187.8, 2.6],
      [-638.7, 202.2, -634.7, 197.4, 2.6],
      [-625.4, 215.3, -621.2, 210.5, 2.6],
      [-651.3, 216.8, -654.8, 220.8, 2.6],
      [-705, 201.4, -724.7, 224.3, 2.8],
    ];
    const blocked = (x, z, r = 0.4) =>
      OPEN.some(([a, b, c, d, w]) => {
        let l = hypot(c - a, d - b),
          u = (c - a) / l,
          v = (d - b) / l,
          k = (x - a) * u + (z - b) * v,
          q = Math.abs((z - b) * u - (x - a) * v);
        return k > -r - 0.2 && k < l + 3.2 + r && q < w / 2 + 0.2 + r;
      });

    // ---- Material und Formen ----
    const flat = (g) => {
        g = g.toNonIndexed();
        g.computeVertexNormals();
        return g;
      },
      outline = (p) => {
        let s = new T.Shape();
        p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
        return s;
      };
    const gable = () => {
      let p = [
          [-1.35, 0],
          [-1.5, 0.9],
          [-1.15, 1.1],
          [-1.2, 1.9],
          [-0.8, 2.3],
          [-0.72, 3],
          [-0.35, 3.35],
          [0, 3.9],
        ],
        s = outline([
          ...p,
          ...p
            .slice(0, -1)
            .reverse()
            .map(([x, y]) => [-x, y]),
        ]);
      return new T.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
    };
    Object.assign(KIT, {
      stBox: [cube, flatColor],
      stCyl: [new T.CylinderGeometry(0.5, 0.5, 1, 10), flatColor],
      stPyr: [flat(new T.CylinderGeometry(0, 0.7071, 1, 4).rotateY(PI / 4)), flatColor],
      stBall: [new T.SphereGeometry(0.5, 10, 7), flatColor],
      stGable: [gable(), flatColor],
      stDorm: [
        (() => {
          let p = [
            [-0.85, 0],
            [0.85, 0],
          ];
          for (let i = 0; i <= 8; i++) p.push([0.85 * cos((i * PI) / 8), 0.75 + 0.8 * sin((i * PI) / 8)]);
          return new T.ExtrudeGeometry(outline(p), { depth: 2.4, bevelEnabled: false });
        })(),
        flatColor,
      ],
      stOct: [flat(new T.CylinderGeometry(0.5, 0.5, 1, 8)), flatColor],
      stFlare: [flat(new T.CylinderGeometry(0.5, 0.36, 1, 8)), flatColor],
      stTent: [flat(new T.CylinderGeometry(0.03, 0.5, 1, 8)), flatColor],
      stRing: [new T.TorusGeometry(0.5, 0.09, 6, 20), flatColor],
      stArch: [
        (() => {
          let p = [
            [-0.5, 1],
            [-0.5, 0],
          ];
          for (let i = 0; i <= 10; i++) {
            let a = PI - (i * PI) / 10;
            p.push([0.46 * cos(a), 0.86 * sin(a)]);
          }
          p.push([0.5, 0], [0.5, 1]);
          return new T.ExtrudeGeometry(outline(p), { depth: 1, bevelEnabled: false });
        })(),
        flatColor,
      ],
    });
    // Quader mit feinen Fugen und leichten Farbunterschieden
    const masonry = (rows, joint, k) =>
      tex(512, 512, (g, f) => {
        f(0, 0, 512, 512, '#ececea');
        let h = 512 / rows;
        for (let y = 0; y < rows; y++)
          for (let X = -(y % 2) * 64; X < 512; X += 128) {
            let v = (231 + rand() * 16) | 0;
            f(X, y * h, 128, h, `rgb(${v},${v - 3},${v - 9})`);
            f(X, y * h, 1.5, h, joint);
          }
        for (let y = 0; y < rows; y++) f(0, y * h, 512, 1.5, joint);
        for (let i = 0; i < 26; i++) {
          let X = rand() * 512,
            Y = rand() * 512,
            r = 40 + rand() * 90,
            l = g.createRadialGradient(X, Y, 0, X, Y, r);
          l.addColorStop(0, '#6f675a14');
          l.addColorStop(1, '#6f675a00');
          f(X - r, Y - r, 2 * r, 2 * r, l);
        }
        grain(g, k);
      });
    const ashlar = mat(masonry(8, '#8a817066', 18), 0xc5bcaa),
      trimStone = mat(plasterTex(24), 0xc2b9a6),
      postStone = mat(masonry(8, '#6d655899', 30), 0x9d9b93),
      rough = mat(plasterTex(70), 0xaba089),
      lead = mat(plasterTex(26), 0x5b5751),
      bronze = mat(
        tex(128, 256, (g, f) => {
          f(0, 0, 128, 256, '#837a62');
          for (let i = 0; i < 70; i++)
            f(
              rand() * 128,
              0,
              1 + rand() * 5,
              256,
              ['#4a5a52', '#857a5c', '#3f4640', '#728078'][i % 4] + '66',
            );
          grain(g, 40);
        }),
      ),
      patina = mat(plasterTex(30), 0x74827a),
      remiseWall = mat(plasterTex(70), 0x80776a),
      shingle = tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, '#8a8a8a');
        for (let y = 0; y < 16; y++)
          for (let X = -1; X < 16; X++) {
            let v = (196 + rand() * 52) | 0;
            f(X * 16 + (y % 2) * 8, y * 16, 15, 15, `rgb(${v},${v - 2},${v - 5})`);
          }
        grain(g, 30);
      }),
      slate = mat(shingle, 0x7e6659),
      greyRoof = mat(shingle, 0x857e76),
      flatGrey = mat(plasterTex(30), 0x8c8b87),
      postRoof = mat(shingle, 0x7f766d),
      darkPodium = new T.MeshStandardMaterial({
        side: T.DoubleSide,
        roughness: 0.25,
        metalness: 0.1,
        map: tex(512, 256, (g, f) => {
          let l = g.createLinearGradient(0, 0, 0, 256);
          l.addColorStop(0, '#5f7d9c');
          l.addColorStop(0.4, '#8a98a0');
          l.addColorStop(0.62, '#4a4a3c');
          l.addColorStop(1, '#1b2023');
          f(0, 0, 512, 256, l);
          for (let i = 0; i < 24; i++) {
            g.fillStyle = ['#2b3c48', '#8fa6b8', '#a08a58', '#31402c'][i % 4] + '66';
            f(rand() * 512, 30 + rand() * 130, 20 + rand() * 60, 20 + rand() * 50, g.fillStyle);
          }
          for (let y of [0, 62, 124, 186]) f(0, y, 512, 9, '#14181b');
          for (let i = 0; i < 16; i++) (f(i * 32, 0, 4, 256, '#14181b'), f(i * 32 + 4, 0, 2, 256, '#7f8d98'));
        }),
      });
    // Rathaus: dunkles Glasraster mit Spiegelung von Himmel und Rosenberg
    const townGlass = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.22,
      metalness: 0.1,
      map: tex(512, 1024, (g, f) => {
        let l = g.createLinearGradient(0, 0, 0, 1024);
        [
          ['#86a8cc', 0],
          ['#5f86b4', 0.3],
          ['#a9bfd2', 0.44],
          ['#40566a', 0.58],
          ['#26382f', 0.68],
          ['#1d2a26', 1],
        ].forEach(([c, k]) => l.addColorStop(k, c));
        f(0, 0, 512, 1024, l);
        for (let i = 0; i < 26; i++) {
          let X = rand() * 512,
            Y = 150 + rand() * 330,
            r = 30 + rand() * 70,
            k = g.createRadialGradient(X, Y, 0, X, Y, r);
          k.addColorStop(0, '#ffffff3c');
          k.addColorStop(1, '#ffffff00');
          f(X - r, Y - r, 2 * r, 2 * r, k);
        }
        for (let i = 0; i < 60; i++) {
          g.fillStyle = ['#3c5a30', '#2c4428', '#4e6a3a', '#8a7558'][i % 4] + 'aa';
          g.beginPath();
          g.ellipse(rand() * 512, 640 + rand() * 200, 12 + rand() * 26, 10 + rand() * 18, 0, 0, 7);
          g.fill();
        }
        for (let j = 0; j < 16; j++)
          for (let i = 0; i < 13; i++)
            f(i * 39.4, j * 64, 39.4, 64, rand() < 0.5 ? '#00000018' : '#ffffff0d');
        for (let j = 0; j < 16; j++) {
          f(0, j * 64, 512, 5, '#171c22');
          f(0, j * 64 + 44, 512, 2, '#1b2229');
        }
        for (let i = 0; i <= 13; i++)
          (f(i * 39.4 - 3, 0, 5, 1024, '#12161b'), f(i * 39.4 + 2, 0, 2, 1024, '#8795a3'));
      }),
    });
    // Fachhochschule: helles Raster mit quadratischen Fenstern
    const gridWall = mat(
      tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, '#cfc5b1');
        grain(g, 14);
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            let X = i * 128 + 22,
              Y = j * 128 + 24;
            f(X - 7, Y - 7, 98, 98, '#b5a98f');
            let l = g.createLinearGradient(X, Y, X + 84, Y + 84);
            l.addColorStop(0, '#8ba0aa');
            l.addColorStop(0.5, (i + j) % 2 ? '#4c5a61' : '#c0a566');
            l.addColorStop(1, '#323c42');
            f(X, Y, 84, 84, l);
            f(X + 54, Y, 4, 84, '#8d7c58');
            f(X, Y, 84, 5, '#6d6350');
          }
      }),
    );
    // Mattes Glas der Ankunftshalle
    const iceGlass = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.3,
      emissive: 0x9fc0bd,
      emissiveIntensity: 0.16,
      map: tex(256, 256, (g, f) => {
        let l = g.createLinearGradient(0, 0, 0, 256);
        l.addColorStop(0, '#dbe9e9');
        l.addColorStop(1, '#b6cccd');
        f(0, 0, 256, 256, l);
        for (let y = 0; y < 256; y += 5) f(0, y, 256, 1, '#ffffff3a');
        f(0, 0, 256, 5, '#f0f8f6');
        f(0, 0, 5, 256, '#f0f8f6');
        f(6, 0, 4, 256, '#86a5a3');
        f(0, 6, 256, 4, '#86a5a3');
      }),
    });
    const clearGlass = new T.MeshStandardMaterial({
      color: 0xc4dadb,
      transparent: true,
      opacity: 0.38,
      roughness: 0.15,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const roofGlass = mat(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#dbe3e1');
          grain(g, 8);
          f(0, 0, 8, 128, '#b3bbbb');
          f(64, 0, 4, 128, '#c3caca');
        }),
      ),
      hallRoof = mat(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#64645c');
          for (let i = 0; i < 128; i += 8) {
            f(i, 0, 3, 128, '#5d5c55');
            f(i + 3, 0, 1, 128, '#918f85');
          }
          grain(g, 22);
        }),
      ),
      sky2 = mat(
        tex(64, 64, (g, f) => {
          f(0, 0, 64, 64, '#dfe8ea');
          f(0, 0, 5, 64, '#6d6a63');
          f(0, 0, 64, 3, '#8a8d8b');
        }),
      );
    // Eigene runde Uhr: weisses Blatt, schwarze Zeiger
    const dial = (bg, ink, rim) => {
      let m = mat(
        tex(256, 256, (g, f) => {
          let now = new Date(),
            h = (now.getHours() % 12) + now.getMinutes() / 60,
            k = now.getMinutes();
          g.clearRect(0, 0, 256, 256);
          g.translate(128, 128);
          for (let [r, c] of [
            [126, rim],
            [114, bg],
          ]) {
            g.fillStyle = c;
            g.beginPath();
            g.arc(0, 0, r, 0, 7);
            g.fill();
          }
          for (let i = 0; i < 12; i++) {
            f(-5, -106, i % 3 ? 6 : 10, i % 3 ? 18 : 28, ink);
            g.rotate(PI / 6);
          }
          for (let [a, l, w] of [
            [(h * PI) / 6, 64, 13],
            [(k * PI) / 30, 96, 9],
          ]) {
            g.save();
            g.rotate(a);
            f(-w / 2, -l, w, l + 18, ink);
            g.restore();
          }
        }),
      );
      m.alphaTest = 0.5;
      return m;
    };
    const clockWhite = dial('#f6f5f0', '#17191b', '#2b2e31'),
      clockGable = dial('#a7adb0', '#1f2a3a', '#47505c'),
      clockStone = dial('#87847b', '#22211f', '#d3c9b4');
    const board = (text, bg, fg, font = 'bold 64px Arial', w = 512) =>
      mat(
        tex(w, 96, (g, f) => {
          f(0, 0, w, 96, bg);
          g.fillStyle = fg;
          g.font = font;
          g.textAlign = 'center';
          g.fillText(text, w / 2, 71, w - 24);
        }),
      );
    const letter = (text, c, font) => {
      let m = mat(
        tex(1024, 96, (g) => {
          g.clearRect(0, 0, 1024, 96);
          g.fillStyle = c;
          g.font = font;
          g.textAlign = 'center';
          g.fillText(text, 512, 72, 1010);
        }),
      );
      m.alphaTest = 0.4;
      return m;
    };
    const hallLetters = letter('ST. GALLEN', '#e9ead9', 'bold 92px Georgia'),
      departures = board('', '#10151a', '#fff'),
      trackNo = mat(
        tex(1024, 128, (g, f) => {
          f(0, 0, 1024, 128, '#1b4fa0');
          g.fillStyle = '#fff';
          g.textAlign = 'center';
          for (let i = 0; i < 8; i++) {
            g.font = 'bold 22px Arial';
            g.fillText('Gleis', i * 128 + 64, 30);
            g.font = 'bold 84px Arial';
            g.fillText(i + 1, i * 128 + 64, 106);
          }
        }),
      ),
      nameBoard = board('St. Gallen', '#1d3f7c', '#ffffff'),
      goldLetters = letter('GAIS · APPENZELL', '#d2ab4e', 'bold 76px Georgia'),
      postLetters = letter('POST', '#4a4338', 'bold 80px Georgia'),
      remiseLetters = letter('LOKREMISE', '#3b3f42', 'bold 84px Arial');
    departures.map = tex(512, 128, (g, f) => {
      f(0, 0, 512, 128, '#10151a');
      g.font = 'bold 27px Arial';
      [
        ['IC', '16.25', 'Winterthur  Zürich HB'],
        ['S2', '16.32', 'Rorschach  St. Margrethen'],
        ['RE', '16.37', 'Herisau  Wattwil'],
      ].forEach(([a, b, c], i) => {
        f(8, 10 + i * 39, 48, 30, i % 2 ? '#2c62b8' : '#c3202a');
        g.fillStyle = '#fff';
        g.fillText(a, i ? 14 : 18, 35 + i * 39);
        g.fillText(b, 70, 35 + i * 39);
        g.fillText(c, 160, 35 + i * 39, 340);
      });
    });
    const poster = mat(
      tex(512, 256, (g, f) => {
        f(0, 0, 512, 256, '#f4f1e8');
        f(0, 0, 256, 70, '#2f6f8f');
        g.fillStyle = '#e8b64c';
        g.beginPath();
        g.arc(190, 110, 46, 0, 7);
        g.fill();
        g.fillStyle = '#4f7f58';
        g.beginPath();
        g.moveTo(0, 190);
        g.quadraticCurveTo(80, 90, 150, 170);
        g.quadraticCurveTo(200, 120, 256, 180);
        g.lineTo(256, 256);
        g.lineTo(0, 256);
        g.fill();
        g.fillStyle = '#fff';
        g.font = 'bold 34px Georgia';
        g.fillText('Bodensee', 40, 48);
        f(256, 0, 256, 40, '#c3202a');
        g.font = 'bold 24px Arial';
        g.fillText('Fahrplan', 270, 29);
        for (let i = 0; i < 17; i++) {
          f(268, 52 + i * 11.5, 20, 6, '#33383b');
          for (let j = 0; j < 9; j++) if (rand() < 0.8) f(296 + j * 23, 52 + i * 11.5, 16, 5, '#70767a');
        }
      }),
    );
    const rot0 = atan2(262.2 - 255.3, 11.7);
    // Binäre Uhr: Kreise Stunden, Kreuze Minuten, Quadrate Sekunden
    const binCanvas = document.createElement('canvas');
    binCanvas.width = 512;
    binCanvas.height = 256;
    const binTex = new T.CanvasTexture(binCanvas),
      binMat = new T.MeshBasicMaterial({
        map: binTex,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      });
    binTex.colorSpace = T.SRGBColorSpace;
    function binary() {
      let g = binCanvas.getContext('2d'),
        d = new Date();
      g.clearRect(0, 0, 512, 256);
      g.lineWidth = 10;
      [d.getHours(), d.getMinutes(), d.getSeconds()].forEach((v, j) => {
        for (let i = 0; i < 6; i++) {
          if (!j && !i) continue;
          let X = 48 + i * 83,
            Y = 44 + j * 84,
            on = (v >> (5 - i)) & 1;
          g.strokeStyle = on ? '#2f6bff' : '#6f9fb880';
          g.beginPath();
          if (j == 0) g.arc(X, Y, 25, 0, 7);
          else if (j == 1) {
            g.moveTo(X - 22, Y - 24);
            g.lineTo(X + 22, Y + 24);
            g.moveTo(X + 22, Y - 24);
            g.lineTo(X - 22, Y + 24);
          } else g.rect(X - 24, Y - 24, 48, 48);
          g.stroke();
        }
      });
      binTex.needsUpdate = true;
    }
    binary();
    setInterval(() => {
      if (!document.hidden && hypot(game.x - OX, game.z - OZ) < 160) binary();
    }, 1000);
    // Züge: Seiten mit Fenstern und Türen
    const carSide = (body, band, stripe, door) => {
      let m = mat(
        tex(1024, 128, (g, f) => {
          f(0, 0, 1024, 128, body);
          f(0, 104, 1024, 24, '#4a4d50');
          f(0, 26, 1024, 48, band);
          if (stripe) f(0, 12, 1024, 8, stripe);
          for (let i = 0; i < 13; i++) {
            let l = g.createLinearGradient(0, 26, 0, 74);
            l.addColorStop(0, '#71838f');
            l.addColorStop(0.5, '#2b363d');
            l.addColorStop(1, '#1c2429');
            f(18 + i * 77, 30, 70, 40, l);
          }
          for (let X of [170, 760]) {
            f(X, 16, 88, 92, '#3a3d40');
            f(X + 3, 18, 40, 88, door);
            f(X + 45, 18, 40, 88, door);
            f(X + 10, 28, 26, 46, '#26313a');
            f(X + 52, 28, 26, 46, '#26313a');
          }
        }),
      );
      m.roughness = 0.4;
      return m;
    };
    const carNose = (body, low) =>
      mat(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, body);
          g.fillStyle = '#161c21';
          g.beginPath();
          g.moveTo(14, 14);
          g.lineTo(114, 14);
          g.lineTo(108, 84);
          g.quadraticCurveTo(64, 96, 20, 84);
          g.fill();
          f(30, 18, 68, 9, '#ffb648');
          f(0, 112, 128, 16, low);
          for (let X of [16, 94]) {
            f(X, 94, 18, 9, '#fff6dc');
          }
          f(60, 4, 8, 6, '#fff6dc');
        }),
      );
    const STOCK = {
      fern: {
        side: carSide('#f1f1ee', '#23282c', '#c3202a', '#c3202a'),
        nose: carNose('#f1f1ee', '#c3202a'),
        roof: mat(null, 0x9b9fa2),
      },
      regio: {
        e: 1,
        side: carSide('#b8743a', '#1b1e21', '#d63a26', '#c9cccb'),
        nose: carNose('#b8743a', '#d63a26'),
        roof: mat(null, 0xa86c3c),
      },
      berg: {
        e: 0.7,
        side: carSide('#dc3a2e', '#1f2327', '#f2c61f', '#e4e6e4'),
        nose: carNose('#dc3a2e', '#15181a'),
        roof: mat(null, 0xb3b6b8),
      },
    };
    STOCK.bus = {
      e: 0.35,
      nose: carNose('#f0f0ee', '#c8202a'),
      roof: mat(null, 0xe4e5e3),
      side: mat(
        tex(1024, 128, (g, f) => {
          f(0, 0, 1024, 128, '#f0f0ee');
          f(0, 0, 1024, 14, '#c8202a');
          f(0, 16, 1024, 56, '#171c20');
          f(0, 104, 1024, 24, '#c8202a');
          for (let i = 0; i < 10; i++) {
            let l = g.createLinearGradient(0, 18, 0, 70);
            l.addColorStop(0, '#66767f');
            l.addColorStop(1, '#1f282d');
            f(8 + i * 102, 20, 92, 48, l);
          }
          for (let X of [120, 520, 830]) {
            f(X, 16, 84, 102, '#20262a');
            f(X + 4, 20, 36, 94, '#55656d');
            f(X + 44, 20, 36, 94, '#55656d');
          }
          g.fillStyle = '#1a1c1e';
          for (let X of [290, 740]) {
            g.beginPath();
            g.arc(X, 122, 34, PI, 0);
            g.fill();
          }
        }),
      ),
    };

    // ---- Werkzeuge ----
    let t, mine, gy, rods, fine;
    const box3 = (x, y, z, rot, w, h, d, c, kind = 'stBox') => {
      if (mine(x, z)) put(kind, x, gy(x, z) + y, z, rot, w, h, d, c);
    };
    // Quader im Gleisraster, y ist die Mitte über dem Boden
    const at = (s, n, y, w, h, d, c, kind) => {
      let [x, z] = W(s, n);
      box3(x, y, z, AX, w, h, d, c, kind);
    };
    const post = (s, n, h, c, r = 0.16, lo = 0) => {
      let [x, z] = W(s, n);
      if (!mine(x, z) || blocked(x, z, r)) return false;
      put('stBox', x, gy(x, z) + (h + lo) / 2, z, AX, r * 2, h - lo, r * 2, c);
      t.trunks.push([x, z, r + 0.1]);
      return true;
    };
    const rod = (a, b, r, c) => {
      if (mine((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) rods.push([a, b, r, c]);
    };
    function flushRods(group) {
      if (!rods.length) return;
      let o = new T.InstancedMesh(cube, flatColor, rods.length),
        O = new T.Object3D(),
        c = new T.Color(),
        p = new T.Vector3(),
        q = new T.Vector3(),
        X = new T.Vector3(1, 0, 0);
      rods.forEach(([a, b, r, k], i) => {
        p.set(...a);
        q.set(...b);
        O.position.copy(p).add(q).multiplyScalar(0.5);
        q.sub(p);
        let l = q.length();
        O.quaternion.setFromUnitVectors(X, q.normalize());
        O.scale.set(l, r, r);
        O.updateMatrix();
        o.setMatrixAt(i, O.matrix);
        o.setColorAt(i, c.set(k));
      });
      o.computeBoundingSphere();
      group.add(o);
    }
    // Dach- und Wanddreiecke der Vermessung mit eigenem Material zeichnen; su, sv Kachelmass in Metern
    function shell(id, wall, tile, flatM, uv = (l, y) => [l / 4, y / 4]) {
      let i = 0,
        w = 0,
        s = t.shapes;
      for (let h of t.houses) w += h.r;
      for (let h of t.houses) {
        if (h.id == id)
          for (let [a, n, up] of [
            [i, h.r, 1],
            [w, h.w, 0],
          ])
            for (let k = a; k < a + n; k++) {
              let p = [0, 3, 6].map((j) => [
                  t.cx + s[k * 9 + j] / 50,
                  s[k * 9 + j + 1] / 50,
                  t.cz + s[k * 9 + j + 2] / 50,
                ]),
                [A, B, C] = p,
                e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
                f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
                N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
                l = hypot(...N),
                m = hypot(N[0], N[2]);
              if (l < 1e-4) continue;
              let level = Math.abs(N[1]) / l > 0.96,
                M = up
                  ? typeof tile == 'function'
                    ? tile(p, level)
                    : level
                      ? flatM
                      : tile
                  : typeof wall == 'function'
                    ? wall(p)
                    : wall,
                ux = m ? -N[2] / m : 1,
                uz = m ? N[0] / m : 0;
              tri(
                M,
                A,
                B,
                C,
                p.flatMap((q) => {
                  let u = q[0] * ux + q[2] * uz;
                  return up ? [u / 2.4, level ? (q[0] * uz - q[2] * ux) / 2.4 : q[1] / 2] : uv(u, q[1], p);
                }),
              );
            }
        i += h.r;
        w += h.w;
      }
    }
    const wallsOf = (id) =>
      t.houses
        .filter((h) => h.id == id)
        .flatMap((h) => h.p)
        .map((w) => {
          let [x, z, u, v] = w.map((q, k) => q / 100 + (k % 2 ? t.cz : t.cx));
          return {
            x,
            z,
            u,
            v,
            l: hypot(u - x, v - z),
            base: w[4] / 100,
            eave: w[5] / 100,
            f: w[7],
            rot: atan2(z - v, u - x),
          };
        });
    // Wandebene: m nach rechts, y Höhe absolut, d nach aussen; snap legt Teile auf die vermessene Wand
    function plane(x, z, u, v, solid) {
      let l = hypot(u - x, v - z),
        rot = atan2(z - v, u - x),
        c = cos(rot),
        s = sin(rot),
        pt = (m, y, d = 0) => [(x + u) / 2 + m * c + d * s, y, (z + v) / 2 - m * s + d * c];
      let reach = (m, y) => {
        let best = -9,
          [px, , pz] = pt(m, 0);
        for (let w of solid || [])
          if (y > w.base && y < w.eave) {
            let a = w.x - px,
              b = w.z - pz,
              e = w.u - w.x,
              f = w.v - w.z,
              D = s * f - c * e;
            if (Math.abs(D) < 1e-6) continue;
            let d = (a * f - b * e) / D,
              k = (a * c - b * s) / -(e * c - f * s);
            if (k >= -0.01 && k <= 1.01 && d < 5) best = Math.max(best, d);
          }
        return best > -9 ? best : 0;
      };
      let F = {
        l,
        rot,
        pt,
        deep: (m, y, w = 0) => (solid ? Math.max(reach(m - w / 2, y), reach(m, y), reach(m + w / 2, y)) : 0),
        add: (k, m, y, d, w, h, e, col) => put(k, ...pt(m, y, d), rot, w, h, e, col),
        quad: (M, a, b, lo, hi, d, U = 1, V = 1) =>
          quad(M, pt(a, lo, d), pt(b, lo, d), pt(b, hi, d), pt(a, hi, d), U, V),
      };
      // Fenster mit Gewände; die Sprossen nur in der Nähe
      F.win = (m, y, w, h, stone, bars = 1, rows = 2, d) => {
        d ??= Math.max(F.deep(m, y - h * 0.4, w), F.deep(m, y, w), F.deep(m, y + h * 0.4, w)) + 0.03;
        F.add(rand2() < 0.4 ? 'curtain' : 'pane', m, y, d + 0.02, w, h, 1, 0xdde3e6);
        F.add('part', m, y + h / 2 + 0.11, d, w + 0.36, 0.2, 0.14, stone);
        F.add('part', m, y - h / 2 - 0.09, d, w + 0.4, 0.16, 0.26, stone);
        fine.push(() => {
          for (let e of [-1, 1]) F.add('trim', m + e * (w / 2 + 0.09), y, d, 0.18, h, 0.14, stone);
          for (let i = 0; i <= bars; i++)
            F.add('trim', m + (i / bars - 0.5) * (w - 0.06), y, d + 0.03, 0.06, h, 0.05, 0xf3f1ea);
          for (let j = 1; j < rows; j++)
            F.add('trim', m, y + (j / rows - 0.5) * h, d + 0.03, w, 0.05, 0.05, 0xf3f1ea);
        });
      };
      F.arch = (m, y, w, h, stone, d) => {
        d ??= Math.max(F.deep(m, y - h * 0.4, w), F.deep(m, y, w), F.deep(m, y + h * 0.4, w)) + 0.03;
        F.add('arch', m, y, d + 0.02, w, h / 1.9, 1, 0xcfd6da);
        fine.push(() => {
          F.add('ring', m, y, d - 0.02, w * 1.02, h / 1.88, 1, stone);
          for (let i = -1; i < 2; i++)
            F.add(
              'trim',
              m + i * w * 0.25,
              y - (i ? 0.1 * h : 0),
              d + 0.03,
              0.05,
              h * (i ? 0.78 : 0.98),
              0.05,
              0xf0ede4,
            );
          for (let j = 1; j < 4; j++)
            F.add('trim', m, y + h * (j * 0.2 - 0.5), d + 0.03, w * 0.98, 0.05, 0.05, 0xf0ede4);
        });
      };
      return F;
    }
    let rand2 = dice(9);
    // Ganze Fassade: Erdgeschoss mit Bogen- oder Rechteckfenstern, darüber Fenstergruppen
    function dress(w, o, solid) {
      let F = plane(w.x, w.z, w.u, w.v, solid);
      if (w.l < 2.2) return F;
      let lo = w.base + (o.sock || 0),
        hi = o.top || w.eave,
        q0 = solid ? undefined : 0.03,
        n = Math.max(1, Math.round((w.l - 0.8) / o.axis)),
        s = (w.l - 0.6) / n,
        gh = w.base < 1 && o.gh ? o.gh : 0,
        fl = Math.max(1, Math.round((hi - lo - gh - 0.6) / o.fh)),
        fh = (hi - lo - gh - 0.6) / fl;
      for (let j = 0; j < n; j++) {
        let m = (j + 0.5) * s - w.l / 2 + 0.3;
        if (gh) {
          if (o.arch)
            (F.arch(
              m,
              lo + gh * 0.5,
              Math.min(s * 0.66, o.arch),
              gh * 0.74,
              o.stone,
              q0 ??
                Math.max(
                  ...[-0.5, 0, 0.5].flatMap((k) =>
                    [0.15, 0.5, 0.85].map((h) => F.deep(m + k * o.arch, lo + gh * h, 1)),
                  ),
                ) + (o.push || 0.03),
            ),
              fine.push(() => {
                let d =
                  (q0 ??
                    Math.max(
                      F.deep(m, lo + gh * 0.2, 3),
                      F.deep(m, lo + gh * 0.5, 3),
                      F.deep(m, lo + gh * 0.85, 3),
                    )) + 0.02;
                F.add('part', m, lo + gh * 0.93, d, 0.5, 0.7, 0.35, o.stone);
              }));
          else F.win(m, lo + gh * 0.52, Math.min(s * 0.7, 2.4), gh * 0.56, o.stone, 3, 3, q0);
        }
        for (let i = 0; i < fl; i++) {
          let y = lo + gh + (i + 0.5) * fh + 0.1,
            g = o.group || 1,
            ww = Math.min(o.ww, (s * 0.8) / g - 0.16);
          for (let k = 0; k < g; k++)
            F.win(m + (k - (g - 1) / 2) * (ww + 0.2), y, ww, fh * 0.56, o.stone, 1, 2, q0);
        }
      }
      let D = 0;
      if (solid) for (let m = -0.45; m < 0.5; m += 0.1) D = Math.max(D, F.deep(m * w.l, lo + gh));
      if (gh) F.add('part', 0, lo + gh, 0.12 + D, w.l, 0.34, 0.3, o.stone);
      if (w.base < 1) F.add('part', 0, lo + 0.4, 0.06 + D, w.l, 1.1, 0.18, o.sockel || o.stone);
      F.add('part', 0, hi - 0.2, 0.35 + D, w.l + 0.3, 0.42, 0.9, o.stone);
      return F;
    }
    // Felder der Karte: gemalter Boden
    Object.assign(GROUND_COLORS, {
      asphalt: '#7d7a75',
      slab: '#b4b0a8',
      joint: '#96928a',
      perron: '#a29d94',
      bed: '#8a837a',
    });
    const strip = (s0, s1, n0, n1) => [W(s0, n0), W(s1, n0), W(s1, n1), W(s0, n1)];
    const PLAZA = [
      [-490, 161],
      [-456, 121],
      [-447, 108],
      [-440, 112],
      [-421, 152],
      [-430, 172],
      [-472, 153],
    ];
    const PAINT = [
      ['slab', strip(0, 32, -9.5, 22.6)],
      [
        'bed',
        [
          [-868, 292],
          [-806, 262],
          [-792, 286],
          [-856, 318],
        ],
      ],
      ['bed', strip(-215, 96, 22, 82)],
      [
        'asphalt',
        [
          [-622, 238],
          [-690, 322],
          [-640, 336],
          [-560, 292],
          [-400, 200],
          [-392, 172],
          [-436, 100],
          [-425, 66],
          [-416, 30],
          [-440, 40],
          [-500, 92],
          [-520, 110],
          [-600, 205],
        ],
      ],
      [
        'asphalt',
        [
          [-612, 216],
          [-584, 262],
          [-560, 276],
          [-540, 262],
          [-580, 232],
          [-556, 205],
          [-506, 178],
          [-470, 158],
          [-428, 178],
          [-404, 166],
          [-440, 104],
          [-430, 70],
          [-418, -6],
          [-430, -10],
          [-448, 40],
          [-462, 62],
          [-500, 92],
          [-522, 84],
          [-536, 112],
        ],
      ],
      ['slab', PLAZA],
      ['slab', strip(-122, 31.5, 0, -9.5)],
      ['slab', strip(-33, 58, -19, -27.4)],
      ['slab', strip(-21, 58, -34.4, -42)],
      ['perron', strip(-205, 31.5, 22.5, 31.3)],
      ['perron', strip(31.5, 110, 28.2, 31.3)],
      ['perron', strip(-205, 74, 38.9, 46.4)],
      ['perron', strip(-182, 42, 53.9, 61.3)],
      ['perron', strip(-182, 0, 68.7, 76.2)],
      ['perron', strip(-190, -146, -7.5, -11)],
    ];
    // Plattenfugen des Platzes: dünne Streifen, am Umriss abgeschnitten
    {
      let p = PLAZA.map(([x, z]) => SN(x, z)),
        cut = (k, v) => {
          let o = [];
          p.forEach((a, i) => {
            let b = p[(i + 1) % p.length];
            if (a[k] > v != b[k] > v) o.push(a[1 - k] + ((b[1 - k] - a[1 - k]) * (v - a[k])) / (b[k] - a[k]));
          });
          return o.sort((a, b) => a - b);
        };
      for (let n = -80; n < 0; n += 1.1) {
        let c = cut(1, n);
        for (let i = 0; i + 1 < c.length; i += 2) PAINT.push(['joint', strip(c[i], c[i + 1], n, n + 0.07)]);
      }
      for (let s = -60; s < 80; s += 2.2) {
        let c = cut(0, s);
        for (let i = 0; i + 1 < c.length; i += 2) PAINT.push(['joint', strip(s, s + 0.07, c[i], c[i + 1])]);
      }
    }
    // Bäume, die in den Gleisen oder unter den Dächern stünden
    const noTree = (x, z) => {
      let [s, n] = SN(x, z);
      return (
        (s > -210 && s < 125 && n > 16 && n < 83) ||
        (s > -125 && s < 36 && n > -12.5 && n < 30) ||
        (s > -30 && s < 62 && n < -17 && n > -29.5) ||
        (s > -23 && s < 56 && n < -34 && n > -42) ||
        blocked(x, z, 1) ||
        (s < -125 && s > -200 && n > -16 && n < 0)
      );
    };
    function prepare() {
      t.areas.push(
        ...PAINT.map(([k, p]) => [k, [p.flatMap(([x, z]) => [(x - t.cx) * 100, (z - t.cz) * 100])]]),
      );
      t.coarse.dispose();
      t.groundMat.map = t.coarse = paintGround(t, 256);
      let keep = t.trees.map(([a, b]) => !noTree(t.cx + a / 100, t.cz + b / 100));
      if (keep.includes(false) && t.leaves) {
        for (let o of Object.values(t.leaves)) {
          o.removeFromParent();
          o.dispose();
        }
        t.leaves = null;
        t.trees = t.trees.filter((_, i) => keep[i]);
        t.trunks = t.trunks.filter((_, i) => keep[i]);
        plantTile(t);
      }
      for (let h of t.houses) {
        let o = QUARTER_HOUSES[h.id];
        if (o?.as) h.s = o.as;
      }
    }

    // ---- Aufnahmegebäude (1911 bis 1914) ----
    const STONE1 = 0xc2b9a6,
      DARKWOOD = 0x6a3f26;
    const oak = mat(
      tex(256, 384, (g, f) => {
        f(0, 0, 256, 384, '#7a4322');
        for (let i = 0; i < 90; i++)
          f(rand() * 256, 0, 1 + rand() * 2, 384, rand() < 0.5 ? '#5e311855' : '#9a5a3055');
        for (let e of [0, 128]) {
          f(e, 0, 5, 384, '#3d2112');
          g.strokeStyle = '#4f2a15';
          g.lineWidth = 5;
          g.strokeRect(e + 16, 18, 98, 222);
          g.strokeRect(e + 16, 256, 98, 104);
          g.fillStyle = '#1f2a30';
          g.beginPath();
          g.ellipse(e + 65, 126, 30, 74, 0, 0, 7);
          g.fill();
          g.strokeStyle = '#a8682f';
          g.lineWidth = 6;
          g.stroke();
          g.strokeStyle = '#14181a';
          g.lineWidth = 3;
          for (let k = -1; k < 2; k++) {
            g.beginPath();
            g.moveTo(e + 65 + k * 14, 60);
            g.quadraticCurveTo(e + 65 - k * 16, 126, e + 65 + k * 14, 192);
            g.stroke();
          }
          f(e + 56, 300, 18, 16, '#b98a3c');
        }
      }),
    );
    function mainBuilding() {
      const id = '100157121';
      shell(
        id,
        ashlar,
        (p, level) => {
          let y = p.map((q) => q[1]),
            hi = Math.max(...y),
            lo = Math.min(...y);
          return level
            ? flatGrey
            : lo > 20.5 && hi < 25.2 && p.every((q) => SN(q[0], q[2])[0] > -55)
              ? lead
              : slate;
        },
        flatGrey,
      );
      let w = wallsOf(id).filter((q) => q.l > 0.5);
      // Mittelbau: sechs gewölbte Achsen zwischen sieben gebündelten Säulen
      let col = [
          [-525, 133.8],
          [-527.5, 139.5],
          [-530.5, 144.3],
          [-533.5, 149],
          [-537.8, 152.8],
          [-541.8, 156.5],
          [-546.8, 159.5],
        ],
        path = [];
      let turn = (i) => {
        let [a, b] = col[Math.max(0, i - 1)],
          [c, d] = col[Math.min(6, i + 1)];
        return atan2(d - b, a - c);
      };
      col.forEach(([x, z], i) => {
        let r = turn(i),
          P = (m, y, d) => [x + m * cos(r) + d * sin(r), y, z - m * sin(r) + d * cos(r)];
        put('stCyl', ...P(0, 10.7, 0.5), 0, 1.6, 16.4, 1.6, STONE1);
        for (let e of [-1, 1]) put('stCyl', ...P(e * 0.92, 10.7, 0.22), 0, 0.95, 16.4, 0.95, STONE1);
        put('part', ...P(0, 1.1, 1.25), r, 2.6, 3, 2.5, 0xa39a86);
        put('part', ...P(0, 2.7, 1.35), r, 2.75, 0.25, 2.6, STONE1);
        put('part', ...P(0, 17.6, 1.12), r, 0.42, 0.9, 0.4, 0xb5a88c);
      });
      for (let i = 0; i < 6; i++) {
        let [u, v] = col[i],
          [a, b] = col[i + 1],
          F = plane(a, b, u, v, w),
          L = F.l,
          d = F.deep(0, 8, 2.6) + 0.03;
        // Hohe Blendnische, grosses Sprossenfenster, Bogenfenster, oben ein Fensterpaar
        F.win(0, 7.5, 2.5, 5, STONE1, 5, 8, d);
        F.add('part', 0, 10.45, d, 2.9, 0.75, 0.22, 0xb5a88c);
        F.arch(0, 12.3, 2.5, 2.9, STONE1, d);
        fine.push(() => {
          F.add('ring', 0, 9.7, d - 0.02, 2.85, 10.2 / 1.9, 2.4, STONE1);
        });
        for (let s of [-0.82, 0.82]) F.win(s, 16.7, 1.15, 1.95, STONE1, 2, 3, d);
        // Portal mit Vordach
        F.quad(oak, -1, 1, 0.3, 3.3, d + 0.14);
        for (let e of [-1, 1])
          (F.add('part', e * 1.35, 1.9, d + 0.15, 0.6, 3.6, 0.35, STONE1),
            F.add('part', e * 1.5, 3.8, d + 0.55, 0.3, 0.6, 1.1, STONE1));
        F.add('part', 0, 3.6, d + 0.12, 2.2, 0.5, 0.3, STONE1);
        F.add('stBox', 0, 4.25, d + 0.8, 3.9, 0.26, 1.7, 0x6f685c);
        F.add('stBox', 0, 4.45, d + 0.7, 3.3, 0.16, 1.4, 0x7c7568);
        for (let k = 0; k < 3; k++)
          F.add(
            'stBox',
            0,
            0.05 + k * 0.09 - 0.1,
            d + 2.9 - k * 0.5,
            L + 1.9 - k * 0.2,
            0.2,
            3.2 - k * 0.5,
            0xa59c8a,
          );
        // Verlauf der Wand für die geschwungenen Gesimse: gewölbte Achse, Ausbuchtung an der Säule
        for (let k = 0; k <= 16; k++) {
          let m = (k / 16 - 0.5) * L,
            c = L / 2 - Math.abs(m),
            e =
              c < 1.25
                ? 0.25 + 0.95 * cos(((c / 1.25) * PI) / 2)
                : d + 0.25 + 0.75 * cos((m / (L - 2.5)) * PI),
            g = turn(i + 1) + ((turn(i) - turn(i + 1)) * k) / 16,
            [X, , Z] = F.pt(m, 0, Math.max(d + 0.15, e));
          path[i * 17 + 16 - k] = [X, Z, sin(g), cos(g)];
        }
        F.add('stGable', 0, 20.2, d - 0.1, 1.4, 1.2, 1, STONE1);
        let y = 22.5;
        F.add('stRing', 0, y, d + 0.45, 1.95, 1.95, 1, 0x8f8a80);
        for (let e of [-1, 1])
          (F.add('stBall', e * 1.75, 20.8, d + 0.2, 0.9, 1.1, 0.5, STONE1),
            F.add('stBall', e * 1.3, 22.9, d + 0.2, 0.5, 0.7, 0.5, STONE1));
        F.add('stBall', 0, 24.9, d + 0.2, 0.55, 0.8, 0.5, STONE1);
        quad(
          clockGable,
          F.pt(-0.85, y - 0.85, d + 0.43),
          F.pt(0.85, y - 0.85, d + 0.43),
          F.pt(0.85, y + 0.85, d + 0.43),
          F.pt(-0.85, y + 0.85, d + 0.43),
          1,
          1,
        );
      }
      let line = path.slice().reverse(),
        sweep = (prof, M) => {
          for (let i = 1; i < line.length; i++)
            for (let j = 1; j < prof.length; j++) {
              let P = (p, [d, y]) => [p[0] + p[2] * d, y, p[1] + p[3] * d],
                [a, b] = [line[i - 1], line[i]];
              quad(M, P(a, prof[j - 1]), P(b, prof[j - 1]), P(b, prof[j]), P(a, prof[j]), 0.2, 0.2);
            }
        };
      sweep(
        [
          [-0.3, 14.8],
          [0.12, 14.85],
          [0.2, 15.1],
          [-0.3, 15.25],
        ],
        trimStone,
      );
      sweep(
        [
          [-0.6, 18.1],
          [0.1, 18.2],
          [0.16, 18.75],
          [0.5, 18.85],
          [0.85, 19.2],
          [0.95, 19.55],
          [-1.6, 19.8],
        ],
        trimStone,
      );
      sweep(
        [
          [-0.1, 20.95],
          [0.35, 20.95],
          [0.35, 21.25],
          [-0.1, 21.25],
        ],
        trimStone,
      );
      sweep(
        [
          [0.02, 19.6],
          [0.25, 19.75],
          [0.25, 20],
          [-0.1, 20],
        ],
        trimStone,
      );
      fine.push(() => {
        for (let i = 0; i < line.length; i++)
          if (i % 17 != 16) {
            let p = line[i];
            put('stCyl', p[0] + p[2] * 0.13, 20.5, p[1] + p[3] * 0.13, 0, 0.2, 1, 0.2, 0xa69c86);
          }
      });
      for (let i = 0; i < 7; i++) {
        let r = turn(i),
          [x, z] = col[i];
        put('stBox', x + 1.3 * sin(r), 20.6, z + 1.3 * cos(r), r, 0.95, 1.5, 0.7, STONE1);
        put('stBall', x + 1.3 * sin(r), 21.7, z + 1.3 * cos(r), 0, 0.6, 0.75, 0.6, STONE1);
      }
      // Eckrisalite: schmales hohes Fenster, darüber zwei Geschosse, Attika mit Halbrundfenster, runde Uhr und Schild
      [
        [-524.6, 132.9, -519.5, 126.9, -1],
        [-554.4, 165, -548.3, 160.8, 1],
      ].forEach(([a, b, c, e, k]) => {
        let F = plane(a, b, c, e, w),
          d = F.deep(0, 8, 3) + 0.03;
        F.win(0, 7.3, 2.5, 6.8, STONE1, 5, 10, d);
        F.win(0, 13, 2.5, 2.1, STONE1, 5, 3, d);
        for (let m of [-0.75, 0.75]) F.win(m, 16.3, 1.15, 1.7, STONE1, 2, 3, d);
        F.arch(0, 19.9, 2.6, 1.5, STONE1, F.deep(0, 19.6) + 0.03);
        F.add('part', 0, 18, d + 0.5, F.l + 1.3, 0.5, 1, STONE1);
        F.add('part', 0, 18.4, d + 0.75, F.l + 1.7, 0.3, 1.4, STONE1);
        F.add('part', 0, 15.05, d + 0.1, F.l, 0.3, 0.3, STONE1);
        F.add('part', 0, 4.1, d + 0.1, F.l, 0.3, 0.3, STONE1);
        F.add('part', 0, 0.9, d + 0.1, F.l, 2.8, 0.3, 0xaca18a);
        F.quad(ashlar, -F.l / 2, F.l / 2, -0.5, 2.3, d + 0.262, 1.6, 0.9);
        F.add('part', 0, 2.35, d + 0.14, F.l + 0.2, 0.22, 0.4, STONE1);
        let m = k * 3.1,
          D = F.deep(m, 11) + 0.7;
        F.quad(clockWhite, m - 0.85, m + 0.85, 10.1, 11.8, D);
        F.add('stCyl', m, 10.95, D - 0.12, 0.3, 0.3, 0.3, 0x2b2e31);
        F.quad(nameBoard, -1.5, 1.5, 11.1, 11.65, d + 0.3);
      });
      // Nordostseite, Stirnseite Südwest und Perronseite
      let o = { axis: 4.2, gh: 5, fh: 4.3, ww: 1.15, group: 2, stone: STONE1 };
      for (let q of w)
        if (q.l > 11 && q.base < 1 && q.eave < 19 && q.l < 70 && q.u - q.x != 0) {
          let front = sin(q.rot) * 0.762 + cos(q.rot) * 0.648 > 0.8;
          if (!front) dress(q, { ...o, top: q.eave });
        }
      for (let i of [0])
        for (let q of w)
          if (q.l > 4 && q.l < 10 && q.base < 1 && q.eave > 14 && q.x < -588)
            dress(q, { ...o, axis: 4, top: Math.min(q.eave, 17.9) });
      for (let q of w) if (q.l > 70) dress(q, { ...o, top: q.eave });
      // Langer Westflügel: Säulenhalle mit Terrasse, darüber zurückgesetzte Geschosse
      let low = w.find((q) => q.l > 50 && q.l < 60 && q.base < 1),
        up = w.find((q) => q.l > 50 && q.l < 60 && q.base > 5);
      if (low) {
        let F = plane(low.x, low.z, low.u, low.v),
          n = 10,
          s = low.l / n;
        for (let i = 0; i <= n; i++) {
          let m = i * s - low.l / 2;
          F.add('stCyl', m, 5.2, 0.75, 1.05, 10.4, 1.05, 0xbfb093);
          F.add('part', m, 0.3, 0.75, 1.3, 1.6, 0.66, 0xb3a589);
          F.add('part', m, 10.5, 0.75, 1.35, 0.5, 0.7, STONE1);
        }
        for (let i = 0; i < n; i++) {
          let m = (i + 0.5) * s - low.l / 2;
          if (i % 4 == 1) {
            F.quad(oak, m - 1, m + 1, 0, 3.1, 0.16);
            for (let e of [-1, 1]) F.add('part', m + e * 1.3, 1.6, 0.1, 0.5, 3.6, 0.4, STONE1);
            F.add('part', m, 3.6, 0.6, 3.6, 0.45, 1.4, STONE1);
            F.add('stBox', m, 0.02, 0.9, 3, 0.25, 1.4, 0xa39a86);
            F.win(m, 5, 2.3, 1.5, STONE1, 4, 2, 0.03);
          } else F.win(m, 3, 2.5, 4.6, STONE1, 4, 6, 0.03);
          F.win(m, 8.2, 2.7, 2, STONE1, 4, 2, 0.03);
        }
        F.add('part', 0, 11.2, 0.9, low.l + 0.6, 0.8, 1.9, STONE1);
        F.add('part', 0, 12.75, 1.2, low.l + 0.6, 0.2, 0.4, STONE1);
        for (let i = 0; i <= n; i++) F.add('part', i * s - low.l / 2, 12.1, 1.2, 0.6, 1.2, 0.45, STONE1);
        fine.push(() => {
          for (let i = 0; i < 64; i++)
            F.add('stCyl', (i / 63 - 0.5) * (low.l - 1), 12.1, 1.2, 0.24, 1.1, 0.24, STONE1);
        });
        F.quad(nameBoard, -2.2, 2.2, 6.1, 6.9, 0.7);
      }
      if (up) {
        let F = plane(up.x, up.z, up.u, up.v),
          n = 11,
          s = up.l / n;
        for (let i = 0; i < n; i++) {
          let m = (i + 0.5) * s - up.l / 2;
          for (let k of [-0.72, 0.72]) F.win(m + k, 14.9, 1.1, 2.1, STONE1, 2, 3, 0.03);
          F.add('stDorm', m, 18.9, -2.5, 1, 1, 1, 0x54504b);
          F.add('arch', m, 19.65, -0.08, 1.15, 0.72, 1, 0xdfe6e9);
          fine.push(() => {
            for (let k of [-0.2, 0.2]) F.add('trim', m + k, 19.6, -0.05, 0.06, 1.2, 0.05, 0xf0ede4);
            F.add('trim', m, 19.55, -0.05, 1.1, 0.06, 0.05, 0xf0ede4);
          });
        }
        F.add('part', 0, 17.8, 0.3, up.l, 0.45, 0.8, STONE1);
      }
      // Dachspitzen
      for (let [x, z] of [
        [-534, 127.8],
        [-554.6, 151.8],
      ]) {
        put('stCyl', x, 31.3, z, 0, 0.5, 1.6, 0.5, 0x6fa08c);
        put('stBall', x, 32.5, z, 0, 0.9, 0.9, 0.9, 0x6fa08c);
      }
    }

    // ---- Ankunftshalle: Glaskubus über der Haupttreppe, mit binärer Uhr ----
    function arrivalHall() {
      let s0 = 3.3,
        s1 = 24.5,
        n0 = -7.6,
        n1 = 12.6,
        lo = 4,
        hi = 14,
        P = (s, n, y) => {
          let [x, z] = W(s, n);
          return [x, y, z];
        },
        ds = s1 - s0,
        dn = n1 - n0;
      quad(iceGlass, P(s0, n0, lo), P(s1, n0, lo), P(s1, n0, hi), P(s0, n0, hi), 10, 6);
      quad(iceGlass, P(s1, n0, lo), P(s1, n1, lo), P(s1, n1, hi), P(s1, n0, hi), 7, 6);
      quad(iceGlass, P(s1, n1, lo), P(s0, n1, lo), P(s0, n1, hi), P(s1, n1, hi), 10, 6);
      quad(iceGlass, P(s0, n1, lo), P(s0, n0, lo), P(s0, n0, hi), P(s0, n1, hi), 7, 6);
      quad(
        flatGrey,
        P(s0, n0, hi - 0.3),
        P(s1, n0, hi - 0.3),
        P(s1, n1, hi - 0.3),
        P(s0, n1, hi - 0.3),
        9,
        6,
      );
      let mid = (s0 + s1) / 2,
        mn = (n0 + n1) / 2,
        [x, z] = W(mid, mn),
        slab = (y, h, e, c) => put('stBox', x, y, z, AX, ds + e, h, dn + e, c);
      slab(lo - 0.3, 0.5, 0.5, 0xb9c2c2);
      slab(lo - 0.75, 0.45, -0.6, 0x3b4043);
      quad(
        binMat,
        P(s0 + 4.6, n0 - 0.06, lo + 2.25),
        P(s0 + 16.1, n0 - 0.06, lo + 2.25),
        P(s0 + 16.1, n0 - 0.06, lo + 7.9),
        P(s0 + 4.6, n0 - 0.06, lo + 7.9),
        1,
        1,
      );
      quad(
        nameBoard,
        P(mid + 1, n0 + 0.2, hi + 0.3),
        P(mid + 6.1, n0 + 0.2, hi + 0.3),
        P(mid + 6.1, n0 + 0.2, hi + 1.2),
        P(mid + 1, n0 + 0.2, hi + 1.2),
        1,
        1,
      );
      for (let s of [1.4, 5.7]) put('stBox', ...P(mid + s, n0 + 0.4, hi + 0.4), AX, 0.12, 1, 0.12, 0x555b5e);
      // Leuchten an der Untersicht, Stützen, dunkler Liftkern
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++)
          put('stBox', ...P(s0 + 2.4 + i * 4.1, n0 + 2.5 + j * 5, lo - 0.99), AX, 1.6, 0.05, 0.25, 0xfff3d6);
      for (let [s, n] of [
        [5.6, -5.6],
        [14.6, -6],
        [21.6, -6],
        [5.6, 11.4],
        [22.6, 11.4],
        [22.6, 2],
      ]) {
        let [a, b] = W(s, n);
        put('stBox', a, lo / 2 - 0.5, b, AX, 0.5, lo + 1, 0.9, 0xaab2b3);
        t.trunks.push([a, b, 0.55]);
      }
      // Flaches Vordach bis zum Rathaus
      {
        let [a, b] = W(29.5, 1);
        put('stBox', a, lo - 0.25, b, AX, 10.5, 0.35, 13, 0xb9c2c2);
        put('stBox', a, lo - 0.45, b, AX, 10, 0.1, 12.5, 0x3b4043);
      }
      let [a, b] = W(21.8, 7.2);
      put('stBox', a, lo / 2 - 0.7, b, AX, 3.2, lo + 0.2, 7, 0x2c3236);
      solidBox(a, b, AX, 3.2, 7);
      // Billettautomaten, Plakatsäulen, Anzeigen
      for (let [s, n, c] of [
        [20.05, 6, 0x2b5da0],
        [20.05, 8.2, 0x2b5da0],
      ])
        at(s, n, 1, 0.35, 1.9, 0.9, c);
      for (let s of [2.2, 20.3]) {
        at(s, -6.3, 1.25, 1, 2.5, 0.35, 0x23282b);
      }
      for (let k of [-1, 1]) {
        let Q = (u, y) => {
          let [a, b] = W(21.8 + k * u, 3.68);
          return [a, y, b];
        };
        if (k < 0) quad(departures, Q(1.4, 1.3), Q(-1.4, 1.3), Q(-1.4, 2.3), Q(1.4, 2.3), 1, 1);
      }
    }
    const solidBox = (x, z, rot, w, d) => {
      let c = cos(rot),
        s = sin(rot),
        r = [];
      for (let [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        r.push(x + ((a * w) / 2) * c + ((b * d) / 2) * s, z - ((a * w) / 2) * s + ((b * d) / 2) * c);
      let X = [0, 2, 4, 6].map((i) => r[i]),
        Z = [1, 3, 5, 7].map((i) => r[i]);
      t.solids.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), new Float32Array(r)]);
    };

    // ---- Perrons, Hallendach, Fahrleitung ----
    const PLAT = [
      [-205, 110, 31.3, -1],
      [-205, 74, 38.9, 1],
      [-205, 74, 46.4, -1],
      [-182, 42, 53.9, 1],
      [-182, 42, 61.3, -1],
      [-182, 0, 68.7, 1],
      [-182, 0, 76.2, -1],
    ];
    function platforms() {
      for (let [s0, s1, n, k] of PLAT)
        for (let s = s0; s < s1; s += 4) {
          let e = Math.min(s + 4, s1),
            [x, z] = W((s + e) / 2, n);
          if (!mine(x, z)) continue;
          at((s + e) / 2, n + k * 0.2, 0.1, e - s + 0.03, 0.3, 0.42, 0xc9c4b8);
          let line = (d, w, c) => {
            let a = W(s, n + k * d),
              b = W(e, n + k * d),
              y = Math.max(gy(...a), gy(...b), gy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) + 0.045;
            put('stBox', (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, AX, e - s + 0.02, 0.03, w, c);
          };
          for (let d of [1.05, 1.19, 1.33, 1.47]) line(d, 0.07, 0xeceae2);
          if (s % 8 == 0 && (n < 32 || s > -50)) line(0.55, 0.1, 0xe8b92c);
        }
      // Ausstattung: Bänke, Tafeln, Uhren, Kübel
      for (let [n, a, b] of [
        [26.6, -118, 26],
        [42.6, -200, 66],
        [57.6, -178, 38],
        [72.4, -178, -4],
      ])
        for (let s = a, i = 0; s < b; s += 13, i++) {
          let [x, z] = W(s, n);
          if (!mine(x, z) || blocked(x, z, 1.6)) continue;
          if (i % 3 == 0) {
            at(s, n, 0.48, 2.4, 0.07, 0.5, 0x8d6840);
            at(s, n, 0.8, 2.4, 0.5, 0.06, 0x8d6840);
            for (let e of [-0.9, 0.9]) at(s + e, n, 0.24, 0.08, 0.45, 0.42, 0x4a5054);
            t.trunks.push([x, z, 0.5]);
          } else if (i % 3 == 1) {
            at(s, n, 1.5, 1.3, 1.5, 0.16, 0x27497f);
            at(s, n, 1.5, 1.15, 1.3, 0.18, 0xf2efe4);
            for (let e of [-0.6, 0.6]) at(s + e, n, 0.9, 0.08, 1.9, 0.08, 0x555b5e);
            t.trunks.push([x, z, 0.4]);
          } else {
            at(s, n, 0.5, 0.45, 0.95, 0.45, 0x565c60);
            t.trunks.push([x, z, 0.35]);
          }
        }
      let hang = (s, n, y) => {
        let [x, z] = W(s, n);
        if (!mine(x, z)) return;
        let Y = gy(x, z) + y;
        for (let k of [-1, 1]) {
          let P = (u, h) => {
            let [a, b] = W(s + k * u, n + k * 0.07);
            return [a, Y + h, b];
          };
          quad(nameBoard, P(1.7, -0.32), P(-1.7, -0.32), P(-1.7, 0.32), P(1.7, 0.32), 1, 1);
        }
        at(s, n, y, 3.5, 0.68, 0.1, 0x1d3f7c);
        for (let e of [-1.5, 1.5])
          rod(
            [W(s + e, n)[0], Y + 0.3, W(s + e, n)[1]],
            [W(s + e, n)[0], Y + 1.3, W(s + e, n)[1]],
            0.05,
            0x4a5054,
          );
      };
      let clockAt = (s, n, y) => {
        let [x, z] = W(s, n);
        if (!mine(x, z)) return;
        let Y = gy(x, z) + y;
        for (let k of [-1, 1]) {
          let P = (u, h) => {
            let [a, b] = W(s + k * 0.1, n + k * u);
            return [a, Y + h, b];
          };
          quad(clockWhite, P(0.5, -0.5), P(-0.5, -0.5), P(-0.5, 0.5), P(0.5, 0.5), 1, 1);
        }
        at(s, n, y, 0.16, 0.9, 0.9, 0x2b2e31);
        rod([x, Y + 0.4, z], [x, Y + 1.4, z], 0.06, 0x4a5054);
      };
      for (let s of [-112, -66, -14, 18]) {
        hang(s, 27, 4.1);
        hang(s - 8, 42.6, 4.4);
        hang(s - 3, 57.6, 4);
      }
      for (let s of [-95, -52, -12]) hang(s, 72.4, 3.5);
      for (let s of [-80, -30, 10]) {
        clockAt(s, 28, 3.9);
        clockAt(s, 42.6, 4.2);
        clockAt(s - 5, 58.4, 3.9);
      }
      // Flache Dächer: Perron 1 entlang des Gebäudes, Perron 4/5 und 6/7
      let roofing = (s0, s1, n0, n1, y0, y1, c) => {
        for (let s = s0; s < s1; s += 10) {
          let e = Math.min(s + 10, s1),
            [x, z] = W((s + e) / 2, (n0 + n1) / 2);
          if (!mine(x, z)) continue;
          let g = gy(x, z),
            P = (a, n, y) => {
              let [X, Z] = W(a, n);
              return [X, g + y, Z];
            };
          quad(hallRoof, P(s, n0, y0), P(e, n0, y0), P(e, n1, y1), P(s, n1, y1), 5, 3);
          quad(
            roofGlass,
            P(s, n0, y0 - 0.16),
            P(e, n0, y0 - 0.16),
            P(e, n1, y1 - 0.16),
            P(s, n1, y1 - 0.16),
            6,
            2,
          );
          for (let [n, y] of [
            [n0, y0],
            [n1, y1],
          ])
            put('stBox', ...P((s + e) / 2, n, y - 0.08), AX, e - s, 0.3, 0.14, c);
          fine.push(() => {
            for (let a = s + 2.5; a < e; a += 5) rod(P(a, n0, y0 - 0.3), P(a, n1, y1 - 0.3), 0.14, c);
          });
        }
      };
      roofing(-124, -3, 22.8, 30.4, 5.4, 4.9, 0x5d6a62);
      roofing(-3, 30, 20.5, 30.4, 5.2, 4.9, 0x5d6a62);
      roofing(-126, -4, 54.6, 62.2, 5.9, 4.7, 0x5d6a62);
      roofing(-150, -2, 69.2, 72.4, 4.7, 4.2, 0x6b7073);
      roofing(-150, -2, 72.4, 75.8, 4.2, 4.7, 0x6b7073);
      for (let s = -146; s < 0; s += 8) post(s, 74.3, 4.3, 0x6b7073, 0.11);
      for (let s = 2; s < 30; s += 7) post(s, 29.8, 4.8, 0x5d6a62, 0.12);
      // Grosse Halle von Perron 1 bis 4/5: grüne Bogenbinder, Holzdecke, Glasstreifen im First
      let A = 30,
        B = 55.3,
        s0 = -124,
        s1 = -3,
        N = 12,
        IRON = 0x6d7560,
        arc = (k) => {
          let a = (PI * k) / N;
          return [(A + B) / 2 - ((B - A) / 2) * cos(a), 5.5 + 6.9 * Math.pow(sin(a), 0.8)];
        };
      for (let s = s0, i = 0; s <= s1 + 0.1; s += 11, i++) {
        let e = Math.min(s + 11, s1),
          [x, z] = W(Math.min(s + 5.5, s1), 43),
          P = (a, k, up = 0) => {
            let [n, y] = arc(k),
              [X, Z] = W(a, n);
            return [X, 0.05 + y + up, Z];
          };
        if (mine(x, z) && e > s) {
          for (let k = 0; k < N; k++) {
            let light = k == 5 || k == 6;
            quad(light ? sky2 : hallRoof, P(s, k), P(e, k), P(e, k + 1), P(s, k + 1), light ? 9 : 6, 1);
          }
          fine.push(() => {
            for (let k = 1; k < N; k++) if (k != 6) rod(P(s, k, -0.18), P(e, k, -0.18), 0.1, IRON);
          });
        }
        for (let k = 0; k < N; k++)
          (rod(P(s, k, -0.25), P(s, k + 1, -0.25), 0.28, IRON),
            fine.push(
              () => rod(P(s, k, -0.75), P(s, k + 1, -0.75), 0.1, IRON),
              () => {
                let h = (P(s, k, -0.25)[1] + P(s, k + 1, -0.25)[1]) / 2,
                  [n] = arc(k),
                  [m] = arc(k + 1);
                rod(W3(s, (n + m) / 2, h), W3(s, (n + m) / 2, h - 0.5), 0.06, IRON);
              },
            ));
        rod(W3(s, A + 2.2, 8.1), W3(s, B - 2.2, 8.1), 0.09, IRON);
        for (let k of [4, 8]) {
          let [n, y] = arc(k);
          rod(W3(s, n, y - 0.3), W3(s, n, 8.1), 0.06, IRON);
        }
        for (let [n, k] of [
          [A, 1],
          [B, -1],
        ]) {
          let ok = post(s, n, 5.6, IRON, 0.19);
          if (ok) {
            at(s, n, 0.9, 0.56, 1.8, 0.56, IRON);
            at(s, n, 0.15, 0.8, 0.35, 0.8, 0x8c8b84);
          }
          rod(W3(s, n, 3.9), W3(s, n + k * 1.5, 6.9), 0.14, IRON);
          rod(W3(s, n, 3.9), W3(s, n - k * 1.6, 5.2), 0.12, IRON);
          for (let e of [-1, 1]) rod(W3(s, n, 4.2), W3(s + e * 1.5, n, 5.5), 0.1, IRON);
        }
      }
      for (let n of [A, B])
        for (let s = s0; s < s1; s += 11) rod(W3(s, n, 5.5), W3(Math.min(s + 11, s1), n, 5.5), 0.24, IRON);
      // Schriftzug an den offenen Hallenenden, von innen spiegelverkehrt zu sehen
      for (let [s, k] of [
        [s0, -1],
        [s1, 1],
      ]) {
        let [x, z] = W(s, 43);
        if (!mine(x, z)) continue;
        let P = (n, y) => W3(s + k * 0.25, 43 - k * n * -1, y);
        quad(
          hallLetters,
          W3(s + k * 0.25, 42.6 - k * -5.5, 8.3),
          W3(s + k * 0.25, 42.6 + k * -5.5, 8.3),
          W3(s + k * 0.25, 42.6 + k * -5.5, 9.7),
          W3(s + k * 0.25, 42.6 - k * -5.5, 9.7),
          1,
          1,
        );
        rod(W3(s, A + 1, 8.2), W3(s, B - 1, 8.2), 0.16, IRON);
      }
      // Gleisnummern und Abfahrtstafeln
      for (let [n, a, b] of [
        [30.6, 1, 1],
        [42.6, 2, 3],
        [57.6, 4, 5],
        [72.4, 6, 7],
      ])
        for (let s of [-116, -74, -34, -8]) {
          let [x, z] = W(s, n);
          if (!mine(x, z)) continue;
          let Y = gy(x, z) + 3.7,
            cell = (k, m, g) => {
              let P = (q, y) => {
                  let [X, Z] = W(s + g * 0.09, n - g * q);
                  return [X, y, Z];
                },
                u = (k - 1) / 8,
                v = k / 8;
              tri(trackNo, P(m - 0.45, Y - 0.45), P(m + 0.45, Y - 0.45), P(m + 0.45, Y + 0.45), [
                u,
                0,
                v,
                0,
                v,
                1,
              ]);
              tri(trackNo, P(m - 0.45, Y - 0.45), P(m + 0.45, Y + 0.45), P(m - 0.45, Y + 0.45), [
                u,
                0,
                v,
                1,
                u,
                1,
              ]);
            };
          for (let g of [-1, 1]) {
            if (a == b) cell(a, 0, g);
            else (cell(g > 0 ? b : a, -0.5, g), cell(g > 0 ? a : b, 0.5, g));
          }
          at(s, n, 3.7, 0.14, 0.94, a == b ? 0.94 : 1.94, 0x1d3f7c);
          rod([x, Y + 0.4, z], [x, Y + 1.1, z], 0.06, 0x4a5054);
          if (a > 1 || s == -34) {
            let [X, Z] = W(s - 6, n),
              h = gy(X, Z) + 3.5;
            for (let g of [-1, 1]) {
              let P = (q, y) => {
                let [u, v] = W(s - 6 + g * 0.13, n - g * q);
                return [u, h + y, v];
              };
              quad(departures, P(-1.3, -0.35), P(1.3, -0.35), P(1.3, 0.35), P(-1.3, 0.35), 1, 1);
            }
            at(s - 6, n, 3.5, 0.22, 0.8, 2.75, 0x23282c);
            rod([X, h + 0.4, Z], [X, h + 1.2, Z], 0.08, 0x4a5054);
          }
        }
    }
    const W3 = (s, n, y) => {
      let [x, z] = W(s, n);
      return [x, y + 0.05, z];
    };
    function overhead() {
      // Tragjoche über den Gleisen
      for (let [s, a, b] of [
        [-200, 30.2, 80.9],
        [-164, 30.2, 80.9],
        [-138, 30.2, 80.9],
        [14, 30.2, 66.5],
        [48, 30.2, 66],
        [84, 29.6, 63.5],
      ]) {
        if (![a, b].every((n) => post(s, n, 9, 0x737b7c, 0.2)))
          for (let n of [a, b]) at(s, n, 4.5, 0.34, 9, 0.34, 0x737b7c);
        let seg = Math.round((b - a) / 3);
        for (let i = 0; i < seg; i++) {
          let p = a + ((b - a) * i) / seg,
            q = a + ((b - a) * (i + 1)) / seg;
          rod(W3(s, p, 8.8), W3(s, q, 8.8), 0.1, 0x737b7c);
          rod(W3(s, p, 8), W3(s, q, 8), 0.1, 0x737b7c);
          rod(W3(s, p, i % 2 ? 8 : 8.8), W3(s, q, i % 2 ? 8.8 : 8), 0.06, 0x737b7c);
        }
        for (let n of [32.9, 37.3, 48, 52.3, 63, 67, 77.9])
          if (n < b) rod(W3(s, n, 8), W3(s, n, 5.9), 0.06, 0x3c4143);
      }
      for (let [, p] of t.rails)
        for (let i = 2; i < p.length; i += 2) {
          let a = [t.cx + p[i - 2] / 100, t.cz + p[i - 1] / 100],
            b = [t.cx + p[i] / 100, t.cz + p[i + 1] / 100],
            l = hypot(b[0] - a[0], b[1] - a[1]),
            n = Math.max(1, Math.round(l / 24)),
            [s, q] = SN((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
            main = q > 28 || s < -150;
          if (l < 1) continue;
          let on = (k, y) => {
            let X = a[0] + (b[0] - a[0]) * k,
              Z = a[1] + (b[1] - a[1]) * k;
            return [X, gy(X, Z) + y, Z];
          };
          for (let j = 0; j < n; j++) {
            rod(on(j / n, 5.45), on((j + 1) / n, 5.45), 0.022, 0x2e3234);
            if (main)
              (rod(on(j / n, 6.5), on((j + 1) / n, 6.5), 0.025, 0x2e3234),
                rod(on((j + 0.5) / n, 5.45), on((j + 0.5) / n, 6.5), 0.02, 0x2e3234));
          }
          // Schienen aus Stahl, nur ausserhalb der Strasse
          if (main)
            fine.push(() => {
              let m = Math.max(1, Math.round(l / 5)),
                u = (-(b[1] - a[1]) / l) * 0.74,
                v = ((b[0] - a[0]) / l) * 0.74;
              for (let j = 0; j < m; j++)
                for (let e of [-1, 1]) {
                  let P = (k) => {
                    let o = on(k, 0.1);
                    return [o[0] + e * u, o[1], o[2] + e * v];
                  };
                  rod(P(j / m), P((j + 1) / m), 0.13, 0x8d8479);
                }
            });
        }
    }

    // ---- Züge ----
    // Wagenkasten zwischen zwei Punkten, head/tail: Führerstand
    function railCar(a, b, kind, wide, tall, head, tail, pan) {
      let S = STOCK[kind],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        rot = atan2(a[1] - b[1], b[0] - a[0]),
        c = cos(rot),
        s = sin(rot),
        X = (a[0] + b[0]) / 2,
        Z = (a[1] + b[1]) / 2;
      solidBox(X, Z, rot, l, wide);
      if (!mine(X, Z)) return;
      let g = gy(X, Z) + 0.1,
        P = (m, y, d) => [X + m * c + d * s, g + y, Z - m * s + d * c],
        L = l / 2 - 0.12,
        h = wide / 2,
        e1 = head ? S.e || 1.5 : 0,
        e2 = tail ? S.e || 1.5 : 0,
        lo = 0.55,
        hi = tall - 0.75;
      for (let k of [-1, 1]) {
        let A = -L + (k > 0 ? 0 : 0);
        quad(
          S.side,
          ...(k > 0
            ? [P(-L, lo, h), P(L, lo, h), P(L - e1, hi, h - 0.06), P(-L + e2, hi, h - 0.06)]
            : [P(L, lo, -h), P(-L, lo, -h), P(-L + e2, hi, -h + 0.06), P(L - e1, hi, -h + 0.06)]),
          1,
          1,
        );
        quad(
          S.roof,
          P(-L + e2, hi, k * (h - 0.06)),
          P(L - e1, hi, k * (h - 0.06)),
          P(L - e1 - 0.2, tall, k * (h - 0.6)),
          P(-L + e2 + 0.2, tall, k * (h - 0.6)),
          1,
          1,
        );
      }
      quad(
        S.roof,
        P(-L + e2 + 0.2, tall, h - 0.6),
        P(L - e1 - 0.2, tall, h - 0.6),
        P(L - e1 - 0.2, tall, -h + 0.6),
        P(-L + e2 + 0.2, tall, -h + 0.6),
        1,
        1,
      );
      for (let [k, e] of [
        [1, e1],
        [-1, e2],
      ]) {
        quad(
          e ? S.nose : S.roof,
          P(k * L, lo, k * h),
          P(k * L, lo, -k * h),
          P(k * (L - e), hi, -k * (h - 0.06)),
          P(k * (L - e), hi, k * (h - 0.06)),
          1,
          1,
        );
        quad(
          S.roof,
          P(k * (L - e), hi, k * (h - 0.06)),
          P(k * (L - e), hi, -k * (h - 0.06)),
          P(k * (L - e - 0.2), tall, -k * (h - 0.6)),
          P(k * (L - e - 0.2), tall, k * (h - 0.6)),
          1,
          1,
        );
        if (!e) put('stBox', ...P(k * (l / 2 - 0.02), 1.9, 0), rot, 0.3, 2.2, wide * 0.55, 0x26292b);
        put('stBox', ...P(k * (L - 3.4), 0.45, 0), rot, 3.2, 0.6, wide - 0.5, 0x2a2c2e);
      }
      put('stBox', ...P(0, 0.5, 0), rot, l * 0.45, 0.5, wide - 0.3, 0x3d4144);
      for (let m of [-0.28, 0.05, 0.3])
        put('stBox', ...P(m * l, tall + 0.12, 0), rot, l * 0.14, 0.3, wide * 0.55, 0x7c8183);
      if (pan) {
        rod(P(-1.2, tall + 0.1, 0), P(0.6, tall + 0.8, 0), 0.07, 0x33383a);
        rod(P(0.6, tall + 0.8, 0), P(-0.5, 5.3, 0), 0.06, 0x33383a);
        rod(P(-0.5, 5.3, -0.8), P(-0.5, 5.3, 0.8), 0.07, 0x33383a);
      }
    }
    function trains() {
      let row = (s0, len, k, n, kind, wide, tall) => {
        for (let i = 0; i < k; i++)
          railCar(
            W(s0 + i * len, n),
            W(s0 + (i + 1) * len, n),
            kind,
            wide,
            tall,
            i == k - 1,
            i == 0,
            i == 1 || i == k - 2,
          );
      };
      row(-172, 24.5, 7, 37.35, 'fern', 2.9, 4.05);
      row(-96, 19, 4, 63.1, 'regio', 2.85, 4.1);
    }

    // ---- Bahnhofplatz ----
    function busRoof(s0, s1, n, dir = 1) {
      let w = 2.7,
        y = (s) => 4.15 + 0.9 * Math.pow(Math.max(0, ((s - s0) / (s1 - s0)) * 2 - 1), 2),
        N = Math.round((s1 - s0) / 4);
      for (let i = 0; i < N; i++) {
        let a = s0 + (i * (s1 - s0)) / N,
          b = s0 + ((i + 1) * (s1 - s0)) / N,
          [x, z] = W((a + b) / 2, n);
        if (!mine(x, z)) continue;
        let g = gy(x, z),
          P = (s, q, d) => {
            let [X, Z] = W(s, n + q * w);
            return [X, g + y(s) + q * dir * 0.3 + d, Z];
          };
        quad(roofGlass, P(a, -1, 0), P(b, -1, 0), P(b, 1, 0), P(a, 1, 0), 2, 1);
        quad(roofGlass, P(a, -0.96, -0.3), P(b, -0.96, -0.3), P(b, 0.96, -0.3), P(a, 0.96, -0.3), 2, 1);
        for (let q of [-1, 1])
          quad(flatGrey, P(a, q, -0.32), P(b, q, -0.32), P(b, q, 0.04), P(a, q, 0.04), 1, 1);
        if (i == 0) quad(flatGrey, P(a, -1, -0.32), P(a, 1, -0.32), P(a, 1, 0.04), P(a, -1, 0.04), 1, 1);
        if (i == N - 1) quad(flatGrey, P(b, -1, -0.32), P(b, 1, -0.32), P(b, 1, 0.04), P(b, -1, 0.04), 1, 1);
        if (i % 2 == 0) {
          let m = (a + b) / 2 - 1;
          at(m, n + dir * 1.1, 2, 0.26, 4.1, 0.55, 0xaab1b3);
          let [X, Z] = W(m, n + dir * 1.1);
          t.trunks.push([X, Z, 0.5]);
          if (i % 4 == 2) {
            let h = W(m + 1, n + dir * 1.1),
              k = W(m + 5, n + dir * 1.1);
            quad(
              clearGlass,
              [h[0], g + 0.3, h[1]],
              [k[0], g + 0.3, k[1]],
              [k[0], g + 2.5, k[1]],
              [h[0], g + 2.5, h[1]],
              1,
              1,
            );
            at(m + 3, n + dir * 0.65, 0.48, 2.6, 0.08, 0.5, 0x8d6840);
            for (let e of [-1, 1]) at(m + 3 + e, n + dir * 0.65, 0.23, 0.1, 0.45, 0.4, 0x6d7477);
          } else {
            at(m, n - dir * 0.2, 3.3, 0.14, 0.42, 1.5, 0x22282b);
            for (let e of [-1, 1]) at(m + e * 0.08, n - dir * 0.2, 3.3, 0.02, 0.26, 1.3, 0xffa02e);
            at(m + 0.9, n + dir * 1.1, 1.35, 1.25, 2, 0.14, 0x3b4347);
            for (let k of [-1, 1]) {
              let Q = (u, y) => {
                  let [X, Z] = W(m + 0.9 - k * u, n + dir * 1.1 + k * 0.09);
                  return [X, g + y, Z];
                },
                u = (i >> 1) % 2 ? 0.5 : 0;
              tri(poster, Q(-0.52, 0.5), Q(0.52, 0.5), Q(0.52, 2.2), [u, 0, u + 0.5, 0, u + 0.5, 1]);
              tri(poster, Q(-0.52, 0.5), Q(0.52, 2.2), Q(-0.52, 2.2), [u, 0, u + 0.5, 1, u, 1]);
            }
          }
        }
      }
      // Haltekante aus hellem Beton
      for (let s = s0 - 3; s < s1 + 3; s += 4)
        for (let k of [-1, 1]) at(s + 2, n + k * 3.9, 0.06, 4, 0.2, 0.35, 0xcfcabe);
    }
    function square() {
      busRoof(-29, 3.6, -23);
      busRoof(25.4, 52, -23);
      busRoof(-19, 2.6, -37.6, -1);
      busRoof(27, 53, -38.4, -1);
      // Masten mit Abspannungen und Fahrdrähten der Trolleybusse
      let M = [
        [-31, -23.6],
        [4.6, -23.6],
        [24.2, -24.4],
        [55, -23.6],
        [-21, -35],
        [56, -36.5],
      ];
      for (let [s, n] of M) {
        let [x, z] = W(s, n);
        if (!mine(x, z)) continue;
        put('stCyl', x, gy(x, z) + 5, z, 0, 0.36, 10, 0.36, 0x9aa1a3);
        put('stCyl', x, gy(x, z) + 0.4, z, 0, 0.5, 0.9, 0.5, 0x8a9193);
        at(s, n, 9.9, 0.5, 0.5, 0.5, 0x6d7477);
        t.trunks.push([x, z, 0.35]);
      }
      let wire = (a, b, r = 0.02) => rod(W3(...a), W3(...b), r, 0x2b2f31);
      for (let n of [-13, -15.5, -29.5, -33])
        for (let k of [-0.3, 0.3])
          for (let s = -64; s < 64; s += 16) wire([s, n + k, 5.7], [s + 16, n + k, 5.7]);
      for (let [s, n] of M.slice(0, 4)) {
        wire([s, n, 8.6], [s, 0, s < 5 ? 8.8 : 9]);
        for (let m of [-13, -15.5]) wire([s - 0.1, m, 7.6], [s, m, 5.7], 0.025);
        if (s < 20) wire([s, n, 8.6], [s, s < 0 ? -43 : -54, 10.5]);
        if (s < 20)
          for (let m of [-29.5, -33])
            (wire([s, m - 0.5, 6.6], [s, m + 0.5, 6.6], 0.05), wire([s, m, 8.4], [s, m, 5.7], 0.025));
      }
      for (let i = 0; i < 3; i++) wire([...M[i], 9.2], [...M[i + 1], 9.2]);
      wire([...M[3], 9], [...M[5], 9]);
      // Leitlinien für Blinde quer über den Platz
      for (let k of [-0.3, -0.1, 0.1, 0.3])
        for (let n = -46; n < -9; n += 2)
          if ((n < -34 && n > -43) || (n > -27.5 && n < -19) || n > -10.5)
            at(13.8 + k, n + 1, 0.035, 0.09, 0.03, 2, 0xf1efe8);
      // Trogbäume, Bänke und schlanke Lichtstelen auf dem hellen Platz
      for (let [s, n] of [
        [10, -49],
        [20, -50],
        [30, -51],
        [38, -53],
        [46, -50],
        [24, -58],
        [34, -60],
      ]) {
        let [x, z] = W(s, n);
        if (!mine(x, z)) continue;
        at(s + 2, n, 0.46, 1.9, 0.08, 0.55, 0x8d6840);
        at(s + 2, n - 0.3, 0.75, 1.9, 0.45, 0.07, 0x8d6840);
        for (let e of [-0.8, 0.8]) at(s + 2 + e, n, 0.22, 0.08, 0.44, 0.5, 0x4a5054);
        put('stCyl', x, gy(x, z) + 4, z, 0, 0.24, 8, 0.24, 0x8f979a);
        put('stCyl', x, gy(x, z) + 8.1, z, 0, 0.26, 0.5, 0.26, 0xf6eed6);
        t.trunks.push([x, z, 0.25]);
      }
      // Gelenkbusse an den Haltekanten
      for (let [s, n] of [
        [-24, -28.7],
        [29, -28.7],
      ]) {
        railCar(W(s, n), W(s + 8.7, n), 'bus', 2.5, 3.2, false, true);
        railCar(W(s + 9.2, n), W(s + 18, n), 'bus', 2.5, 3.2, true, false);
        let [x, z] = W(s + 8.95, n);
        if (mine(x, z)) put('stBox', x, gy(x, z) + 1.75, z, AX, 0.8, 2.3, 2.2, 0x2c3033);
      }
      // Textilbrunnen: aufgehängtes Tuch aus Bronze mit Falten, am Fuss ein Knoten
      {
        let [x, z] = W(28, -54.5),
          g = gy(x, z);
        if (mine(x, z)) {
          let P = (i, j) => {
            let a = (i / 40) * 2 * PI,
              y = j / 12,
              w = 1.12 - 0.66 * Math.pow(y, 0.75) + (j ? 0 : 0.12),
              d = 0.78 - 0.42 * y,
              f = 1 + (0.1 + 0.1 * (1 - y)) * sin(a * 9 + y * 1.6) + 0.05 * sin(a * 17 - y * 3),
              X = cos(a) * w * f - 0.28 * (1 - y),
              Z = sin(a) * d * f,
              r = 0.5;
            return [
              x + X * cos(r) + Z * sin(r),
              g + y * 6.3 + 0.12 * sin(a * 3) * (j == 12),
              z - X * sin(r) + Z * cos(r),
            ];
          };
          for (let j = 0; j < 12; j++)
            for (let i = 0; i < 40; i++)
              quad(bronze, P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), 0.2, 0.5);
          for (let i = 0; i < 40; i++)
            tri(bronze, P(i, 12), P(i + 1, 12), [x, g + 6.4, z], [0, 0, 1, 0, 0.5, 1]);
          for (let [a, b, w] of [
            [0.5, 1, 0.6],
            [0.85, 1.15, 0.5],
            [0.2, 1.25, 0.55],
            [1.1, 0.85, 0.45],
            [-1.3, 0.5, 0.5],
          ])
            put('stBall', x + a, g + 0.2, z + b, a * 2, w * 1.5, 0.42, w * 0.8, 0x55625a);
          t.trunks.push([x, z, 1.2]);
        }
      }
    }

    // ---- Hauptpost mit Uhrturm ----
    function postOffice() {
      const id = '949053016',
        S = 0xa5a298;
      shell(
        id,
        postStone,
        (p, level) => (p.every((q) => q[1] > 40) ? patina : level ? flatGrey : postRoof),
        flatGrey,
      );
      let w = wallsOf(id),
        o = { axis: 4.5, fh: 4.35, ww: 0.85, group: 3, stone: S, sockel: 0x8f8c83 };
      let front = (q) =>
        q.base < 12 &&
        q.eave > 20.5 &&
        q.eave < 21.5 &&
        q.z < 206.5 &&
        q.v < 206.5 &&
        q.u > q.x - 40 &&
        Math.abs((q.x + 509.2) * 19 - (q.z - 183.7) * -32.6) < 45;
      dress(
        {
          x: -509.2,
          z: 183.7,
          u: -546.9,
          v: 206,
          l: 43.8,
          base: -0.5,
          eave: 21,
          rot: atan2(183.7 - 206, -546.9 + 509.2),
        },
        { ...o, gh: 6.2, arch: 3.7, axis: 6.2, push: 0.2 },
        w,
      );
      for (let q of w) {
        if ((front(q) && q.l > 5) || q.l < 3.3 || q.eave > 23.5 || q.eave - q.base < 3) continue;
        if (q.base < 1 && q.eave > 18) dress(q, { ...o, gh: 6.2, arch: 2.7 });
        else if (q.base < 1 && q.eave < 8) {
          let F = plane(q.x, q.z, q.u, q.v),
            n = Math.max(1, Math.round(q.l / 4)),
            s = q.l / n;
          if (q.l > 5)
            for (let j = 0; j < n; j++)
              F.arch((j + 0.5) * s - q.l / 2, 2.3, Math.min(2.7, s * 0.7), 4.1, S, 0.03);
          F.add('part', 0, q.eave - 0.2, 0.25, q.l + 0.2, 0.5, 0.6, S);
        } else if (q.eave > 18 && q.l > 6) dress(q, { ...o, base: q.base });
      }
      // Turm: vier Zifferblätter, Scharten, Gesimse, Spitze
      for (let [a, b, c, e] of [
        [-550.6, 204.4, -557.4, 208.2],
        [-544.9, 212, -548.8, 205],
        [-557.6, 209.9, -554, 216.8],
        [-552.3, 217, -545.4, 213.3],
      ]) {
        let F = plane(a, b, c, e);
        if (
          F.pt(0, 0, 1)[0] * 0 + hypot(F.pt(0, 0, 1)[0] + 551.6, F.pt(0, 0, 1)[2] - 210.9) <
          hypot(F.pt(0, 0, 0)[0] + 551.6, F.pt(0, 0, 0)[2] - 210.9)
        )
          F = plane(c, e, a, b);
        F.quad(clockStone, -2.75, 2.75, 39.9, 45.4, 0.2);
        F.add('part', 0, 47.1, 0.3, F.l + 1, 0.5, 0.7, S);
        F.add('part', 0, 35.3, 0.75, F.l + 0.6, 0.45, 1.1, S);
        F.add('part', 0, 38.2, 0.18, 3.6, 0.8, 0.3, S);
        for (let m of [-0.7, 0, 0.7]) {
          F.add('pane', m, 31.5, 0.72, 0.36, 1.5, 1, 0x8d969c);
          F.add('pane', m, 25.5, 0.72, 0.36, 1.5, 1, 0x8d969c);
        }
        F.add('part', 0, 46.3, 0.12, F.l, 0.9, 0.14, 0x8f8c83);
        if (a == -550.6)
          for (let y of [9.6, 14, 18.2])
            for (let m of [-1.15, 0, 1.15]) F.win(m, y, 0.85, 2.3, S, 1, 3, 1.02);
      }
      put('stCyl', -551.6, 56, 210.9, 0, 0.12, 6, 0.12, 0x4a5054);
      put('stBall', -551.6, 53.6, 210.9, 0, 0.7, 0.7, 0.7, 0x5f7f6e);
      // Gauben mit rundem Dach, Kamin aus Backstein
      for (let q of w)
        if (q.base < 1 && q.eave > 18 && q.eave < 22 && q.l > 16) {
          let F = plane(q.x, q.z, q.u, q.v),
            n = Math.round(q.l / 4.6);
          for (let i = 0; i < n; i++) {
            let m = ((i + 0.5) * q.l) / n - q.l / 2;
            F.add('stDorm', m, q.eave + 1.2, -3.4, 1, 1, 1, 0x57534d);
            F.add('arch', m, q.eave + 2, -0.98, 1.15, 0.78, 1, 0xcfd8dc);
            fine.push(() => {
              for (let k of [-0.2, 0.2])
                F.add('trim', m + k, q.eave + 1.95, -0.95, 0.06, 1.3, 0.05, 0xf0ede4);
            });
          }
        }
      put('stBox', -533, 27.5, 236, rot0, 2.2, 8, 1.5, 0x8f4a35);
      put('stBox', -533, 31.6, 236, rot0, 2.5, 0.5, 1.8, 0xb5a890);
      let q = w.find((q) => q.l > 30 && q.base < 1 && q.eave > 18);
      if (q) {
        let F = plane(q.x, q.z, q.u, q.v);
        F.quad(postLetters, -6, 6, 6.35, 7.35, 0.2);
      }
    }

    // ---- Rathaus: gläsernes Hochhaus über dunklem Sockel ----
    function townHall() {
      const id = '377429467';
      shell(
        id,
        (p) => (p.some((q) => q[1] > 20) ? townGlass : darkPodium),
        flatGrey,
        flatGrey,
        (l, y, p) => (p.some((q) => q[1] > 20) ? [l / 17.4, (y + 1.4) / 52.6] : [l / 6, y / 12.5]),
      );
      let w = wallsOf(id);
      for (let q of w) {
        let F = plane(q.x, q.z, q.u, q.v);
        if (q.eave > 40 && q.base < 20 && q.l > 5) {
          F.add('part', 0, q.eave - 0.15, 0.08, q.l, 0.7, 0.2, 0x1d2227);
          fine.push(() => {
            let n = Math.round(q.l / 1.34);
            for (let i = 0; i <= n; i++)
              F.add('trim', (i / n - 0.5) * q.l, 30.6, 0.06, 0.1, 36.4, 0.22, 0x7d8894);
          });
        }
        if (q.eave > 11 && q.eave < 17 && q.base < 1 && q.l > 6) {
          F.add('part', 0, q.eave - 0.3, 0.2, q.l + 0.2, 0.8, 0.5, 0x2a2f33);
          let n = Math.round(q.l / 3.4);
          for (let i = 0; i < n; i++) {
            let m = ((i + 0.5) * q.l) / n - q.l / 2;
            F.add('pane', m, 1.7, 0.05, (q.l / n) * 0.9, 3.4, 1, 0xe6eef0);
            F.add('part', m - q.l / n / 2, 1.7, 0.08, 0.16, 3.6, 0.16, 0x22272a);
          }
          F.add('part', 0, 3.8, 0.3, q.l, 0.5, 0.7, 0x3a4044);
        }
      }
      put('stCyl', -476.7, 55, 55, 0, 0.12, 7.4, 0.12, 0x555b5e);
      put('stBox', -476.7, 52.2, 55, AX, 3, 1.6, 2.4, 0x4a5054);
    }

    // ---- Fachhochschule ----
    function college() {
      const id = '227263399';
      shell(id, gridWall, flatGrey, flatGrey, (l, y) => [l / 5.8, y / 7.25]);
      for (let q of wallsOf(id)) {
        let F = plane(q.x, q.z, q.u, q.v);
        F.add('part', 0, q.eave - 0.3, 0.12, q.l + 0.2, 0.9, 0.3, 0xc3b89f);
        if (q.base < 3 && q.l > 15) {
          let n = Math.round(q.l / 5.8);
          for (let i = 0; i < n; i++) {
            let m = ((i + 0.5) * q.l) / n - q.l / 2,
              y = q.base + 1.9;
            F.add('pane', m, y, 0.1, (q.l / n) * 0.82, 3.9, 1, 0xe3ecee);
            F.add('part', m - q.l / n / 2, y, 0.1, 0.5, 4.2, 0.3, 0xbfb49c);
          }
          F.add('part', 0, q.base + 4.2, 0.25, q.l, 0.5, 0.6, 0xbfb49c);
        }
      }
    }

    // ---- Lokremise und Wasserturm ----
    function roundhouse() {
      const id = '947053019';
      shell(id, remiseWall, flatGrey, flatGrey);
      for (let q of wallsOf(id))
        if (q.l > 2.9 && q.eave > 5.5) {
          let F = plane(q.x, q.z, q.u, q.v),
            n = Math.max(1, Math.round(q.l / 3.6)),
            s = q.l / n;
          for (let j = 0; j < n; j++) {
            let m = (j + 0.5) * s - q.l / 2;
            F.win(m, q.base + 2.75, Math.min(2.1, s * 0.64), 3.7, 0xa39a8a, 4, 7, 0.03);
            if (q.eave - q.base > 6)
              F.win(m, q.base + 5.45, Math.min(2.1, s * 0.64), 0.7, 0xa39a8a, 4, 2, 0.03);
          }
          for (let j = 0; j <= n; j += n > 1 ? 2 : 1)
            for (let [h, d] of [
              [0.55, 0.5],
              [1, 0.3],
            ])
              F.add(
                'part',
                Math.max(-q.l / 2 + 0.4, Math.min(q.l / 2 - 0.4, j * s - q.l / 2)),
                q.base + ((q.eave - q.base) * h) / 2,
                d / 2,
                0.8,
                (q.eave - q.base) * h,
                d,
                0xc0b59f,
              );
          for (let k = 0; k < q.l; k += 1.2)
            F.add('part', k - q.l / 2 + 0.5, q.eave - 0.4, 0.5, 0.14, 0.22, 1, 0x5b4a3a);
          F.add('part', 0, q.eave - 0.15, 0.4, q.l + 0.3, 0.3, 1, 0x77797a);
          if (q.l > 7.9 && q.z < 300) F.quad(remiseLetters, -3.4, 3.4, q.eave + 0.1, q.eave + 0.9, 0.5);
        }
      // Wasserturm von 1906: achteckiger Betonschaft, auskragender Behälter, helles Zeltdach
      let X = -870,
        Z = 310,
        g = gy(X, Z),
        r = 0.2;
      put('stOct', X, g + 3.6, Z, r, 5.6, 8.4, 5.6, 0xa39b8b);
      put('stOct', X, g + 0.4, Z, r, 6.2, 1.6, 6.2, 0x8f8778);
      put('stFlare', X, g + 8.3, Z, r, 7.8, 1.7, 7.8, 0x9c9484);
      put('stOct', X, g + 11.4, Z, r, 7.5, 4.8, 7.5, 0xaba392);
      for (let y of [9.15, 13.6]) put('stOct', X, g + y, Z, r, 8, 0.35, 8, 0xb9b1a0);
      put('stTent', X, g + 14.9, Z, r, 8.9, 2.2, 8.9, 0xe9e7e0);
      put('stCyl', X, g + 16.4, Z, 0, 0.5, 0.9, 0.5, 0xd9d7d0);
      for (let k = 0; k < 8; k++) {
        let R = r + ((k + 0.5) * PI) / 4;
        put('part', X + 3.35 * sin(R), g + 7.6, Z + 3.35 * cos(R), R, 0.35, 1.6, 0.9, 0x8f8778);
        if (k % 2) put('pane', X + 2.62 * sin(R), g + 4.5, Z + 2.62 * cos(R), R, 0.7, 1.2, 1, 0xc6cdd0);
      }
      put(
        'part',
        X + 2.6 * sin(r + PI / 8),
        g + 1,
        Z + 2.6 * cos(r + PI / 8),
        r + PI / 8,
        1,
        2,
        0.2,
        0x4a4f4a,
      );
    }

    // ---- Nebenbahnhof der Appenzeller Bahnen ----
    function annex() {
      let F = plane(-596.1, 240.8, -607.9, 230.7),
        G = plane(-627.7, 226.6, -615.5, 237);
      F.quad(goldLetters, -3.6, 3.6, 5.2, 5.95, 0.14);
      F.add('stArch', 0, 2.7, -0.55, 15.6, 2, 0.6, 0xbfb6a2);
      F.add('part', 0, 5, 0.12, F.l, 0.22, 0.24, 0xcfc6b0);
      // Perron mit Dach entlang der beiden Gleise, gelbe Sicherheitslinie
      for (let s = -190; s < -146; s += 4) {
        at(s + 2, -7.6, 0.1, 4.02, 0.28, 0.4, 0xcfcabe);
        at(s + 2, -8.5, 0.05, 4, 0.05, 0.12, 0xe8b92c);
      }
      for (let s = -186; s < -150; s += 7) post(s, -9.9, 3.9, 0x6b7073, 0.12);
      let P = (s, n, y) => {
        let [x, z] = W(s, n);
        return [x, y, z];
      };
      if (mine(...W(-168, -9)))
        for (let [n, m, y, v] of [
          [-7.2, -9.9, 4.3, 3.8],
          [-9.9, -12.2, 3.8, 4.2],
        ]) {
          quad(hallRoof, P(-188, n, y), P(-148, n, y), P(-148, m, v), P(-188, m, v), 20, 1);
          quad(
            roofGlass,
            P(-188, n, y - 0.15),
            P(-148, n, y - 0.15),
            P(-148, m, v - 0.15),
            P(-188, m, v - 0.15),
            20,
            1,
          );
        }
      let [x, z] = W(-168, -9.9);
      if (mine(x, z))
        for (let k of [-1, 1]) {
          let Q = (u, h) => {
            let [a, b] = W(-168 + k * u, -9.9 + k * 0.08);
            return [a, 3 + h, b];
          };
          quad(nameBoard, Q(1.7, -0.32), Q(-1.7, -0.32), Q(-1.7, 0.32), Q(1.7, 0.32), 1, 1);
        }
    }

    // ---- Nachkriegsbauten am Platz: Hotel Metropol mit Raster und Flugdach, Walhalla mit Gesimsbändern ----
    const plasterWhite = mat(plasterTex(14), 0xe3ded0),
      concrete = mat(plasterTex(30), 0x9b9284),
      metroLetters = letter('METROPOL', '#f1d9a0', 'bold 84px Arial'),
      hotelLetters = letter('HOTEL METROPOL', '#5a5650', 'bold 74px Arial'),
      walhallaLetters = letter('HOTEL WALHALLA', '#3a4a78', 'bold 74px Arial');
    function gridHouse(id, o) {
      shell(id, o.wall, slate, flatGrey);
      let w = wallsOf(id);
      for (let q of w)
        if (q.l > 2.5 && q.eave - q.base > 4) {
          let F = plane(q.x, q.z, q.u, q.v),
            street = q.f & 1,
            low = q.base < 1,
            gh = low ? 4.4 : 0.2,
            n = Math.max(1, Math.round(q.l / o.axis)),
            s = q.l / n,
            N = Math.max(1, Math.round((q.eave - q.base - gh - 0.4) / 3.2)),
            fh = (q.eave - q.base - gh - 0.4) / N,
            y0 = q.base + gh;
          for (let i = 0; i < N; i++) {
            let y = y0 + (i + 0.5) * fh;
            if (o.bands) {
              F.add('pane', 0, y + 0.15, 0.03, q.l - 0.3, fh * 0.52, 1, 0xcfd8dd);
              for (let j = 0; j <= n; j++)
                F.add('part', (j / n - 0.5) * (q.l - 0.3), y + 0.15, 0.05, 0.16, fh * 0.52, 0.14, 0xe6e2d8);
              F.add('part', 0, y0 + i * fh + 0.1, 0.45, q.l + 0.5, 0.22, 1, 0xb5ac9c);
            } else
              for (let j = 0; j < n; j++) {
                let m = (j + 0.5) * s - q.l / 2;
                F.add(rand2() < 0.5 ? 'curtain' : 'pane', m, y + 0.1, 0.03, s - 0.5, fh * 0.68, 1, 0xdfe6e9);
                F.add('trim', m + 0.18 * s, y + 0.1, 0.05, 0.06, fh * 0.68, 0.05, 0x8b8d8a);
                F.add('part', m, y - fh * 0.38, 0.06, s - 0.45, fh * 0.2, 0.12, 0xbdb6a5);
              }
          }
          if (!o.bands)
            for (let j = 0; j <= n; j++)
              F.add(
                'part',
                Math.max(-q.l / 2 + 0.12, Math.min(q.l / 2 - 0.12, j * s - q.l / 2)),
                (y0 + q.eave) / 2,
                0.14,
                0.34,
                q.eave - y0,
                0.3,
                0xe9e4d7,
              );
          if (!o.bands)
            for (let i = 0; i <= N; i++) F.add('part', 0, y0 + i * fh, 0.12, q.l, 0.24, 0.26, 0xe9e4d7);
          F.add('part', 0, q.eave + 0.1, 0.8, q.l + 1.8, 0.26, 2.1, o.bands ? 0x6d665c : 0xe5dfd0);
          if (low && q.l > 3) {
            for (let j = 0; j < n; j++) {
              let m = (j + 0.5) * s - q.l / 2;
              F.quad(shopGlasses[3], m - s * 0.46, m + s * 0.46, q.base + 0.3, q.base + 3.1, 0.05, 1, 1);
              F.add('part', m - s / 2, q.base + 1.6, 0.08, 0.14, 3.4, 0.16, 0x3a332e);
            }
            F.add('part', 0, q.base + 3.6, 0.3, q.l, 0.9, 0.7, o.fascia);
            if (q.l > 9 && street) {
              F.quad(o.sign, -q.l * 0.38, q.l * 0.38, q.base + 3.25, q.base + 3.95, 0.67);
              F.quad(o.top, -q.l * 0.3, q.l * 0.3, q.eave - 2, q.eave - 1, 0.34);
              if (!o.bands)
                for (let e = 0; e < 3; e++) {
                  F.add('stBox', (e - 1) * q.l * 0.28, q.base + 2.5, 2.2, 2.6, 0.06, 2.6, 0xf3efe4);
                  F.add('stBox', (e - 1) * q.l * 0.28, q.base + 1.2, 2.2, 0.06, 2.5, 0.06, 0x8a8d8e);
                }
            }
          }
        }
    }
    // Geschäftshaus mit durchgehenden Pfeilern, Doppelfenstern dazwischen und hohem Ladengeschoss
    function pierHouse(id, o) {
      shell(id, mat(plasterTex(18), o.wall), greyRoof, flatGrey);
      let P = o.pier;
      for (let q of wallsOf(id))
        if (q.l > 2.4 && q.eave - q.base > 4) {
          let F = plane(q.x, q.z, q.u, q.v),
            low = q.base < 2.5,
            gh = low ? 5 : 0.2,
            n = Math.max(1, Math.round(q.l / 3.5)),
            s = q.l / n,
            H = q.eave - q.base,
            N = Math.max(1, Math.round((H - gh - 1) / 3.7)),
            fh = (H - gh - 1) / N,
            y0 = q.base + gh;
          for (let j = 0; j <= n; j++) {
            let m = Math.max(-q.l / 2 + 0.3, Math.min(q.l / 2 - 0.3, j * s - q.l / 2));
            F.add('part', m, (y0 + q.eave - 1) / 2, 0.3, 0.62, H - gh - 1, 0.6, P);
            F.add('part', m, q.eave - 1.35, 0.4, 0.8, 0.5, 0.75, P);
          }
          for (let j = 0; j < n; j++) {
            let m = (j + 0.5) * s - q.l / 2,
              ww = (s - 1) / 2 - 0.1;
            for (let i = 0; i < N; i++) {
              let y = y0 + (i + 0.5) * fh;
              for (let e of [-1, 1])
                F.win(m + e * (ww / 2 + 0.1), y + 0.15, ww, fh * (i == N - 1 ? 0.5 : 0.62), P, 1, 2, 0.05);
              F.add('part', m, y - fh * 0.42, 0.14, s - 0.6, fh * 0.14, 0.16, o.panel || P);
            }
            F.add('part', m, y0 + (H - gh - 1) / 2, 0.16, 0.16, H - gh - 1, 0.2, P);
            if (low) {
              F.quad(
                shopGlasses[o.shop || 4],
                m - s / 2 + 0.35,
                m + s / 2 - 0.35,
                q.base + 0.35,
                q.base + gh - 1.1,
                0.06,
                1,
                1,
              );
              F.add('part', m, q.base + gh - 1.9, 0.1, s - 0.7, 0.1, 0.1, 0x3c4144);
              F.add('part', m, q.base + (gh - 1) / 2, 0.1, 0.1, gh - 1.2, 0.1, 0x3c4144);
              if (o.awning && q.f & 1 && j % 2 == 0) {
                let a = F.pt(m - s / 2 + 0.4, q.base + 2.7, 1.6),
                  b = F.pt(m + s / 2 - 0.4, q.base + 2.7, 1.6),
                  c = F.pt(m + s / 2 - 0.4, q.base + 3.8, 0.2),
                  d = F.pt(m - s / 2 + 0.4, q.base + 3.8, 0.2);
                quad(plasterWhite, a, b, c, d, 1, 1);
              }
            }
          }
          if (low)
            for (let j = 0; j <= n; j++)
              F.add(
                'part',
                Math.max(-q.l / 2 + 0.35, Math.min(q.l / 2 - 0.35, j * s - q.l / 2)),
                q.base + gh / 2,
                0.15,
                0.7,
                gh,
                0.34,
                P,
              );
          F.add('part', 0, y0 - 0.3, 0.3, q.l + 0.1, 0.9, 0.5, P);
          F.add('part', 0, q.eave - 0.75, 0.35, q.l + 0.3, 0.4, 0.8, P);
          F.add('part', 0, q.eave - 0.15, 0.85, q.l + 1.2, 0.35, 1.7, P);
          if (low && o.sign && q.l > 12 && q.f & 1) F.quad(o.sign, -5, 5, y0 - 0.7, y0 + 0.1, 0.57);
          if (q.l > 6 && !o.flat)
            for (let j = 0; j < n; j += 1) {
              let m = (j + 0.5) * s - q.l / 2;
              F.add('part', m, q.eave + 1.5, -1.6, 1.5, 1.7, 2, 0x5c5751);
              F.add('pane', m, q.eave + 1.55, -0.57, 1.1, 1.2, 1, 0xdde4e8);
              F.add('part', m, q.eave + 2.4, -1.5, 1.8, 0.16, 2.3, 0x4b4742);
            }
        }
    }
    function squareHouses() {
      pierHouse('117850190', {
        wall: 0xbdb7a9,
        pier: 0xd8d3c7,
        awning: true,
        sign: (letter.b ||= letter('BANK AM BAHNHOFPLATZ', '#5d5a52', 'bold 60px Georgia')),
      });
      pierHouse('117850149', { wall: 0xbdb7a9, pier: 0xd8d3c7, awning: true });
      pierHouse('117850182', { wall: 0xbab3a3, pier: 0xd5cebf, awning: true, shop: 1 });
      pierHouse('117850184', { wall: 0xb3ab99, pier: 0xcfc7b4, panel: 0x6f7a70, shop: 5 });
      pierHouse('117850178', { wall: 0xb3ab99, pier: 0xcfc7b4, panel: 0x6f7a70, shop: 0 });
      gridHouse('117850189', {
        wall: plasterWhite,
        axis: 2.6,
        fascia: 0x4a1e24,
        sign: metroLetters,
        top: hotelLetters,
      });
      gridHouse('1091855390', {
        wall: concrete,
        axis: 1.5,
        bands: true,
        fascia: 0x2c3c66,
        sign: (letter.w ||= letter('BRASSERIE · BAR', '#f0ead8', 'bold 74px Arial')),
        top: walhallaLetters,
      });
    }

    // ---- Aufbau je Kachel ----
    const PARTS = {
      '-1,2': [mainBuilding, arrivalHall, townHall, squareHouses, platforms, overhead, trains, square],
      '-2,2': [college, platforms, overhead, trains],
      '-2,3': [platforms, overhead, trains, annex, square],
      '-1,3': [postOffice, square],
      '-1,1': [platforms, overhead],
      '-3,3': [roundhouse],
    };
    const FINE = DETAIL.walls,
      CENTRE = {
        '-1,2': [-520, 130],
        '-2,2': [-600, 130],
        '-2,3': [-630, 230],
        '-1,3': [-535, 225],
        '-1,1': [-450, -20],
        '-3,3': [-825, 320],
      };
    for (let key in PARTS)
      landmark(key, (tile, group) => {
        t = tile;
        let held = [];
        rand2 = dice(tile.i * 71 + tile.j * 13 + 400);
        mine = (X, Z) => X >= t.x0 && X < t.x0 + 200 && Z >= t.z0 && Z < t.z0 + 200;
        gy = (X, Z) => tileHeight(t, X, Z);
        rods = [];
        fine = [];
        prepare();
        let main = collect(t.key + '/bahnhof', () => {
          for (let f of PARTS[key]) f();
        });
        flushRods(main);
        rods = [];
        held = fine;
        // Sprossen, Geländer und Schienen nur in der Nähe
        let near = collect(t.key + '/bahnhof-fein', () => {
          for (let f of held) f();
        });
        flushRods(near);
        near.traverse((o) => {
          o.castShadow = false;
        });
        let [X, Z] = CENTRE[key],
          lod = new T.LOD();
        near.position.set(-X, 0, -Z);
        lod.position.set(X, 0, Z);
        lod.addLevel(near, 0);
        lod.addLevel(new T.Object3D(), FINE);
        group.add(main, lod);
        for (let o of main.children)
          if (o.isInstancedMesh && /^(Box|Cylinder)/.test(o.geometry.type) && o.count < 3000)
            o.castShadow = true;
        fine = rods = held = t = null;
      });

    // ---- Häuser der Umgebung: Stickerei-Geschäftshäuser aus Sandstein und Putz ----
    const H = (ids, o) => {
      for (let id of String(ids).split(' ')) QUARTER_HOUSES[id] = { ...o };
    };
    for (let id of [
      '100157121',
      '377429467',
      '949053016',
      '227263399',
      '947053019',
      '117850189',
      '1091855390',
      '117850190',
      '117850149',
      '117850182',
      '117850184',
      '117850178',
    ])
      QUARTER_HOUSES[id] = { hide: true };
    const bay = (at, floors, body = 0xcfc3a6, o = {}) => ({
        at,
        W: 2.6,
        floors,
        body,
        panel: ['feld', '#c9bc9d', '#b3a585'],
        trim: 0xddd2b8,
        roof: 'walm',
        roofColor: 0x6d8f80,
        ...o,
      }),
      city = { kind: 'city', shutter: null, hood: false };
    H('948053007', {
      ...city,
      as: 'town',
      wall: 0xbfb6a2,
      stone: 0xcfc6b0,
      roof: 0x86695a,
      axis: 3.4,
      group: 2,
      w: 1.1,
      h: 1.8,
    });
    H('100157118', {
      ...city,
      as: 'town',
      wall: 0xc4baa4,
      stone: 0xd2c8b0,
      roof: 0x86695a,
      axis: 3.2,
      group: 2,
    });
    H('100166001', { wall: 0xc9d3da });
    H('117850188', {
      ...city,
      as: 'town',
      wall: 0xcfc3a2,
      stone: 0xddd2b5,
      roof: 0x5f5a55,
      axis: 3.1,
      group: 2,
      w: 0.95,
      h: 1.9,
      floors: 4,
      shops: ['Tibits'],
    });
    H('117850187', {
      ...city,
      wall: 0x98a093,
      stone: 0xa9b0a2,
      roof: 0x6a625c,
      axis: 2.9,
      w: 1.25,
      h: 2,
      floors: 4,
      hood: true,
    });
    H('1091855392 1091855391', {
      kind: 'plain',
      wall: 0xa8a79f,
      stone: 0xc9c8c0,
      roof: 0x6a6a68,
      axis: 2.6,
      w: 1.6,
      h: 1.7,
      floors: 6,
      shutter: null,
    });
    H('1091855383 1091855384', {
      ...city,
      wall: 0xd4c8ad,
      stone: 0xe0d6bf,
      roof: 0x8d6552,
      axis: 3.1,
      group: 2,
      w: 0.95,
      h: 2,
      floors: 5,
      oriel: bay(-0.22, 3),
    });
    H('1091855389 1091855386 1091855388', {
      ...city,
      wall: 0xdccfb4,
      stone: 0xe5dbc6,
      roof: 0x8d6552,
      axis: 2.9,
      w: 1.2,
      h: 1.9,
      floors: 4,
    });
    H('145466353', {
      ...city,
      wall: 0xd8d1c6,
      stone: 0xe7e1d6,
      roof: 0x6f7a74,
      axis: 3,
      group: 2,
      w: 1,
      h: 2,
      floors: 5,
      oriel: bay(0.1, 3, 0xd8d1c6),
    });
    H('145466346 145466352', {
      ...city,
      wall: 0xd3c7b2,
      stone: 0xe2d8c4,
      roof: 0x6e6862,
      axis: 3.1,
      group: 3,
      w: 0.78,
      h: 2.1,
      floors: 5,
    });
    H('145466347 145466351', {
      ...city,
      wall: 0xe0d3ba,
      stone: 0xe8deca,
      roof: 0x8d6552,
      axis: 2.8,
      w: 1.15,
      h: 1.9,
      floors: 5,
    });
    H('107576100', { wall: 0xcdd2d4 });
    H('4087332', { wall: 0xc9c3b6 });
    // Putz und Sandstein um 1900, Farben im Wechsel; einige mit Erker
    const row = (ids, set) =>
      ids.split(' ').forEach((id, i) => {
        let [wall, shutter, oriel] = set[i % set.length];
        QUARTER_HOUSES[id] ||= {
          ...city,
          kind: shutter ? 'town' : 'city',
          wall,
          stone: 0xdcd1b9,
          shutter: shutter || null,
          hood: i % 2 == 0,
          roof: [0x9a5f48, 0x8a5a48, 0x77695f][i % 3],
          axis: 2.7 + (i % 3) * 0.2,
          w: 1.1,
          h: 1.85,
          ...(oriel
            ? { oriel: bay(i % 2 ? 0.18 : -0.2, 2, new T.Color(wall).multiplyScalar(0.94).getHex()) }
            : {}),
        };
      });
    const AROUND = [
      [0xe0cfae, 0, 1],
      [0xd9b98c, 0x4a5f4e, 0],
      [0xcdc2a8, 0, 0],
      [0xe8dcc2, 0x6d3a30, 1],
      [0xc9a98a, 0, 1],
      [0xdcd6c6, 0x3f5b49, 0],
      [0xd7c08f, 0, 0],
      [0xbfc3b4, 0x5a4a3c, 1],
    ];
    row(
      '145447640 850044836 850044831 850044832 309805078 145447433 145447614 145447520 145447513 145447446 145447399 145447380 145447601 145447323 145447332 145447572 145447285 145447453 145447303 1470026303 907523725 907523726 907523727 907523728 907523729 907523730 907523731 907523732 907523733 907523734 907523735 907523736 117850154 117850148 117850171 117850169 117850155 308733387 308733388',
      AROUND,
    );
    // Oberstrasse: Wohnhäuser der Stickereizeit, verputzt, mit Fensterläden
    row(
      '392329846 392329750 309651724 117856130 309651737 309651715 770635412 309653382 309653384 309653381 309653362 309653386 309653392 392330567 309651719 309651716 117856004 117856184 309653361 117856002 117856116 117855998 117856153 770635414 309653383 309653391 309653393 309653411 131850217 392709328',
      [
        [0xe6d3a8, 0x4b6350, 0],
        [0xd8a987, 0x5a3b30, 0],
        [0xeae0cb, 0x3f5b49, 1],
        [0xcfd2c2, 0x7a4a36, 0],
        [0xdcc59a, 0, 1],
        [0xe3c6b4, 0x56695c, 0],
        [0xc9bba0, 0, 0],
      ],
    );
  }
}
