// Shop windows, home. All drawings are made by the game itself
import { at, type GoodsBrush } from './goods-brush';
import { paintBookSpine, paintPhone, paintShelf } from './goods-things';

export function paintPhones(brush: GoodsBrush): void {
  brush.box(12, 20, 90, 120, '#ffffff');
  brush.circle(57, 80, 30, '#b04a40');
  brush.circle(57, 80, 16, '#d9b85c');
  paintPhone(brush, 130, 236, '#ff6b6b', '#ffa502');
  paintPhone(brush, 178, 236, '#54a0ff', '#00d2d3');
  paintPhone(brush, 226, 236, '#5f27cd', '#ff9ff3');
  paintShelf(brush, 172);
  paintPhone(brush, 20, 172, '#2ed573', '#1e90ff');
  paintPhone(brush, 68, 172, '#ff4757', '#ffa502');
}

export function paintGifts(brush: GoodsBrush): void {
  paintShelf(brush, 110);
  paintShelf(brush, 172);
  brush.box(104, 20, 48, 36, '#ff9f43');
  brush.box(112, 16, 32, 6, '#ff6b81');
  brush.box(24, 110 - 46, 28, 46, '#4f7fa6');
  brush.box(62, 110 - 36, 28, 36, '#b04a40');
  brush.box(108, 110 - 40, 32, 40, '#d9b85c');
  brush.box(152, 110 - 28, 28, 28, '#6f9a6a');
  brush.box(196, 110 - 42, 30, 42, '#8a6f95');
  brush.box(24, 172 - 34, 34, 34, '#b04a40');
  brush.box(70, 172 - 30, 30, 30, '#4f7fa6');
  brush.box(116, 172 - 36, 32, 36, '#cf9a45');
  brush.box(164, 172 - 28, 28, 28, '#6f9a6a');
  brush.box(206, 172 - 32, 30, 32, '#bf7a45');
  brush.box(52, 236 - 34, 26, 34, '#baffc9');
  brush.circle(65, 236 - 38, 6, '#ff6b81');
  brush.box(150, 236 - 28, 22, 28, '#ffb3ba');
  brush.circle(161, 236 - 32, 5, '#d9b85c');
}

export function paintBooks(brush: GoodsBrush): void {
  paintShelf(brush, 110);
  paintShelf(brush, 172);
  paintShelf(brush, 234);
  const colors = ['#b04a40', '#4f7fa6', '#6f9a6a', '#cf9a45', '#8a6f95', '#bf7a45', '#5f9a92', '#9a5536'];
  const heights = [46, 54, 40, 50, 44, 56];
  for (let row = 0; row < 3; row++) {
    let x = 18;
    for (let i = 0; i < 6; i++) {
      const width = 22 + (i % 3) * 4;
      paintBookSpine(brush, x, 110 + row * 62, [width, at(heights, i + row)], at(colors, i + row * 2));
      x += width + 6;
    }
  }
  brush.box(30, 236 - 58, 48, 58, '#b04a40');
  brush.box(96, 236 - 50, 48, 50, '#4f7fa6');
  brush.box(162, 236 - 56, 48, 56, '#6f9a6a');
  brush.box(36, 236 - 52, 36, 8, '#ffffff');
  brush.box(102, 236 - 44, 36, 8, '#ffffff');
  brush.box(168, 236 - 50, 36, 8, '#ffffff');
}

export function paintToys(brush: GoodsBrush): void {
  const colors = ['#b04a40', '#4f7fa6', '#d9b85c', '#6f9a6a'];
  paintShelf(brush, 92);
  for (let block = 0; block < 9; block++)
    brush.box(20 + (block % 5) * 24 + (block > 4 ? 12 : 0), block > 4 ? 48 : 70, 22, 22, at(colors, block));
  brush.circle(204, 66, 25, '#b04a40');
  brush.box(180, 62, 49, 8, '#f0ead8');
  for (const x of [60, 176]) {
    for (const side of [-1, 1]) brush.circle(x + side * 22, 138, 12, '#9a6f45');
    brush.circle(x, 156, 28, '#a87b4e');
    brush.circle(x, 206, 34, '#a87b4e');
    brush.circle(x, 166, 11, '#dcc39c');
    for (const side of [-1, 1]) brush.circle(x + side * 10, 150, 3, '#26231f');
  }
}

export function paintElectronics(brush: GoodsBrush): void {
  paintShelf(brush, 128);
  for (const [x, color] of [
    [16, '#3f6f96'],
    [134, '#7f5f8f'],
  ] as const) {
    brush.box(x, 52, 106, 66, '#1d1f21');
    brush.box(x + 4, 56, 98, 56, color);
    brush.box(x + 4, 92, 98, 20, '#00000044');
    brush.box(x + 40, 118, 26, 10, '#2b2d30');
  }
  for (const x of [22, 96, 170]) {
    brush.box(x, 176, 62, 60, '#e7e7e3');
    brush.circle(x + 31, 208, 20, '#8d979c');
    brush.circle(x + 31, 208, 14, '#37444b');
  }
}
