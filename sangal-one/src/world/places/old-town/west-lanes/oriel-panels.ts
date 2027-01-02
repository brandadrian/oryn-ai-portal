import type { Context, Fill } from '../../../rendering/canvas-texture';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import type { PlaceTools } from '../../../building-kit/place-tools';

type Disc = (x: number, y: number, radius: number, color: string) => void;
type Paint = (context: Context, fill: Fill, disc: Disc) => void;

/** Panel of an oriel, stored as a motif of the kit */
function addPanel(
  tools: PlaceTools,
  [name, ground, ink]: readonly [string, string, string],
  paint: Paint,
): void {
  const picture = paintTexture(256, 96, (context, fill) => {
    fill(0, 0, 256, 96, ground);
    paint(context, fill, (x, y, radius, color) => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(x, y, radius, 0, 7);
      context.fill();
    });
  });
  tools.kit.motifs.add(name + ground + ink, '', '', createPlacedSurface(picture));
}

/** Zum Pelikan: three fields with spirals between pilasters */
const paintPelikan: Paint = (_context, fill, disc) => {
  for (let field = 0; field < 3; field++) {
    const x = 46 + field * 82;
    fill(x - 36, 10, 72, 76, '#4f5a62');
    fill(x - 32, 14, 64, 68, '#7b868e');
    for (let dot = 0; dot < 16; dot++) {
      const turn = dot * 2.4;
      const radius = dot * 1.7;
      disc(x + radius * Math.cos(turn), 48 + radius * Math.sin(turn), 6, dot % 2 ? '#a9b3b9' : '#5c6770');
    }
    disc(x, 46, 11, '#b9c2c7');
  }
  for (const x of [5, 87, 169, 251]) {
    fill(x - 5, 8, 10, 80, '#a3adb3');
    disc(x, 20, 8, '#c2cace');
  }
};

const paintPineapples: Paint = (context, _fill, disc) => {
  for (let field = 0; field < 2; field++) {
    const x = 66 + field * 124;
    context.lineWidth = 5;
    context.strokeStyle = '#8a2a2c';
    context.strokeRect(x - 56, 8, 112, 80);
    for (let leaf = 0; leaf < 9; leaf++) {
      const turn = leaf * 0.7;
      context.fillStyle = leaf % 2 ? '#5f9a72' : '#3f7a6a';
      context.beginPath();
      context.ellipse(x + 34 * Math.cos(turn), 48 + 24 * Math.sin(turn), 15, 7, turn, 0, 7);
      context.fill();
    }
    for (let fruit = -2; fruit < 3; fruit++) {
      disc(x + fruit * 13, 50 + (fruit % 2) * 9, 9, '#d9a33c');
      disc(x + fruit * 13, 48 + (fruit % 2) * 9, 4, '#f0c76a');
    }
  }
};

const paintRosettes: Paint = (context, _fill, disc) => {
  for (const x of [66, 190]) {
    context.strokeStyle = '#858a80';
    context.lineWidth = 5;
    context.strokeRect(x - 50, 10, 100, 76);
    context.strokeStyle = '#7d8a92';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(x, 48, 38, 26, 0, 0, 7);
    context.stroke();
    disc(x, 48, 12, '#9c3a3a');
    disc(x, 48, 5, '#e6c98a');
  }
};

const paintLettering: Paint = (context) => {
  context.strokeStyle = '#8c6a4c';
  context.lineWidth = 4;
  context.strokeRect(6, 8, 244, 80);
  context.fillStyle = '#4a3a30';
  context.font = 'italic bold 31px Georgia';
  context.textAlign = 'center';
  context.fillText('Zu den vier Winden', 128, 58, 226);
};

/** The painted panels of the oriels in the western lanes */
export function addOrielPanels(tools: PlaceTools): void {
  addPanel(tools, ['pelikan', '#66717a', '#9aa5ac'], paintPelikan);
  addPanel(tools, ['ananas', '#2c4a46', '#4f8a68'], paintPineapples);
  addPanel(tools, ['rosette', '#eceae2', '#9c3a3a'], paintRosettes);
  addPanel(tools, ['schrift', '#d9cdb2', '#5a3a32'], paintLettering);
}
