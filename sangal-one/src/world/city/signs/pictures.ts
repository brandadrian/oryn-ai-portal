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

const EAR = 34;

/** Outline of a plate: straight above and below, both ends bulge out */
function traceEared(context: CanvasRenderingContext2D, inset: number, width: number, height: number): void {
  const [top, bottom, middle] = [inset, height - inset, height / 2];
  const step = (bottom - top) * 0.14;
  context.beginPath();
  context.moveTo(inset + EAR, top);
  context.lineTo(width - inset - EAR, top);
  // Right end, then the left one as its mirror picture, each from where the outline arrives
  for (const [end, out, from, to] of [
    [width - inset, 1, top, bottom],
    [inset, -1, bottom, top],
  ] as const) {
    const root = end - out * EAR;
    const sign = Math.sign(to - from);
    context.lineTo(root, from + sign * step);
    context.bezierCurveTo(end - out * 4, from + sign * step, end, from + sign * step * 1.6, end, middle);
    context.bezierCurveTo(
      end,
      to - sign * step * 1.6,
      end - out * 4,
      to - sign * step,
      root,
      to - sign * step,
    );
    context.lineTo(root, to);
  }
  context.closePath();
}

/** Blue enamel plate with a white edge and bulging ends */
export function namePlate(text: string): Picture {
  const [width, height] = [Math.min(640, 130 + text.length * 29), 108];
  return {
    width,
    height,
    paint: (context) => {
      traceEared(context, 0, width, height);
      context.fillStyle = PLATE_BLUE;
      context.fill();
      traceEared(context, 8, width, height);
      context.strokeStyle = WHITE;
      context.lineWidth = 4;
      context.stroke();
      context.fillStyle = WHITE;
      context.font = 'bold 66px Arial';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      // Narrow letters as on the enamel plates of the town
      context.translate(width / 2, height / 2 + 3);
      context.scale(0.78, 1);
      context.fillText(text, 0, 0, (width - 104) / 0.78);
    },
  };
}

/** Small plate below a name: who the place is named after */
export function notePlate({
  title,
  dates,
  lines,
}: {
  title: string;
  dates: string;
  lines: string[];
}): Picture {
  const [width, height] = [448, 152 + lines.length * 30];
  return {
    width,
    height,
    paint: (context) => {
      context.fillStyle = PLATE_BLUE;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = WHITE;
      context.lineWidth = 4;
      context.strokeRect(10, 10, width - 20, height - 20);
      context.fillStyle = WHITE;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = 'bold 46px Arial';
      context.fillText(title, width / 2, 54, width - 40);
      context.font = 'bold 30px Arial';
      context.fillText(dates, width / 2, 100, width - 40);
      context.font = '23px Arial';
      lines.forEach((line, i) => {
        context.fillText(line, width / 2, 142 + i * 30, width - 40);
      });
    },
  };
}
