// Single things that stand in shop windows. `x` is the left edge and `y` the surface they stand on, unless stated otherwise
import type { GoodsBrush } from './goods-brush';

export function paintShelf(brush: GoodsBrush, y: number): void {
  brush.box(10, y, 236, 5, '#d8cdb8');
}
export function paintShoe(brush: GoodsBrush, x: number, y: number, color: string): void {
  brush.box(x, y - 24, 18, 12, color);
  brush.box(x + 18, y - 16, 28, 10, color);
  brush.box(x + 8, y - 28, 10, 8, color);
  brush.box(x, y - 6, 46, 6, '#ffffff');
  brush.box(x + 28, y - 22, 12, 3, '#ffffff');
}
interface Clothes {
  top: string;
  bottom: string;
  hasSkirt: boolean;
}

/** `x` is the middle of the figure. */
export function paintMannequin(
  brush: GoodsBrush,
  x: number,
  y: number,
  { top, bottom, hasSkirt }: Clothes,
): void {
  const skin = '#d9c6b2';
  brush.box(x - 2, y - 60, 4, 60, '#8a8a8a');
  brush.box(x - 16, y - 4, 32, 4, '#8a8a8a');
  brush.box(x - 5, y - 196, 10, 20, skin);
  brush.shape(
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
    top,
  );
  if (hasSkirt) {
    brush.shape(
      [
        [x - 15, y - 112],
        [x + 15, y - 112],
        [x + 27, y - 46],
        [x - 27, y - 46],
      ],
      bottom,
    );
    return;
  }
  brush.shape(
    [
      [x - 16, y - 112],
      [x + 16, y - 112],
      [x + 18, y - 26],
      [x + 5, y - 26],
      [x, y - 92],
      [x - 5, y - 26],
      [x - 18, y - 26],
    ],
    bottom,
  );
}
/** `x` is the middle, `y` the top of the hanger. */
export function paintJersey(brush: GoodsBrush, x: number, y: number, color: string): void {
  brush.box(x - 1, y, 2, 10, '#8a8a8a');
  brush.shape(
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
  brush.box(x - 20, y + 52, 40, 8, '#2f3f57');
}
export function paintFootball(brush: GoodsBrush, x: number, y: number): void {
  brush.circle(x, y, 24, '#f2f1ec');
  for (const [right, down] of [
    [0, 0],
    [-16, -12],
    [16, -12],
    [-12, 16],
    [12, 16],
  ] as const)
    brush.circle(x + right, y + down, 6, '#26282a');
}
export function paintRacket(brush: GoodsBrush, x: number, y: number): void {
  const { context } = brush;
  context.strokeStyle = '#3a5a86';
  context.lineWidth = 5;
  context.beginPath();
  context.ellipse(x, y, 20, 27, 0, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = '#e9e6da55';
  context.fill();
  brush.box(x - 3, y + 27, 6, 58, '#3a3a3a');
}
export function paintBackpack(brush: GoodsBrush, x: number, y: number, color: string): void {
  brush.box(x, y - 62, 42, 62, color);
  brush.box(x + 4, y - 74, 34, 16, '#2f3330');
  brush.box(x + 7, y - 30, 28, 24, '#00000033');
  brush.box(x + 19, y - 58, 4, 22, '#e0d6bf');
}
export function paintTent(brush: GoodsBrush, x: number, y: number): void {
  brush.shape(
    [
      [x - 62, y],
      [x, y - 88],
      [x + 62, y],
    ],
    '#c9742e',
  );
  brush.shape(
    [
      [x - 20, y],
      [x, y - 62],
      [x + 20, y],
    ],
    '#3a3630',
  );
}
export function paintBoot(brush: GoodsBrush, x: number, y: number, color: string): void {
  brush.box(x, y - 40, 18, 36, color);
  brush.box(x, y - 18, 32, 14, color);
  brush.box(x - 1, y - 5, 35, 5, '#26231f');
}
export function paintRope(brush: GoodsBrush, x: number, y: number): void {
  const { context } = brush;
  context.strokeStyle = '#c9a03a';
  context.lineWidth = 5;
  for (const radius of [14, 21, 28]) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
  }
}
export function paintCoffeeBag(brush: GoodsBrush, x: number, y: number, color: string): void {
  brush.box(x, y - 46, 34, 46, color);
  brush.box(x + 3, y - 46, 28, 8, '#5a3a22');
  brush.box(x + 9, y - 34, 16, 20, '#ffffff');
  brush.circle(x + 17, y - 24, 6, color);
}
export function paintCup(brush: GoodsBrush, x: number, y: number, color: string): void {
  brush.box(x - 4, y - 5, 36, 5, '#ffffff');
  brush.box(x, y - 28, 28, 23, color);
  brush.box(x + 2, y - 28, 24, 5, '#ffffff');
  brush.box(x + 28, y - 24, 8, 12, color);
}
export function paintBottle(brush: GoodsBrush, x: number, y: number, height: number, color: string): void {
  brush.box(x + 6, y - height, 8, 8, '#333333');
  brush.box(x, y - height + 8, 22, height - 8, color);
  brush.box(x + 4, y - height + 18, 14, 10, '#ffffff');
}
export function paintJar(brush: GoodsBrush, x: number, y: number, height: number, color: string): void {
  brush.box(x, y - height, 30, height, color);
  brush.box(x - 2, y - height - 4, 34, 6, '#c9a227');
  brush.box(x + 6, y - height + 10, 18, 12, '#ffffff');
}
export function paintBookSpine(
  brush: GoodsBrush,
  x: number,
  y: number,
  [width, height]: readonly [number, number],
  color: string,
): void {
  brush.box(x, y - height, width, height, color);
  brush.box(x + 3, y - height + 6, width - 6, 4, '#ffffff');
}
export function paintGlasses(brush: GoodsBrush, x: number, y: number, color: string): void {
  const { context } = brush;
  context.strokeStyle = color;
  context.lineWidth = 4;
  context.beginPath();
  context.arc(x + 16, y - 14, 14, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(x + 54, y - 14, 14, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.moveTo(x + 30, y - 14);
  context.lineTo(x + 40, y - 14);
  context.stroke();
  context.beginPath();
  context.moveTo(x + 2, y - 18);
  context.lineTo(x - 10, y - 22);
  context.stroke();
  context.beginPath();
  context.moveTo(x + 68, y - 18);
  context.lineTo(x + 80, y - 22);
  context.stroke();
}
export function paintPhone(brush: GoodsBrush, x: number, y: number, colorA: string, colorB: string): void {
  const { context } = brush;
  brush.box(x - 4, y - 6, 44, 6, '#ffffff');
  brush.box(x, y - 96, 36, 90, '#222222');
  const gradient = context.createLinearGradient(x, y - 92, x + 32, y - 10);
  gradient.addColorStop(0, colorA);
  gradient.addColorStop(1, colorB);
  context.fillStyle = gradient;
  context.fillRect(x + 4, y - 92, 28, 78);
  brush.box(x + 12, y - 10, 12, 4, '#ffffff');
}
export function paintCakeStand(
  brush: GoodsBrush,
  x: number,
  y: number,
  plateColor: string,
  cakeColor: string,
): void {
  brush.circle(x + 30, y - 6, 6, '#888888');
  brush.box(x + 28, y - 34, 4, 28, '#888888');
  brush.box(x, y - 42, 60, 8, plateColor);
  brush.box(x + 10, y - 62, 40, 20, cakeColor);
  brush.box(x + 16, y - 72, 28, 10, '#ffffff');
  brush.circle(x + 30, y - 78, 5, '#ff5577');
}
