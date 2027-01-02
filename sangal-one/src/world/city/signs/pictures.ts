// What is painted on the signs. Own drawings in the Swiss colours, no logos
import type { Panel } from '../../../content/schemas/signs';
import type { Picture } from './atlas';

const WHITE = '#ffffff';
const INK = '#17191c';
const PLATE_BLUE = '#1f4fa8';
const GROUNDS = { main: '#1d58a8', motorway: '#00843d', local: '#f4f4f1' } as const;
const POINT = 30;

/** Board of a walkers' post with its tip to the right or to the left */
export function walkerBoard(text: string, isLeft: boolean): Picture {
  const [width, height] = [384, 56];
  return {
    width,
    height,
    paint: (context) => {
      const x = (along: number): number => (isLeft ? width - along : along);
      context.beginPath();
      for (const [along, down] of [
        [0, 0],
        [width - POINT, 0],
        [width, height / 2],
        [width - POINT, height],
        [0, height],
      ] as const)
        context.lineTo(x(along), down);
      context.closePath();
      context.fillStyle = '#c8262c';
      context.fill();
      context.fillStyle = '#2a2022';
      context.fillRect(isLeft ? POINT : 0, 5, width - POINT, height - 10);
      context.fillStyle = WHITE;
      context.font = 'bold 34px Arial';
      context.textBaseline = 'middle';
      context.textAlign = isLeft ? 'left' : 'right';
      context.fillText(text, x(width - POINT - 12), height / 2 + 2, width - POINT - 24);
    },
  };
}

function paintArrow(context: CanvasRenderingContext2D, x: number, y: number): void {
  context.beginPath();
  for (const [dx, dy] of [
    [0, -44],
    [26, -10],
    [9, -10],
    [9, 40],
    [-9, 40],
    [-9, -10],
    [-26, -10],
  ] as const)
    context.lineTo(x + dx, y + dy);
  context.fill();
}

/** Two lanes under a bridge, the Swiss sign of a motorway */
function paintMotorway(context: CanvasRenderingContext2D, x: number, y: number): void {
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(x + side * 10, y - 50);
    context.lineTo(x + side * 24, y - 50);
    context.lineTo(x + side * 56, y + 50);
    context.lineTo(x + side * 16, y + 50);
    context.fill();
  }
  context.fillRect(x - 64, y - 18, 128, 16);
}

/** Panel above a lane, with the arrow straight ahead */
export function lanePanel({ kind, lines, extra = [], route }: Panel): Picture {
  const [width, height] = [384, 240];
  return {
    width,
    height,
    paint: (context) => {
      const ink = kind === 'local' ? INK : WHITE;
      context.fillStyle = ink;
      context.fillRect(0, 0, width, height);
      context.fillStyle = GROUNDS[kind];
      context.fillRect(6, 6, width - 12, height - 12);
      context.fillStyle = ink;
      context.textBaseline = 'middle';
      context.textAlign = 'left';
      context.font = 'bold 44px Arial';
      const top = extra.length ? 48 : height / 2 - 26;
      lines.forEach((line, i) => {
        context.fillText(line, 88, top + i * 52, 278);
      });
      paintArrow(context, 46, height / 2);
      if (kind === 'motorway') paintMotorway(context, width / 2 + 30, height / 2);
      if (route) {
        context.strokeStyle = ink;
        context.lineWidth = 3;
        context.strokeRect(width - 58, height - 58, 38, 38);
        context.font = 'bold 28px Arial';
        context.textAlign = 'center';
        context.fillText(route, width - 39, height - 38);
        context.textAlign = 'left';
      }
      if (!extra.length) return;
      context.fillStyle = WHITE;
      context.fillRect(88, 140, 278, 80);
      context.fillStyle = INK;
      context.font = '25px Arial';
      extra.forEach((line, i) => {
        context.fillText(line, 98, 162 + i * 34, 258);
      });
    },
  };
}

/** Signals below a panel: two dark lamps and a green arrow */
export function signals(): Picture {
  const [width, height] = [384, 72];
  return {
    width,
    height,
    paint: (context) => {
      context.fillStyle = '#15171a';
      context.fillRect(0, 0, width, height);
      for (const [x, color] of [
        [96, '#2b2f33'],
        [176, '#2b2f33'],
        [272, '#0d2616'],
      ] as const) {
        context.fillStyle = color;
        context.beginPath();
        context.arc(x, height / 2, 26, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = '#3dff8f';
      context.save();
      context.translate(272, height / 2);
      context.scale(0.5, 0.5);
      paintArrow(context, 0, 0);
      context.restore();
    },
  };
}

const NOTCH = 18;

function traceNotched(context: CanvasRenderingContext2D, inset: number, width: number, height: number): void {
  const [left, top, right, bottom] = [inset, inset, width - inset, height - inset];
  context.beginPath();
  context.moveTo(left + NOTCH, top);
  context.lineTo(right - NOTCH, top);
  context.arc(right, top, NOTCH, Math.PI, Math.PI / 2, true);
  context.lineTo(right, bottom - NOTCH);
  context.arc(right, bottom, NOTCH, -Math.PI / 2, Math.PI, true);
  context.lineTo(left + NOTCH, bottom);
  context.arc(left, bottom, NOTCH, 0, -Math.PI / 2, true);
  context.lineTo(left, top + NOTCH);
  context.arc(left, top, NOTCH, Math.PI / 2, 0, true);
  context.closePath();
}

/** Blue enamel plate with a white edge and drawn-in corners */
export function namePlate(text: string): Picture {
  const [width, height] = [Math.min(640, 90 + text.length * 34), 108];
  return {
    width,
    height,
    paint: (context) => {
      traceNotched(context, 0, width, height);
      context.fillStyle = PLATE_BLUE;
      context.fill();
      traceNotched(context, 8, width, height);
      context.strokeStyle = WHITE;
      context.lineWidth = 4;
      context.stroke();
      context.fillStyle = WHITE;
      context.font = 'bold 56px Georgia';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(text, width / 2, height / 2 + 3, width - 56);
    },
  };
}
