// SANGAL ONE · Shop fronts: goods in the windows, lettering, awnings and hanging signs.
// Shared by the streets that describe their ground floors in data/content/
import { releaseCanvasAfterUpload } from '../../world/rendering/canvas-memory';
import * as T from 'three';
import { placed } from './facades.js';
import { quad, tex, tri } from '../core/renderer.js';

export let shopFronts;
export function setup() {
  shopFronts = (() => {
    function fillBox(g, x, y, width, height, color) {
      g.fillStyle = color;
      g.fillRect(x, y, width, height);
    }
    function fillCircle(g, x, y, radius, color) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.fill();
    }
    function drawShelf(g, y) {
      fillBox(g, 10, y, 236, 5, '#d8cdb8');
    }
    function drawShoe(g, x, y, color) {
      fillBox(g, x, y - 24, 18, 12, color);
      fillBox(g, x + 18, y - 16, 28, 10, color);
      fillBox(g, x + 8, y - 28, 10, 8, color);
      fillBox(g, x, y - 6, 46, 6, '#ffffff');
      fillBox(g, x + 28, y - 22, 12, 3, '#ffffff');
    }
    function fillShape(g, points, color) {
      g.fillStyle = color;
      g.beginPath();
      for (const [x, y] of points) g.lineTo(x, y);
      g.fill();
    }
    // x is the middle of the figure
    function drawMannequin(g, x, y, topColor, bottomColor, skirt) {
      const skin = '#d9c6b2';
      fillBox(g, x - 2, y - 60, 4, 60, '#8a8a8a');
      fillBox(g, x - 16, y - 4, 32, 4, '#8a8a8a');
      fillBox(g, x - 5, y - 196, 10, 20, skin);
      fillShape(
        g,
        [
          [x - 20, y - 180],
          [x + 20, y - 180],
          [x + 30, y - 122],
          [x + 22, y - 120],
          [x + 14, y - 150],
          [x + 16, y - 112],
          [x - 16, y - 112],
          [x - 14, y - 150],
          [x - 22, y - 120],
          [x - 30, y - 122],
        ],
        topColor,
      );
      if (skirt) {
        fillShape(
          g,
          [
            [x - 15, y - 112],
            [x + 15, y - 112],
            [x + 27, y - 46],
            [x - 27, y - 46],
          ],
          bottomColor,
        );
        return;
      }
      fillShape(
        g,
        [
          [x - 16, y - 112],
          [x + 16, y - 112],
          [x + 18, y - 26],
          [x + 5, y - 26],
          [x, y - 92],
          [x - 5, y - 26],
          [x - 18, y - 26],
        ],
        bottomColor,
      );
    }
    // x is the middle, y the top of the hanger
    function drawJersey(g, x, y, color) {
      fillBox(g, x - 1, y, 2, 10, '#8a8a8a');
      fillShape(
        g,
        [
          [x - 20, y + 10],
          [x - 8, y + 10],
          [x, y + 18],
          [x + 8, y + 10],
          [x + 20, y + 10],
          [x + 36, y + 34],
          [x + 24, y + 42],
          [x + 20, y + 34],
          [x + 20, y + 90],
          [x - 20, y + 90],
          [x - 20, y + 34],
          [x - 24, y + 42],
          [x - 36, y + 34],
        ],
        color,
      );
      fillBox(g, x - 20, y + 52, 40, 8, '#2f3f57');
    }
    function drawFootball(g, x, y) {
      fillCircle(g, x, y, 24, '#f2f1ec');
      for (const [right, down] of [
        [0, 0],
        [-16, -12],
        [16, -12],
        [-12, 16],
        [12, 16],
      ])
        fillCircle(g, x + right, y + down, 6, '#26282a');
    }
    function drawRacket(g, x, y) {
      g.strokeStyle = '#3a5a86';
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(x, y, 20, 27, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#e9e6da55';
      g.fill();
      fillBox(g, x - 3, y + 27, 6, 58, '#3a3a3a');
    }
    function drawBackpack(g, x, y, color) {
      fillBox(g, x, y - 62, 42, 62, color);
      fillBox(g, x + 4, y - 74, 34, 16, '#2f3330');
      fillBox(g, x + 7, y - 30, 28, 24, '#00000033');
      fillBox(g, x + 19, y - 58, 4, 22, '#e0d6bf');
    }
    function drawTent(g, x, y) {
      fillShape(
        g,
        [
          [x - 62, y],
          [x, y - 88],
          [x + 62, y],
        ],
        '#c9742e',
      );
      fillShape(
        g,
        [
          [x - 20, y],
          [x, y - 62],
          [x + 20, y],
        ],
        '#3a3630',
      );
    }
    function drawBoot(g, x, y, color) {
      fillBox(g, x, y - 40, 18, 36, color);
      fillBox(g, x, y - 18, 32, 14, color);
      fillBox(g, x - 1, y - 5, 35, 5, '#26231f');
    }
    function drawRope(g, x, y) {
      g.strokeStyle = '#c9a03a';
      g.lineWidth = 5;
      for (const radius of [14, 21, 28]) {
        g.beginPath();
        g.arc(x, y, radius, 0, Math.PI * 2);
        g.stroke();
      }
    }
    function drawCoffeeBag(g, x, y, color) {
      fillBox(g, x, y - 46, 34, 46, color);
      fillBox(g, x + 3, y - 46, 28, 8, '#5a3a22');
      fillBox(g, x + 9, y - 34, 16, 20, '#ffffff');
      fillCircle(g, x + 17, y - 24, 6, color);
    }
    function drawCup(g, x, y, color) {
      fillBox(g, x - 4, y - 5, 36, 5, '#ffffff');
      fillBox(g, x, y - 28, 28, 23, color);
      fillBox(g, x + 2, y - 28, 24, 5, '#ffffff');
      fillBox(g, x + 28, y - 24, 8, 12, color);
    }
    function drawBottle(g, x, y, height, color) {
      fillBox(g, x + 6, y - height, 8, 8, '#333333');
      fillBox(g, x, y - height + 8, 22, height - 8, color);
      fillBox(g, x + 4, y - height + 18, 14, 10, '#ffffff');
    }
    function drawJar(g, x, y, height, color) {
      fillBox(g, x, y - height, 30, height, color);
      fillBox(g, x - 2, y - height - 4, 34, 6, '#c9a227');
      fillBox(g, x + 6, y - height + 10, 18, 12, '#ffffff');
    }
    function drawBookSpine(g, x, y, width, height, color) {
      fillBox(g, x, y - height, width, height, color);
      fillBox(g, x + 3, y - height + 6, width - 6, 4, '#ffffff');
    }
    function drawGlasses(g, x, y, color) {
      g.strokeStyle = color;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x + 16, y - 14, 14, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(x + 54, y - 14, 14, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.moveTo(x + 30, y - 14);
      g.lineTo(x + 40, y - 14);
      g.stroke();
      g.beginPath();
      g.moveTo(x + 2, y - 18);
      g.lineTo(x - 10, y - 22);
      g.stroke();
      g.beginPath();
      g.moveTo(x + 68, y - 18);
      g.lineTo(x + 80, y - 22);
      g.stroke();
    }
    function drawPhone(g, x, y, colorA, colorB) {
      fillBox(g, x - 4, y - 6, 44, 6, '#ffffff');
      fillBox(g, x, y - 96, 36, 90, '#222222');
      const gradient = g.createLinearGradient(x, y - 92, x + 32, y - 10);
      gradient.addColorStop(0, colorA);
      gradient.addColorStop(1, colorB);
      g.fillStyle = gradient;
      g.fillRect(x + 4, y - 92, 28, 78);
      fillBox(g, x + 12, y - 10, 12, 4, '#ffffff');
    }
    function drawCakeStand(g, x, y, plateColor, cakeColor) {
      fillCircle(g, x + 30, y - 6, 6, '#888888');
      fillBox(g, x + 28, y - 34, 4, 28, '#888888');
      fillBox(g, x, y - 42, 60, 8, plateColor);
      fillBox(g, x + 10, y - 62, 40, 20, cakeColor);
      fillBox(g, x + 16, y - 72, 28, 10, '#ffffff');
      fillCircle(g, x + 30, y - 78, 5, '#ff5577');
    }
    const GOODS_PAINTERS = {
      shoes(g) {
        drawShelf(g, 110);
        drawShelf(g, 172);
        drawShelf(g, 234);
        const colors = ['#b04a40', '#4f7fa6', '#cf9a45', '#6f9a6a'];
        for (let row = 0; row < 3; row++) {
          const bottom = 110 + row * 62;
          for (let i = 0; i < 4; i++) {
            drawShoe(g, 18 + i * 58, bottom, colors[(i + row) % 4]);
          }
        }
      },
      clothes(g) {
        drawMannequin(g, 50, 236, '#8d4a4f', '#31435c', true);
        drawMannequin(g, 128, 236, '#e6ddca', '#4b5a4a', false);
        drawMannequin(g, 206, 236, '#c49a5c', '#57464f', true);
      },
      coffee(g) {
        drawShelf(g, 120);
        drawShelf(g, 180);
        const bagColors = ['#d9b85c', '#b04a40', '#6f9a6a', '#222222'];
        for (let i = 0; i < 6; i++) {
          drawCoffeeBag(g, 18 + i * 40, 120, bagColors[i % 4]);
        }
        const cupColors = ['#b04a40', '#4f7fa6', '#cf9a45', '#6f9a6a', '#8a6f95', '#bf7a45'];
        for (let i = 0; i < 6; i++) {
          drawCup(g, 20 + i * 40, 180, cupColors[i]);
        }
        fillBox(g, 24, 236 - 70, 54, 70, '#7a4a22');
        fillBox(g, 30, 236 - 78, 42, 10, '#333333');
        fillBox(g, 36, 236 - 58, 10, 16, '#cccccc');
        fillCircle(g, 62, 236 - 50, 8, '#d9b85c');
        drawJar(g, 104, 236, 52, '#8a5a2b');
        drawJar(g, 150, 236, 44, '#c98a3b');
        drawJar(g, 196, 236, 56, '#6b4423');
      },
      pastry(g) {
        drawShelf(g, 120);
        const boxColors = ['#b04a40', '#4f7fa6', '#6f9a6a', '#cf9a45', '#8a6f95', '#bf7a45', '#5f9a92'];
        for (let i = 0; i < 7; i++) {
          const x = 16 + i * 34;
          fillBox(g, x, 120 - 28, 28, 28, boxColors[i]);
          fillBox(g, x + 12, 120 - 28, 4, 28, '#ffffff');
        }
        drawCakeStand(g, 24, 236, '#ffffff', '#ff8fa3');
        drawCakeStand(g, 98, 236, '#d9b85c', '#a3d8ff');
        drawCakeStand(g, 172, 236, '#ffffff', '#ffe08a');
        for (let i = 0; i < 4; i++) {
          fillCircle(g, 40 + i * 8, 236 - 100, 5, '#5a3a22');
        }
        fillBox(g, 116, 236 - 100, 34, 12, '#cf9a45');
        fillBox(g, 116, 236 - 106, 34, 6, '#ffe08a');
        fillBox(g, 188, 236 - 100, 34, 12, '#b04a40');
        fillBox(g, 188, 236 - 106, 34, 6, '#ffffff');
      },
      cosmetics(g) {
        drawShelf(g, 110);
        drawShelf(g, 172);
        drawShelf(g, 234);
        const pastels = ['#ffb3ba', '#bae1ff', '#baffc9', '#ffffba', '#ffc9e3', '#d5c6ff'];
        const heights = [28, 40, 22, 44, 32, 38];
        for (let row = 0; row < 3; row++) {
          const bottom = 110 + row * 62;
          for (let i = 0; i < 4; i++) {
            const x = 20 + i * 58;
            if ((i + row) % 2 === 0) {
              drawBottle(g, x, bottom, heights[(i + row) % 6], pastels[(i + row) % 6]);
            } else {
              drawJar(g, x, bottom, heights[(i + row + 2) % 6], pastels[(i + row + 3) % 6]);
            }
          }
        }
      },
      phones(g) {
        fillBox(g, 12, 20, 90, 120, '#ffffff');
        fillCircle(g, 57, 80, 30, '#b04a40');
        fillCircle(g, 57, 80, 16, '#d9b85c');
        drawPhone(g, 130, 236, '#ff6b6b', '#ffa502');
        drawPhone(g, 178, 236, '#54a0ff', '#00d2d3');
        drawPhone(g, 226, 236, '#5f27cd', '#ff9ff3');
        drawShelf(g, 172);
        drawPhone(g, 20, 172, '#2ed573', '#1e90ff');
        drawPhone(g, 68, 172, '#ff4757', '#ffa502');
      },
      eyewear(g) {
        drawShelf(g, 110);
        drawShelf(g, 172);
        drawShelf(g, 234);
        const colors = [
          '#222222',
          '#b04a40',
          '#4f7fa6',
          '#cf9a45',
          '#6f9a6a',
          '#8a6f95',
          '#bf7a45',
          '#5f9a92',
          '#9a5536',
        ];
        let index = 0;
        for (let row = 0; row < 3; row++) {
          for (let i = 0; i < 3; i++) {
            drawGlasses(g, 24 + i * 80, 110 + row * 62, colors[index]);
            index++;
          }
        }
      },
      jewellery(g) {
        fillCircle(g, 60, 40, 26, '#fff2b2');
        fillCircle(g, 128, 40, 26, '#fff2b2');
        fillCircle(g, 196, 40, 26, '#fff2b2');
        for (let i = 0; i < 3; i++) {
          const x = 32 + i * 68;
          fillBox(g, x, 236 - 84, 40, 84, '#ffffff');
          fillBox(g, x + 6, 236 - 110, 28, 28, '#f2d7c9');
          fillCircle(g, x + 20, 236 - 122, 12, '#f2d7c9');
          g.strokeStyle = '#d4af37';
          g.lineWidth = 4;
          g.beginPath();
          g.arc(x + 20, 236 - 88, 14, 0.3, Math.PI - 0.3);
          g.stroke();
          fillCircle(g, x + 20, 236 - 76, 5, '#d4af37');
        }
        const cushionColors = ['#b04a40', '#4f7fa6', '#6f9a6a', '#8a6f95'];
        for (let i = 0; i < 4; i++) {
          const x = 20 + i * 60;
          fillBox(g, x, 236 - 14, 48, 14, cushionColors[i]);
          fillCircle(g, x + 24, 236 - 18, 7, '#d4af37');
          fillCircle(g, x + 24, 236 - 20, 3, '#ffffff');
        }
      },
      gifts(g) {
        drawShelf(g, 110);
        drawShelf(g, 172);
        fillBox(g, 104, 20, 48, 36, '#ff9f43');
        fillBox(g, 112, 16, 32, 6, '#ff6b81');
        fillBox(g, 24, 110 - 46, 28, 46, '#4f7fa6');
        fillBox(g, 62, 110 - 36, 28, 36, '#b04a40');
        fillBox(g, 108, 110 - 40, 32, 40, '#d9b85c');
        fillBox(g, 152, 110 - 28, 28, 28, '#6f9a6a');
        fillBox(g, 196, 110 - 42, 30, 42, '#8a6f95');
        fillBox(g, 24, 172 - 34, 34, 34, '#b04a40');
        fillBox(g, 70, 172 - 30, 30, 30, '#4f7fa6');
        fillBox(g, 116, 172 - 36, 32, 36, '#cf9a45');
        fillBox(g, 164, 172 - 28, 28, 28, '#6f9a6a');
        fillBox(g, 206, 172 - 32, 30, 32, '#bf7a45');
        fillBox(g, 52, 236 - 34, 26, 34, '#baffc9');
        fillCircle(g, 65, 236 - 38, 6, '#ff6b81');
        fillBox(g, 150, 236 - 28, 22, 28, '#ffb3ba');
        fillCircle(g, 161, 236 - 32, 5, '#d9b85c');
      },
      books(g) {
        drawShelf(g, 110);
        drawShelf(g, 172);
        drawShelf(g, 234);
        const colors = [
          '#b04a40',
          '#4f7fa6',
          '#6f9a6a',
          '#cf9a45',
          '#8a6f95',
          '#bf7a45',
          '#5f9a92',
          '#9a5536',
        ];
        const heights = [46, 54, 40, 50, 44, 56];
        for (let row = 0; row < 3; row++) {
          let x = 18;
          for (let i = 0; i < 6; i++) {
            const width = 22 + (i % 3) * 4;
            drawBookSpine(g, x, 110 + row * 62, width, heights[(i + row) % 6], colors[(i + row * 2) % 8]);
            x += width + 6;
          }
        }
        fillBox(g, 30, 236 - 58, 48, 58, '#b04a40');
        fillBox(g, 96, 236 - 50, 48, 50, '#4f7fa6');
        fillBox(g, 162, 236 - 56, 48, 56, '#6f9a6a');
        fillBox(g, 36, 236 - 52, 36, 8, '#ffffff');
        fillBox(g, 102, 236 - 44, 36, 8, '#ffffff');
        fillBox(g, 168, 236 - 50, 36, 8, '#ffffff');
      },
      sports(g) {
        drawShelf(g, 92);
        drawShoe(g, 22, 92, '#3f7fb0');
        drawShoe(g, 84, 92, '#c8783a');
        drawShoe(g, 146, 92, '#5d9a63');
        drawJersey(g, 70, 112, '#b04138');
        drawJersey(g, 150, 112, '#f0efe9');
        drawFootball(g, 42, 212);
        drawRacket(g, 212, 150);
      },
      groceries(g) {
        const fruit = ['#c0392b', '#d98e2b', '#6f9a3a', '#d9c04a'];
        drawShelf(g, 76);
        drawShelf(g, 136);
        for (let item = 0; item < 8; item++) {
          drawJar(g, 16 + item * 29, 76, 32, fruit[item % 4]);
          drawBottle(g, 18 + item * 29, 136, 46, fruit[(item + 2) % 4]);
        }
        for (let crate = 0; crate < 4; crate++) {
          const left = 14 + crate * 59;
          for (let piece = 0; piece < 12; piece++)
            fillCircle(g, left + 7 + (piece % 6) * 8, 196 - Math.floor(piece / 6) * 8, 6, fruit[crate]);
          fillBox(g, left, 198, 54, 36, '#8a6a44');
          fillBox(g, left, 214, 54, 3, '#6b5034');
        }
      },
      toys(g) {
        const colors = ['#b04a40', '#4f7fa6', '#d9b85c', '#6f9a6a'];
        drawShelf(g, 92);
        for (let block = 0; block < 9; block++)
          fillBox(
            g,
            20 + (block % 5) * 24 + (block > 4 ? 12 : 0),
            block > 4 ? 48 : 70,
            22,
            22,
            colors[block % 4],
          );
        fillCircle(g, 204, 66, 25, '#b04a40');
        fillBox(g, 180, 62, 49, 8, '#f0ead8');
        for (const x of [60, 176]) {
          for (const side of [-1, 1]) fillCircle(g, x + side * 22, 138, 12, '#9a6f45');
          fillCircle(g, x, 156, 28, '#a87b4e');
          fillCircle(g, x, 206, 34, '#a87b4e');
          fillCircle(g, x, 166, 11, '#dcc39c');
          for (const side of [-1, 1]) fillCircle(g, x + side * 10, 150, 3, '#26231f');
        }
      },
      electronics(g) {
        drawShelf(g, 128);
        for (const [x, color] of [
          [16, '#3f6f96'],
          [134, '#7f5f8f'],
        ]) {
          fillBox(g, x, 52, 106, 66, '#1d1f21');
          fillBox(g, x + 4, 56, 98, 56, color);
          fillBox(g, x + 4, 92, 98, 20, '#00000044');
          fillBox(g, x + 40, 118, 26, 10, '#2b2d30');
        }
        for (const x of [22, 96, 170]) {
          fillBox(g, x, 176, 62, 60, '#e7e7e3');
          fillCircle(g, x + 31, 208, 20, '#8d979c');
          fillCircle(g, x + 31, 208, 14, '#37444b');
        }
      },
      outdoor(g) {
        drawBackpack(g, 24, 120, '#b9652f');
        drawBackpack(g, 84, 120, '#3f6f78');
        drawShelf(g, 120);
        drawTent(g, 74, 236);
        drawBoot(g, 168, 236, '#6a4a30');
        drawBoot(g, 204, 236, '#6a4a30');
        drawRope(g, 196, 84);
      },
    };

    const GOODS_CELL_PX = 256;
    const GOODS_COLUMNS = 4;
    const GOODS_ROWS = 4;
    const CELL_MARGIN = 0.004;
    const FONTS = {
      sans: 'bold {size}px Arial, sans-serif',
      serif: 'bold {size}px Georgia, serif',
      script: 'italic bold {size}px Georgia, serif',
    };
    const SIGN_PIXELS_PER_METRE = 110;
    const SIGN_PADDING_PX = 4;

    // Depths in metres in front of the wall. The front covers the plain ground floor of the facade kit
    const FRONT_DEPTH = 0.24;
    const GLASS_DEPTH = FRONT_DEPTH + 0.01;
    const FRAME_DEPTH = FRONT_DEPTH + 0.07;
    const BOARD_DEPTH = FRONT_DEPTH + 0.1;
    const PIER_WIDTH = 0.34;
    const FRAME_WIDTH = 0.07;
    const BOARD_HEIGHT = 0.56;
    const LETTER_HEIGHT = 0.46;
    const DOOR_SILL = 0.06;
    const AWNING_REACH = 1.35;
    const AWNING_DROP = 0.5;
    // The arch of the facade kit is 1 wide and 1.9 high, its round part takes 0.5 of the height
    const KIT_ARCH_HEIGHT = 1.9;
    const ARCH_ROUND_SHARE = 0.5 / KIT_ARCH_HEIGHT;
    const DOOR_HANDLE_COLOR = '#cbb886';
    const METAL_COLOR = '#2a2c2e';

    const colorNumber = (color) => new T.Color(color).getHex();

    function paintGoodsBackground(g) {
      const light = g.createLinearGradient(0, 0, 0, GOODS_CELL_PX);
      light.addColorStop(0, '#8d8068');
      light.addColorStop(1, '#4a4238');
      g.fillStyle = light;
      g.fillRect(0, 0, GOODS_CELL_PX, GOODS_CELL_PX);
      for (const x of [45, 128, 211]) {
        const glow = g.createRadialGradient(x, 12, 2, x, 12, 90);
        glow.addColorStop(0, '#ffe9bccc');
        glow.addColorStop(1, '#ffe9bc00');
        g.fillStyle = glow;
        g.fillRect(x - 90, 0, 180, 110);
      }
      fillBox(g, 0, 236, GOODS_CELL_PX, 20, '#6b5a46');
    }

    // A closed shop: the glass is covered with white paper from the inside
    function paintEmptyShop(g) {
      fillBox(g, 0, 0, GOODS_CELL_PX, GOODS_CELL_PX, '#d9d5cb');
      for (const x of [64, 128, 192]) fillBox(g, x, 0, 2, GOODS_CELL_PX, '#bdb8ac');
      fillBox(g, 78, 84, 100, 70, '#ffffff');
      g.fillStyle = '#3a342c';
      g.font = 'bold 15px Georgia';
      g.textAlign = 'center';
      g.fillText('Geschlossen', 128, 114);
      g.font = '11px Georgia';
      g.fillText('Danke für Ihre Treue', 128, 134);
    }

    const goodsNames = [...Object.keys(GOODS_PAINTERS), 'empty'];
    const goodsMaterial = placed(
      tex(GOODS_COLUMNS * GOODS_CELL_PX, GOODS_ROWS * GOODS_CELL_PX, (g) => {
        goodsNames.forEach((name, index) => {
          g.save();
          g.translate(
            (index % GOODS_COLUMNS) * GOODS_CELL_PX,
            Math.floor(index / GOODS_COLUMNS) * GOODS_CELL_PX,
          );
          g.beginPath();
          g.rect(0, 0, GOODS_CELL_PX, GOODS_CELL_PX);
          g.clip();
          paintGoodsBackground(g);
          const paint = GOODS_PAINTERS[name] || paintEmptyShop;
          paint.call(GOODS_PAINTERS, g);
          g.restore();
        });
      }),
    );
    goodsMaterial.roughness = 0.4;

    function goodsArea(name) {
      const index = Math.max(0, goodsNames.indexOf(name));
      const left = (index % GOODS_COLUMNS) / GOODS_COLUMNS;
      const top = 1 - Math.floor(index / GOODS_COLUMNS) / GOODS_ROWS;
      return {
        left: left + CELL_MARGIN,
        right: left + 1 / GOODS_COLUMNS - CELL_MARGIN,
        top: top - CELL_MARGIN,
        bottom: top - 1 / GOODS_ROWS + CELL_MARGIN,
      };
    }

    // All lettering of a place shares one picture, so that it costs one draw call
    function createSignSheet(widthPx, heightPx) {
      const canvas = document.createElement('canvas');
      canvas.width = widthPx;
      canvas.height = heightPx;
      const g = canvas.getContext('2d');
      const texture = releaseCanvasAfterUpload(new T.CanvasTexture(canvas));
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
      const material = placed(texture);
      material.alphaTest = 0.4;
      // Any value below 1 keeps merge.js from copying the sheet again
      material.roughness = 0.9;
      const known = new Map();
      const cursor = { x: 0, y: 0, rowHeight: 0 };

      function reserve(width, height) {
        if (cursor.x + width > widthPx) {
          cursor.x = 0;
          cursor.y += cursor.rowHeight;
          cursor.rowHeight = 0;
        }
        const spot = { x: cursor.x, y: cursor.y };
        cursor.x += width;
        cursor.rowHeight = Math.max(cursor.rowHeight, height);
        if (spot.y + height > heightPx) console.warn('Sign sheet is full');
        return spot;
      }

      // draw(g, width, height) paints in pixels from the top left corner
      function add(key, widthMetres, heightMetres, draw) {
        if (known.has(key)) return known.get(key);
        const width = Math.round(widthMetres * SIGN_PIXELS_PER_METRE);
        const height = Math.round(heightMetres * SIGN_PIXELS_PER_METRE);
        const spot = reserve(width + 2 * SIGN_PADDING_PX, height + 2 * SIGN_PADDING_PX);
        g.save();
        g.translate(spot.x + SIGN_PADDING_PX, spot.y + SIGN_PADDING_PX);
        draw(g, width, height);
        g.restore();
        const area = {
          left: (spot.x + SIGN_PADDING_PX) / widthPx,
          right: (spot.x + SIGN_PADDING_PX + width) / widthPx,
          top: 1 - (spot.y + SIGN_PADDING_PX) / heightPx,
          bottom: 1 - (spot.y + SIGN_PADDING_PX + height) / heightPx,
        };
        known.set(key, area);
        return area;
      }

      // Lines of text centred on a board; without a board colour the background stays clear
      function addText({ text, color, textColor, font = 'sans', width, height }) {
        const key = [text, color, textColor, font, width, height].join('|');
        return add(key, width, height, (context, widthInPixels, heightInPixels) => {
          if (color) fillBox(context, -2, -2, widthInPixels + 4, heightInPixels + 4, color);
          const lines = text.split('\n');
          const lineHeight = heightInPixels / lines.length;
          context.fillStyle = textColor;
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.font = FONTS[font].replace('{size}', Math.round(lineHeight * 0.74));
          lines.forEach((line, index) => {
            context.fillText(line, widthInPixels / 2, (index + 0.53) * lineHeight, widthInPixels * 0.92);
          });
        });
      }

      return { material, add, addText };
    }

    // Corners from the bottom left, counter-clockwise
    function texturedQuad(material, corners, area) {
      const [a, b, c, d] = corners;
      const { left, right, top, bottom } = area;
      tri(material, a, b, c, [left, bottom, right, bottom, right, top]);
      tri(material, a, c, d, [left, bottom, right, top, left, top]);
    }

    // A picture flat on a wall: frame is the result of wandRahmen
    function wallPicture(frame, material, area, centre, y, width, height, depth) {
      const left = centre - width / 2;
      const right = centre + width / 2;
      const corners = [
        frame.pt(left, y - height / 2, depth),
        frame.pt(right, y - height / 2, depth),
        frame.pt(right, y + height / 2, depth),
        frame.pt(left, y + height / 2, depth),
      ];
      texturedQuad(material, corners, area);
    }

    // A box whose front face lies `front` metres before the wall. The boxes of the kit are centred on their depth
    function addBox(frame, along, y, front, width, height, thickness, color, kind = 'part') {
      frame.add(kind, along, y, front - thickness / 2, width, height, thickness, colorNumber(color));
    }

    // A board at a right angle to the wall, readable from both sides
    function hangingBoard(frame, sheet, sign, along, y) {
      const near = FRONT_DEPTH + 0.18;
      const far = near + sign.width;
      const area = sheet.addText(sign);
      const halfHeight = sign.height / 2;
      const halfThickness = 0.04;
      addBox(frame, along, y, far, 0.07, sign.height, sign.width, sign.color);
      addBox(frame, along, y + halfHeight + 0.06, far - 0.1, 0.04, 0.04, far - 0.1, METAL_COLOR, 'trim');
      for (const side of [-1, 1]) {
        const from = side > 0 ? far : near;
        const to = side > 0 ? near : far;
        const offset = along + side * halfThickness;
        const corners = [
          frame.pt(offset, y - halfHeight, from),
          frame.pt(offset, y - halfHeight, to),
          frame.pt(offset, y + halfHeight, to),
          frame.pt(offset, y + halfHeight, from),
        ];
        texturedQuad(sheet.material, corners, area);
      }
    }

    const awningMaterials = new Map();

    function awningMaterial(color) {
      if (!awningMaterials.has(color)) awningMaterials.set(color, placed(null, colorNumber(color)));
      return awningMaterials.get(color);
    }

    function addAwning(frame, left, right, top, color) {
      const inner = FRONT_DEPTH + 0.12;
      const outer = inner + AWNING_REACH;
      quad(
        awningMaterial(color),
        frame.pt(left, top - AWNING_DROP, outer),
        frame.pt(right, top - AWNING_DROP, outer),
        frame.pt(right, top, inner),
        frame.pt(left, top, inner),
        1,
        1,
      );
      addBox(
        frame,
        (left + right) / 2,
        top - AWNING_DROP - 0.11,
        outer + 0.02,
        right - left,
        0.24,
        0.03,
        color,
      );
    }

    function addGlassBay(frame, bay, front) {
      const { centre, width, isDoor, goods } = bay;
      const bottom = isDoor ? DOOR_SILL : front.plinthHeight;
      const top = front.height - BOARD_HEIGHT - 0.2;
      const middle = (bottom + top) / 2;
      const height = top - bottom;
      const { frameColor } = front;
      wallPicture(frame, goodsMaterial, goodsArea(goods), centre, middle, width, height, GLASS_DEPTH);
      for (const y of [bottom + FRAME_WIDTH / 2, top])
        addBox(frame, centre, y, FRAME_DEPTH, width + FRAME_WIDTH, FRAME_WIDTH, 0.08, frameColor);
      const posts = isDoor ? [-0.5, -0.2, 0.2, 0.5] : width > 2.3 ? [-0.5, 0, 0.5] : [-0.5, 0.5];
      for (const post of posts)
        addBox(frame, centre + post * width, middle, FRAME_DEPTH, FRAME_WIDTH, height, 0.08, frameColor);
      if (isDoor)
        addBox(
          frame,
          centre + 0.12 * width,
          1.1,
          FRAME_DEPTH + 0.05,
          0.04,
          0.5,
          0.05,
          DOOR_HANDLE_COLOR,
          'trim',
        );
    }

    // The round part above the spring line is plain glass, the goods stand below it
    function addArchBay(frame, bay, front) {
      const { centre, isDoor, goods } = bay;
      const width = bay.width * 0.86;
      const bottom = isDoor ? DOOR_SILL : front.plinthHeight;
      const top = front.height - 0.35;
      const middle = (bottom + top) / 2;
      const height = top - bottom;
      const spring = top - height * ARCH_ROUND_SHARE;
      const { frameColor } = front;
      const trimColor = colorNumber(front.archColor || front.wallColor);
      frame.add('arch', centre, middle, GLASS_DEPTH, width, height / KIT_ARCH_HEIGHT, 1, 0x9fb0b4);
      frame.add('ring', centre, middle, FRONT_DEPTH - 0.03, width, height / KIT_ARCH_HEIGHT, 1, trimColor);
      wallPicture(
        frame,
        goodsMaterial,
        goodsArea(goods),
        centre,
        (bottom + spring) / 2,
        width,
        spring - bottom,
        GLASS_DEPTH + 0.01,
      );
      addBox(frame, centre, spring, FRAME_DEPTH, width, FRAME_WIDTH, 0.08, frameColor);
      addBox(frame, centre, middle, FRAME_DEPTH, FRAME_WIDTH, height, 0.08, frameColor);
      if (isDoor)
        addBox(
          frame,
          centre + 0.12 * width,
          1.1,
          FRAME_DEPTH + 0.05,
          0.04,
          0.5,
          0.05,
          DOOR_HANDLE_COLOR,
          'trim',
        );
    }

    // Width in metres that suits a text of this length
    const signWidth = (text, limit) => Math.min(limit, Math.max(1.2, text.length * 0.34));

    function addShopSigns(frame, front, sheet, shops, isMain) {
      const boardY = front.height - 0.14 - BOARD_HEIGHT / 2;
      for (const { shop, left, right } of shops) {
        const width = right - left;
        const centre = (left + right) / 2;
        if (front.style !== 'arches')
          addBox(frame, centre, boardY, BOARD_DEPTH, width - 0.12, BOARD_HEIGHT, 0.1, shop.signColor);
        if (shop.sign) {
          const textWidth = signWidth(shop.sign, width * 0.84);
          const area = sheet.addText({
            text: shop.sign,
            color: shop.signColor,
            textColor: shop.textColor,
            font: shop.font,
            width: textWidth,
            height: LETTER_HEIGHT,
          });
          wallPicture(
            frame,
            sheet.material,
            area,
            centre,
            boardY,
            textWidth,
            LETTER_HEIGHT,
            BOARD_DEPTH + 0.012,
          );
        }
        if (shop.awningColor)
          addAwning(frame, left + 0.25, right - 0.25, front.height - BOARD_HEIGHT - 0.16, shop.awningColor);
        if (isMain && shop.hangingSign)
          hangingBoard(
            frame,
            sheet,
            shop.hangingSign,
            shop.hangingAt === 'right' ? right - 0.4 : left + 0.4,
            front.height + 0.1,
          );
      }
    }

    // Shops side by side, each with its share of the front
    function divideFront(front, length) {
      const total = front.shops.reduce((sum, shop) => sum + (shop.share || 1), 0);
      let left = -length / 2;
      return front.shops.map((shop) => {
        const right = left + (length * (shop.share || 1)) / total;
        const part = { shop, left, right };
        left = right;
        return part;
      });
    }

    // Draws the ground floor of one wall. front: entry of the content file, isMain: false for the narrow sides of a house
    function build(frame, front, sheet, isMain = true) {
      const length = frame.l;
      const { wallColor } = front;
      const shops = divideFront(front, length);
      addBox(frame, 0, front.height / 2, FRONT_DEPTH, length, front.height, FRONT_DEPTH, wallColor);
      addBox(frame, 0, front.height, FRONT_DEPTH + 0.16, length + 0.1, 0.12, 0.4, wallColor);
      addBox(
        frame,
        0,
        front.plinthHeight / 2 - 0.3,
        FRONT_DEPTH + 0.05,
        length,
        front.plinthHeight + 0.5,
        0.06,
        front.plinthColor || '#8a857b',
      );
      const count = Math.max(1, Math.round(length / front.bayWidth));
      const step = length / count;
      const doors = isMain ? [].concat(front.doorBay) : [];
      for (let index = 0; index < count; index++) {
        const centre = (index + 0.5) * step - length / 2;
        const { shop } = shops.find((part) => centre < part.right) || shops[shops.length - 1];
        const bay = { centre, width: step - PIER_WIDTH, isDoor: doors.includes(index), goods: shop.goods };
        if (front.style === 'arches') addArchBay(frame, bay, front);
        else addGlassBay(frame, bay, front);
      }
      addShopSigns(frame, front, sheet, shops, isMain);
    }

    return {
      build,
      addBox,
      createSignSheet,
      texturedQuad,
      wallPicture,
      goodsMaterial,
      goodsArea,
      colorNumber,
      fillBox,
    };
  })();
}
