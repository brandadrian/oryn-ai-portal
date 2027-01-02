import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type CanvasTexture } from 'three';
import type { PartList } from './figure-kit';
import { buildBratwurstStand, type StandShapes } from './bratwurst-stand';

type Context = CanvasRenderingContext2D;
type Fill = (x: number, y: number, width: number, height: number, style: string | CanvasGradient) => void;
export type PaintTexture = (
  width: number,
  height: number,
  paint: (context: Context, fill: Fill) => void,
) => CanvasTexture;

export interface StandEntry {
  x: number;
  z: number;
  facing: number;
  name: string;
  butcher: string;
}

export interface PlacedPoint {
  x: number;
  z: number;
}

function textPanel(
  paint: PaintTexture,
  size: [number, number],
  pixels: [number, number],
  draw: Parameters<PaintTexture>[2],
) {
  const material = new MeshStandardMaterial({
    map: paint(pixels[0], pixels[1], draw),
    color: 0xffffff,
    side: DoubleSide,
  });
  const panel = new Mesh(new PlaneGeometry(size[0], size[1]), material);
  panel.castShadow = false;
  panel.receiveShadow = true;
  return panel;
}

function createNameSign(paint: PaintTexture, { name, butcher }: StandEntry): Mesh {
  return textPanel(paint, [2.1, 0.26], [512, 64], (pen, fill) => {
    fill(0, 0, 512, 64, '#fbf7ec');
    pen.fillStyle = '#8e1a22';
    pen.font = 'bold 40px Georgia';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(name, 150, 34);
    pen.font = '20px Georgia';
    pen.fillText(butcher, 388, 35);
  });
}

function createMenuBoard(paint: PaintTexture, menuBoard: readonly string[]): Mesh {
  return textPanel(paint, [0.44, 0.62], [220, 310], (pen, fill) => {
    fill(0, 0, 220, 310, '#23312a');
    pen.fillStyle = '#f4efdf';
    pen.textAlign = 'center';
    menuBoard.forEach((text, row) => {
      pen.font = row < 2 ? 'bold 30px Georgia' : '22px Georgia';
      pen.fillText(text, 110, 52 + row * 37);
    });
  });
}

/** The stand with its name sign and menu board, standing at the origin and turned to its street. */
export function createStandGroup(
  tools: { parts: () => PartList; shapes: StandShapes; paint: PaintTexture },
  entry: StandEntry,
  menuBoard: readonly string[],
): Group {
  const group = new Group();
  const model = tools.parts();
  buildBratwurstStand(model, tools.shapes);
  model.mesh(group);
  const sign = createNameSign(tools.paint, entry);
  sign.position.set(0, 1.86, 0.56);
  const menu = createMenuBoard(tools.paint, menuBoard);
  menu.position.set(0.85, 0.452, 0.62);
  menu.rotation.x = -0.12;
  group.add(sign, menu);
  group.rotation.y = Math.PI - entry.facing;
  return group;
}

/** The bratwurst in Trudi's customer's hand, with a stripe of mustard that can be hidden. */
export function createBratwurst(
  parts: () => PartList,
  shapes: StandShapes,
): { wurst: Group; mustardStripe: Group } {
  const wurst = new Group();
  parts()
    .add(shapes.ball, 0xb5733c, 0, 0, 0, 0.036, 0.19, 0.036)
    .add(shapes.ball, 0xc98b45, 0, -0.055, 0.012, 0.075, 0.085, 0.07)
    .mesh(wurst);
  const mustardStripe = new Group();
  parts().add(shapes.ball, 0xf2c200, 0, 0.03, 0.017, 0.016, 0.11, 0.014).mesh(mustardStripe);
  wurst.add(mustardStripe);
  wurst.rotation.x = 1.2;
  wurst.position.set(0, -0.62, 0.12);
  return { wurst, mustardStripe };
}
