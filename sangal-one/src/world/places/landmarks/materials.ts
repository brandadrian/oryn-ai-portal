import { DoubleSide, MeshBasicMaterial } from 'three';
import type { LandmarksContent } from '../../../content/schemas/landmarks';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { Random } from '../../../shared/random';
import { addGrain, paintTexture, type Context, type Fill } from '../../rendering/canvas-texture';
import { createPlaceSurface } from '../place-kit/place-surface';

type Paint = (context: Context, fill: Fill, random: Random) => void;

/** Exposed concrete with the print of the formwork */
const paintConcrete: Paint = (context, fill, random) => {
  fill(0, 0, 256, 256, '#dedcd6');
  for (let y = 0; y < 256; y += 8) {
    const grey = (212 + random() * 22) | 0;
    fill(0, y, 256, 8, `rgb(${grey},${grey},${grey - 5})`);
    fill(0, y, 256, 1, '#a9a7a050');
  }
  for (let i = 0; i < 16; i++) {
    const x = random() * 256;
    fill(x, random() * 256, 3 + random() * 9, 40 + random() * 130, '#6f6d6818');
  }
  for (let y = 0; y < 256; y += 64) fill(0, y, 256, 1.5, '#77757080');
  addGrain(context, 14, random);
};

const paintSlabs: Paint = (context, fill, random) => {
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const tone = (86 + random() * 30) | 0;
      fill(x * 64, y * 64, 64, 64, `rgb(${tone + 8},${tone},${tone - 10})`);
      fill(x * 64, y * 64, 64, 1.5, '#2a2622');
      fill(x * 64, y * 64, 1.5, 64, '#2a2622');
      fill(x * 64 + 5, y * 64 + 5, 2, 2, '#1a1816');
      fill(x * 64 + 57, y * 64 + 5, 2, 2, '#1a1816');
    }
  addGrain(context, 20, random);
};

const paintRustication: Paint = (context, fill, random) => {
  fill(0, 0, 256, 128, '#dddad2');
  for (let y = 0; y < 4; y++) {
    fill(0, y * 32, 256, 3, '#8d8a82');
    for (let x = 0; x < 3; x++) fill((x * 86 + (y % 2) * 43) % 256, y * 32, 3, 32, '#99968e');
    fill(0, y * 32 + 3, 256, 2, '#f4f2ec');
  }
  addGrain(context, 12, random);
};

const paintGlass: Paint = (context, fill) => {
  const gradient = context.createLinearGradient(0, 0, 60, 128);
  gradient.addColorStop(0, '#8fa9b6');
  gradient.addColorStop(0.5, '#4f6672');
  gradient.addColorStop(1, '#31434d');
  fill(0, 0, 128, 128, gradient);
  fill(0, 0, 128, 4, '#20272b');
  fill(0, 0, 4, 128, '#20272b');
};

/** One of the five fields of the milky green glass of the Square */
function paintPane(context: Context, fill: Fill, [column, row]: readonly [number, number]): void {
  const x = column * 102.4;
  const y = row * 256;
  const kind = (column * 3 + row * 2) % 5;
  fill(x, y, 102.4, 256, ['#ffffff14', '#5f8a8c24', '#ffffff00', '#dff0ee30', '#4f7a7c1c'][kind] ?? '');
  if (kind === 1 || kind === 3) {
    const inner = context.createLinearGradient(x, y + 50, x + 102, y + 250);
    inner.addColorStop(0, '#86a9ab');
    inner.addColorStop(1, '#587c7e');
    fill(x + 6, y + 52, 92, 204, inner);
  }
  fill(x, y + 40, 102.4, 3, '#d5e6e466');
  fill(x, y, 4, 256, '#dcebe8');
  fill(x + 4, y, 2, 256, '#6d8f90');
}

/** Two storeys, single clear panes */
const paintSquareGlass: Paint = (context, fill) => {
  for (let row = 0; row < 2; row++) {
    const gradient = context.createLinearGradient(0, row * 256, 300, row * 256 + 256);
    gradient.addColorStop(0, '#bcd6d6');
    gradient.addColorStop(0.55, '#9dbfc0');
    gradient.addColorStop(1, '#a9caca');
    fill(0, row * 256, 512, 256, gradient);
    for (let column = 0; column < 5; column++) paintPane(context, fill, [column, row]);
    fill(0, row * 256, 512, 8, '#eef4f2');
  }
};

const paintGreenGlass: Paint = (context, fill) => {
  for (let column = 0; column < 4; column++)
    for (let row = 0; row < 2; row++) {
      const x = column * 64;
      const y = row * 128;
      const gradient = context.createLinearGradient(x, y, x + 40, y + 128);
      const kind = (column + row * 3) % 4;
      gradient.addColorStop(0, ['#dff3ec', '#a8d6c6', '#c6e6dc', '#8cc0a8'][kind] ?? '');
      gradient.addColorStop(0.5, ['#9fcdbc', '#6fa890', '#e6f4f0', '#6f9a68'][kind] ?? '');
      gradient.addColorStop(1, ['#5f8a72', '#4f7a5f', '#8fb8a8', '#456b48'][kind] ?? '');
      fill(x, y, 64, 128, gradient);
    }
};

const paintSheetMetal: Paint = (context, fill, random) => {
  fill(0, 0, 128, 128, '#d8dcdd');
  for (let x = 0; x < 128; x += 8) {
    fill(x, 0, 1.6, 128, '#8f9799');
    fill(x + 1.6, 0, 1.4, 128, '#f2f5f5');
  }
  addGrain(context, 8, random);
};

/** Solar panels, seven rows with a gap */
const paintSolar: Paint = (_context, fill) => {
  fill(0, 0, 128, 128, '#14171d');
  for (let x = 0; x < 128; x += 16) fill(x, 0, 1, 128, '#3a4049');
  for (let y = 0; y < 128; y += 18) fill(0, y, 128, 3, '#9a9da0');
};

interface Writing {
  width: number;
  color: string;
  background?: string;
  font?: string;
}

const writing = (text: string, { width, color, background = '', font = 'bold 88px Arial' }: Writing) =>
  new MeshBasicMaterial({
    transparent: !background,
    alphaTest: background ? 0 : 0.4,
    side: DoubleSide,
    map: paintTexture(width, 128, (context, fill) => {
      if (background) fill(0, 0, width, 128, background);
      context.fillStyle = color;
      context.font = font;
      context.textAlign = 'center';
      context.fillText(text, width / 2, 96, width - 30);
    }),
  });

/** Surfaces of the landmarks. The order of painting must not change. */
export function createLandmarkMaterials({ kit, random }: PlaceTools, labels: LandmarksContent['labels']) {
  const picture = (width: number, paint: Paint, height = width) =>
    paintTexture(width, height, (context, fill) => {
      paint(context, fill, random);
    });
  const concrete = createPlaceSurface(picture(256, paintConcrete));
  const slabs = createPlaceSurface(picture(256, paintSlabs));
  const rustication = createPlaceSurface(picture(256, paintRustication, 128));
  const plaster = createPlaceSurface(kit.plasters.get(12));
  const glass = createPlaceSurface(picture(128, paintGlass), { roughness: 0.25, metalness: 0.15 });
  const squareGlass = createPlaceSurface(picture(512, paintSquareGlass), { roughness: 0.2, metalness: 0.1 });
  if (squareGlass.map) squareGlass.map.anisotropy = 8;
  return {
    concrete,
    slabs,
    rustication,
    plaster,
    glass,
    squareGlass,
    greenGlass: createPlaceSurface(picture(256, paintGreenGlass), { roughness: 0.2, metalness: 0.1 }),
    olma: writing(labels.olma, { width: 1024, color: '#ffffff', background: '#1e6b3e' }),
    museum: writing(labels.museum, { width: 512, color: '#6a675f', font: 'bold 80px Georgia' }),
    tonhalle: writing(labels.tonhalle, { width: 512, color: '#6a675f', font: 'bold 76px Georgia' }),
    hospital: writing(labels.hospital, { width: 1024, color: '#ffffff', background: '#2a5f8f' }),
    sheetMetal: createPlaceSurface(picture(128, paintSheetMetal), { roughness: 0.5, metalness: 0.2 }),
    exhibitionHall: writing(labels.exhibitionHall, { width: 1024, color: '#4a4b4c', font: '600 62px Arial' }),
    cultureMuseum: writing(labels.cultureMuseum, { width: 1024, color: '#5d5343', font: '600 84px Georgia' }),
    solar: createPlaceSurface(picture(128, paintSolar), { roughness: 0.35, metalness: 0.2 }),
  };
}
export type LandmarkMaterials = ReturnType<typeof createLandmarkMaterials>;
