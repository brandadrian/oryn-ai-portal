// Shop windows, food. All drawings are made by the game itself
import { at, type GoodsBrush } from './goods-brush';
import { paintBottle, paintCakeStand, paintCoffeeBag, paintCup, paintJar, paintShelf } from './goods-things';

export function paintCoffee(brush: GoodsBrush): void {
  paintShelf(brush, 120);
  paintShelf(brush, 180);
  const bagColors = ['#d9b85c', '#b04a40', '#6f9a6a', '#222222'];
  for (let i = 0; i < 6; i++) {
    paintCoffeeBag(brush, 18 + i * 40, 120, at(bagColors, i));
  }
  const cupColors = ['#b04a40', '#4f7fa6', '#cf9a45', '#6f9a6a', '#8a6f95', '#bf7a45'];
  for (let i = 0; i < 6; i++) {
    paintCup(brush, 20 + i * 40, 180, at(cupColors, i));
  }
  brush.box(24, 236 - 70, 54, 70, '#7a4a22');
  brush.box(30, 236 - 78, 42, 10, '#333333');
  brush.box(36, 236 - 58, 10, 16, '#cccccc');
  brush.circle(62, 236 - 50, 8, '#d9b85c');
  paintJar(brush, 104, 236, 52, '#8a5a2b');
  paintJar(brush, 150, 236, 44, '#c98a3b');
  paintJar(brush, 196, 236, 56, '#6b4423');
}

export function paintPastry(brush: GoodsBrush): void {
  paintShelf(brush, 120);
  const boxColors = ['#b04a40', '#4f7fa6', '#6f9a6a', '#cf9a45', '#8a6f95', '#bf7a45', '#5f9a92'];
  for (let i = 0; i < 7; i++) {
    const x = 16 + i * 34;
    brush.box(x, 120 - 28, 28, 28, at(boxColors, i));
    brush.box(x + 12, 120 - 28, 4, 28, '#ffffff');
  }
  paintCakeStand(brush, 24, 236, '#ffffff', '#ff8fa3');
  paintCakeStand(brush, 98, 236, '#d9b85c', '#a3d8ff');
  paintCakeStand(brush, 172, 236, '#ffffff', '#ffe08a');
  for (let i = 0; i < 4; i++) {
    brush.circle(40 + i * 8, 236 - 100, 5, '#5a3a22');
  }
  brush.box(116, 236 - 100, 34, 12, '#cf9a45');
  brush.box(116, 236 - 106, 34, 6, '#ffe08a');
  brush.box(188, 236 - 100, 34, 12, '#b04a40');
  brush.box(188, 236 - 106, 34, 6, '#ffffff');
}

export function paintGroceries(brush: GoodsBrush): void {
  const fruit = ['#c0392b', '#d98e2b', '#6f9a3a', '#d9c04a'];
  paintShelf(brush, 76);
  paintShelf(brush, 136);
  for (let item = 0; item < 8; item++) {
    paintJar(brush, 16 + item * 29, 76, 32, at(fruit, item));
    paintBottle(brush, 18 + item * 29, 136, 46, at(fruit, item + 2));
  }
  for (let crate = 0; crate < 4; crate++) {
    const left = 14 + crate * 59;
    for (let piece = 0; piece < 12; piece++)
      brush.circle(left + 7 + (piece % 6) * 8, 196 - Math.floor(piece / 6) * 8, 6, at(fruit, crate));
    brush.box(left, 198, 54, 36, '#8a6a44');
    brush.box(left, 214, 54, 3, '#6b5034');
  }
}
