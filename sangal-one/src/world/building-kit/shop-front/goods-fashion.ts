// Shop windows, fashion. All drawings are made by the game itself
import { at, type GoodsBrush } from './goods-brush';
import {
  paintBackpack,
  paintBoot,
  paintBottle,
  paintFootball,
  paintGlasses,
  paintJar,
  paintJersey,
  paintMannequin,
  paintRacket,
  paintRope,
  paintShelf,
  paintShoe,
  paintTent,
} from './goods-things';

export function paintShoes(brush: GoodsBrush): void {
  paintShelf(brush, 110);
  paintShelf(brush, 172);
  paintShelf(brush, 234);
  const colors = ['#b04a40', '#4f7fa6', '#cf9a45', '#6f9a6a'];
  for (let row = 0; row < 3; row++) {
    const bottom = 110 + row * 62;
    for (let i = 0; i < 4; i++) {
      paintShoe(brush, 18 + i * 58, bottom, at(colors, i + row));
    }
  }
}

export function paintClothes(brush: GoodsBrush): void {
  paintMannequin(brush, 50, 236, { top: '#8d4a4f', bottom: '#31435c', hasSkirt: true });
  paintMannequin(brush, 128, 236, { top: '#e6ddca', bottom: '#4b5a4a', hasSkirt: false });
  paintMannequin(brush, 206, 236, { top: '#c49a5c', bottom: '#57464f', hasSkirt: true });
}

export function paintCosmetics(brush: GoodsBrush): void {
  paintShelf(brush, 110);
  paintShelf(brush, 172);
  paintShelf(brush, 234);
  const pastels = ['#ffb3ba', '#bae1ff', '#baffc9', '#ffffba', '#ffc9e3', '#d5c6ff'];
  const heights = [28, 40, 22, 44, 32, 38];
  for (let row = 0; row < 3; row++) {
    const bottom = 110 + row * 62;
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 58;
      if ((i + row) % 2 === 0) {
        paintBottle(brush, x, bottom, at(heights, i + row), at(pastels, i + row));
      } else {
        paintJar(brush, x, bottom, at(heights, i + row + 2), at(pastels, i + row + 3));
      }
    }
  }
}

export function paintEyewear(brush: GoodsBrush): void {
  paintShelf(brush, 110);
  paintShelf(brush, 172);
  paintShelf(brush, 234);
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
      paintGlasses(brush, 24 + i * 80, 110 + row * 62, at(colors, index));
      index++;
    }
  }
}

export function paintJewellery(brush: GoodsBrush): void {
  const { context } = brush;
  brush.circle(60, 40, 26, '#fff2b2');
  brush.circle(128, 40, 26, '#fff2b2');
  brush.circle(196, 40, 26, '#fff2b2');
  for (let i = 0; i < 3; i++) {
    const x = 32 + i * 68;
    brush.box(x, 236 - 84, 40, 84, '#ffffff');
    brush.box(x + 6, 236 - 110, 28, 28, '#f2d7c9');
    brush.circle(x + 20, 236 - 122, 12, '#f2d7c9');
    context.strokeStyle = '#d4af37';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(x + 20, 236 - 88, 14, 0.3, Math.PI - 0.3);
    context.stroke();
    brush.circle(x + 20, 236 - 76, 5, '#d4af37');
  }
  const cushionColors = ['#b04a40', '#4f7fa6', '#6f9a6a', '#8a6f95'];
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 60;
    brush.box(x, 236 - 14, 48, 14, at(cushionColors, i));
    brush.circle(x + 24, 236 - 18, 7, '#d4af37');
    brush.circle(x + 24, 236 - 20, 3, '#ffffff');
  }
}

export function paintSports(brush: GoodsBrush): void {
  paintShelf(brush, 92);
  paintShoe(brush, 22, 92, '#3f7fb0');
  paintShoe(brush, 84, 92, '#c8783a');
  paintShoe(brush, 146, 92, '#5d9a63');
  paintJersey(brush, 70, 112, '#b04138');
  paintJersey(brush, 150, 112, '#f0efe9');
  paintFootball(brush, 42, 212);
  paintRacket(brush, 212, 150);
}

export function paintOutdoor(brush: GoodsBrush): void {
  paintBackpack(brush, 24, 120, '#b9652f');
  paintBackpack(brush, 84, 120, '#3f6f78');
  paintShelf(brush, 120);
  paintTent(brush, 74, 236);
  paintBoot(brush, 168, 236, '#6a4a30');
  paintBoot(brush, 204, 236, '#6a4a30');
  paintRope(brush, 196, 84);
}
