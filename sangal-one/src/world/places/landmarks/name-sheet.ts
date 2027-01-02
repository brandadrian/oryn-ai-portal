import { DoubleSide, MeshBasicMaterial } from 'three';
import type { LandmarksContent } from '../../../content/schemas/landmarks';
import { pictureArea, type Corners } from '../../building-kit/face-batch';
import { paintTexture } from '../../rendering/canvas-texture';
import type { ColoredFaces } from '../place-kit/colored-faces';

type Labels = LandmarksContent['labels'];
export type Name = keyof Labels;

interface Field {
  left: number;
  top: number;
  width: number;
  height: number;
  color: string;
  font: string;
  /** Colour of the board, left out for single letters */
  board?: string;
}

/** All names share one picture, which saves memory on phones */
const SHEET = { width: 1024, height: 384 } as const;
const HALF = { width: 512, height: 96 } as const;
const STONE_LETTERS = '#6a675f';
const NUMBER_PX = 85;
const LARGEST_SHARE = 0.94;

/** Small boards side by side in the last free part of the picture */
const numberField = (index: number): Field => ({
  left: 512 + index * NUMBER_PX,
  top: 288,
  width: NUMBER_PX,
  height: 96,
  color: '#ffffff',
  font: 'bold 76px Arial',
  board: '#1e6b3e',
});

const FIELDS: Record<Name, Field> = {
  olma: { left: 0, top: 0, ...HALF, color: '#ffffff', font: 'bold 64px Arial', board: '#1e6b3e' },
  hospital: { left: 512, top: 0, ...HALF, color: '#ffffff', font: 'bold 58px Arial', board: '#2a5f8f' },
  museum: { left: 0, top: 96, ...HALF, color: STONE_LETTERS, font: 'bold 76px Georgia' },
  tonhalle: { left: 512, top: 96, ...HALF, color: STONE_LETTERS, font: 'bold 72px Georgia' },
  exhibitionHall: { left: 0, top: 192, width: 1024, height: 96, color: '#4a4b4c', font: '600 62px Arial' },
  cultureMuseum: { left: 0, top: 288, ...HALF, color: '#3b3a37', font: '600 60px Arial' },
  hall2: numberField(0),
  hall3: numberField(1),
  hall4: numberField(2),
  hall5: numberField(3),
  hall7: numberField(4),
  hall9: numberField(5),
};

/** Paints the names of the landmarks and draws them on their walls */
export function paintNames(labels: Labels) {
  const material = new MeshBasicMaterial({
    alphaTest: 0.4,
    side: DoubleSide,
    map: paintTexture(SHEET.width, SHEET.height, (context, fill) => {
      for (const [name, { left, top, width, height, color, font, board }] of Object.entries(FIELDS)) {
        if (board) fill(left, top, width, height, board);
        context.fillStyle = color;
        context.font = font;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(labels[name as Name], left + width / 2, top + height / 2 + 2, width * LARGEST_SHARE);
      }
    }),
  });
  return {
    draw: (faces: ColoredFaces, name: Name, corners: Corners): void => {
      const { left, top, width, height } = FIELDS[name];
      const area = pictureArea(
        left / SHEET.width,
        1 - (top + height) / SHEET.height,
        (left + width) / SHEET.width,
        1 - top / SHEET.height,
      );
      faces.quad(material, 0xffffff, corners, area);
    },
  };
}
