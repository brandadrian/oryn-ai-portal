import type { MeshStandardMaterial } from 'three';
import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import { createFill, paintTexture, type Context } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { colorNumber } from '../../building-kit/wall-frame';

type Facade = NeumarktContent['facade'];

/** Materials of the shopping centre, painted once */
export interface NeumarktMaterials {
  tower: MeshStandardMaterial;
  podium: MeshStandardMaterial;
  roof: MeshStandardMaterial;
  roofBox: MeshStandardMaterial;
}

type Box = readonly [left: number, top: number, across: number, down: number];

function paintWindow(context: Context, facade: Facade, [left, top, across, down]: Box, seed: number): void {
  const fill = createFill(context);
  const light = context.createLinearGradient(0, top, 0, top + down);
  light.addColorStop(0, '#9db8c8');
  light.addColorStop(0.55, facade.windowColor);
  light.addColorStop(1, '#31454f');
  context.fillStyle = light;
  context.fillRect(left, top, across, down);
  if (seed % 5 === 1) fill(left, top, across, down * 0.4, '#8fa09fcc');
  if (seed % 7 === 2)
    for (let fold = 0; fold < 5; fold++) fill(left + (fold * across) / 5, top, across / 9, down, '#dfe6e866');
}

/** One picture of the towers shows 8 windows and 2 floors */
function paintTower(facade: Facade) {
  return paintTexture(1024, 512, (context, fill) => {
    const axis = 128;
    const floor = 256;
    fill(0, 0, 1024, 512, facade.panelColor);
    for (let index = 0; index < 16; index++) {
      const x = (index % 8) * axis;
      const y = Math.floor(index / 8) * floor;
      fill(x + 12, y + 62, axis - 24, 158, '#1f3138');
      paintWindow(context, facade, [x + 18, y + 68, axis - 36, 146], index * 3 + 1);
      fill(x - 3, y, 6, floor, facade.lineColor);
    }
    for (const y of [20, 52, 276, 308]) fill(0, y, 1024, 4, facade.lineColor);
  });
}

/** One picture of the podium shows 4 panels side by side and 6 m of height below the roof edge */
function paintPodium(facade: Facade) {
  return paintTexture(1024, 960, (context, fill) => {
    const metre = 160;
    const windowTop = 2.2 * metre;
    const windowHeight = 1.75 * metre;
    fill(0, 0, 1024, 960, facade.panelColor);
    for (let index = 0; index < 4; index++) {
      paintWindow(context, facade, [index * 256 + 6, windowTop, 244, windowHeight], index * 4 + 1);
      fill(index * 256 - 5, windowTop, 10, windowHeight, '#1f2c32');
    }
    for (const row of [0.05, 0.75, 1.45, 2.17, 3.97, 4.65, 5.35])
      fill(0, row * metre, 1024, 7, facade.lineColor);
    // The upright joints are wider apart than the windows
    for (const x of [0, 512]) {
      fill(x, 0, 6, windowTop, facade.lineColor);
      fill(x, windowTop + windowHeight, 6, 400, facade.lineColor);
    }
  });
}

function createGlassPanels(picture: ReturnType<typeof paintTexture>): MeshStandardMaterial {
  const material = createSurface(picture);
  material.roughness = 0.38;
  return material;
}

export function createNeumarktMaterials(facade: Facade): NeumarktMaterials {
  const [towerPicture, podiumPicture] = [paintTower(facade), paintPodium(facade)];
  return {
    tower: createGlassPanels(towerPicture),
    podium: createGlassPanels(podiumPicture),
    roof: createSurface(null, colorNumber(facade.roofColor)),
    roofBox: createSurface(null, colorNumber(facade.roofBoxColor)),
  };
}
