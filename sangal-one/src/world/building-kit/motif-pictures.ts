// Own drawings for the panels of oriels. They show the kind of decoration, not the real paintings
import type { Context } from '../rendering/canvas-texture';

export interface MotifColors {
  ground: string;
  ink: string;
  gold: string;
}
export const MOTIF_PX = { width: 256, height: 96 } as const;

type Painter = (context: Context, colors: MotifColors) => void;
const PAINTERS: Partial<Record<string, Painter>> = {
  ranken: paintTendrils,
  stern: paintStar,
  baeren: paintBears,
  blumen: paintFlowers,
  wappen: paintArms,
  girlande: paintGarland,
  schnitzwerk: paintCarving,
  feld: paintPanels,
};
/** The motifs that the kit knows. Houses can add more to MotifMaterials. */
export const MOTIF_NAMES = Object.keys(PAINTERS);

export function paintMotif(context: Context, name: string, colors: MotifColors): void {
  context.fillStyle = colors.ground;
  context.fillRect(0, 0, MOTIF_PX.width, MOTIF_PX.height);
  context.strokeStyle = colors.gold;
  context.lineWidth = 4;
  context.strokeRect(5, 5, 246, 86);
  PAINTERS[name]?.(context, colors);
}

function paintDisc(context: Context, color: string, [x, y, radius]: readonly [number, number, number]): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.fill();
}

interface Curl {
  x: number;
  y: number;
  /** 1 or -1 */
  side: number;
  scale: number;
}

/** A spiral with leaves around it. */
function paintCurl(context: Context, color: string, { x, y, side, scale }: Curl): void {
  context.strokeStyle = color;
  context.lineWidth = 7;
  context.beginPath();
  for (let i = 0; i < 34; i++) {
    const angle = i * 0.3;
    const radius = (34 - i) * 0.95 * scale;
    context.lineTo(x + side * (radius * Math.cos(angle) - 20), y + radius * Math.sin(angle));
  }
  context.stroke();
  context.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.1;
    const leafX = x + side * (34 * scale * Math.cos(angle) - 20);
    context.beginPath();
    context.ellipse(leafX, y + 32 * scale * Math.sin(angle), 12, 5, angle * side, 0, 7);
    context.fill();
  }
}

function paintTendrils(context: Context, { ink }: MotifColors): void {
  paintCurl(context, ink, { x: 62, y: 48, side: 1, scale: 1 });
  paintCurl(context, ink, { x: 194, y: 48, side: -1, scale: 1 });
  paintDisc(context, '#d9b9a0', [128, 34, 9]);
  context.fillStyle = '#b9b2c6';
  context.fillRect(119, 42, 18, 38);
}

function paintStar(context: Context, { ground, ink, gold }: MotifColors): void {
  paintCurl(context, ink, { x: 56, y: 50, side: 1, scale: 0.9 });
  paintCurl(context, ink, { x: 200, y: 50, side: -1, scale: 0.9 });
  paintDisc(context, ink, [128, 48, 30]);
  paintDisc(context, ground, [128, 48, 24]);
  context.fillStyle = gold;
  context.beginPath();
  for (let i = 0; i < 12; i++) {
    const radius = i % 2 ? 9 : 25;
    const angle = (i * Math.PI) / 6;
    context.lineTo(128 + radius * Math.sin(angle), 48 - radius * Math.cos(angle));
  }
  context.fill();
}

function paintBears(context: Context, { ink, gold }: MotifColors): void {
  for (const side of [-1, 1]) {
    paintDisc(context, '#5a3a40', [128 + side * 48, 54, 19]);
    paintDisc(context, '#5a3a40', [128 + side * 38, 30, 11]);
    context.strokeStyle = gold;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(128 + side * 80, 18);
    context.lineTo(128 + side * 66, 84);
    context.stroke();
    paintCurl(context, ink, { x: 128 + side * 104, y: 50, side: -side, scale: 0.45 });
  }
  paintDisc(context, gold, [128, 52, 23]);
  paintDisc(context, '#efe3c4', [128, 52, 15]);
}

function paintFlowers(context: Context): void {
  context.strokeStyle = '#4f7a44';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(30, 60);
  context.bezierCurveTo(80, 20, 170, 90, 226, 40);
  context.stroke();
  for (let i = 0; i < 9; i++)
    paintDisc(context, i % 3 ? '#4f7a44' : '#c23b3b', [34 + i * 23, 48 + 13 * Math.sin(i * 1.7), 6]);
  paintDisc(context, '#d08a2e', [128, 40, 10]);
}

function paintArms(context: Context): void {
  for (const [x, color] of [
    [70, '#2f6aa0'],
    [128, '#d9a63a'],
    [186, '#3d7ab5'],
  ] as const) {
    // prettier-ignore
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x - 20, 22);
    context.lineTo(x + 20, 22);
    context.lineTo(x + 18, 56);
    context.lineTo(x, 76);
    context.lineTo(x - 18, 56);
    context.fill();
    context.fillStyle = '#f3efe2';
    context.fillRect(x - 16, 38, 32, 8);
  }
}

function paintGarland(context: Context, { gold }: MotifColors): void {
  context.strokeStyle = gold;
  context.lineWidth = 5;
  context.beginPath();
  for (let i = 0; i < 4; i++) context.arc(38 + i * 60, 26, 30, Math.PI * 0.95, 0.05, true);
  context.stroke();
  for (const x of [68, 128, 188]) {
    paintDisc(context, gold, [x, 54, 19]);
    paintDisc(context, '#cfc3a0', [x, 54, 12]);
  }
}

function paintCarving(context: Context, { ink, gold }: MotifColors): void {
  for (const x of [44, 128, 212]) {
    context.fillStyle = '#4f2c10';
    context.fillRect(x - 34, 14, 68, 68);
    for (let i = 0; i < 14; i++) {
      const angle = i * 2.4;
      const radius = i * 2.1;
      const [spotX, spotY] = [x + radius * Math.cos(angle), 48 + radius * Math.sin(angle)];
      paintDisc(context, i % 2 ? gold : ink, [spotX, spotY, 6]);
    }
  }
}

function paintPanels(context: Context, { ink }: MotifColors): void {
  context.fillStyle = ink;
  for (const x of [22, 134]) context.fillRect(x, 20, 100, 56);
}
