import type { Texture } from 'three';
import type { KantonalbankContent } from '../../../content/schemas/kantonalbank';
import { createRandomFor, type Random } from '../../../shared/random';
import { colorNumber } from '../../building-kit/wall-frame';
import { addGrain, paintTexture } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import { createLettering } from '../lettering';
import type { BankColors, BankMaterials } from './bank-drawing';

const PICTURE_PX = 256;
const GLASS_PX = 256;
const LETTERS_PX = 948;
const LETTER_EDGE = '#26282a';

/** Washed concrete with traces of the rain */
const paintConcrete = (random: Random): Texture =>
  paintTexture(PICTURE_PX, PICTURE_PX, (context, fill) => {
    fill(0, 0, PICTURE_PX, PICTURE_PX, '#f2f1ee');
    for (let streak = 0; streak < 46; streak++) {
      const shade = random() < 0.6 ? '#6f6a6012' : '#ffffff20';
      fill(random() * PICTURE_PX, 0, 1 + random() * 9, PICTURE_PX, shade);
    }
    addGrain(context, 26, random);
  });

/** Counter hall behind the glass: light ceiling, back wall, a frosted strip at the height of the eyes */
const paintHall = (): Texture =>
  paintTexture(GLASS_PX, GLASS_PX, (context, fill) => {
    const depth = context.createLinearGradient(0, 0, 0, GLASS_PX);
    depth.addColorStop(0, '#d8cf9e');
    depth.addColorStop(0.16, '#8f8b6c');
    depth.addColorStop(0.3, '#4d5a58');
    depth.addColorStop(1, '#2e3736');
    fill(0, 0, GLASS_PX, GLASS_PX, depth);
    fill(18, 92, 70, 120, '#5b6a66');
    fill(150, 110, 84, 102, '#3a4442');
    fill(150, 150, 84, 8, '#a8a48f');
    fill(0, 214, GLASS_PX, 42, '#5f625c');
    fill(0, 104, GLASS_PX, 74, '#b9cfc43a');
    const sky = context.createLinearGradient(0, 0, 110, GLASS_PX);
    sky.addColorStop(0, '#a9c2cf90');
    sky.addColorStop(0.36, '#8da7b340');
    sky.addColorStop(0.4, '#8da7b312');
    sky.addColorStop(1, '#8da7b308');
    fill(0, 0, GLASS_PX, GLASS_PX, sky);
  });

export const readColors = ({ colors }: KantonalbankContent): BankColors =>
  Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, colorNumber(color)])) as BankColors;

/** Pictures of the bank. They have their own random numbers, so the rest of the city stays as it is. */
export function createBankMaterials(
  { houseId, lettering }: KantonalbankContent,
  colors: BankColors,
): BankMaterials {
  const concrete = paintConcrete(createRandomFor(houseId));
  const hallGlass = createPlacedSurface(paintHall());
  hallGlass.roughness = 0.2;
  const spandrel = createPlacedSurface(null, colors.spandrel);
  spandrel.roughness = 0.5;
  return {
    concrete: createPlacedSurface(concrete, colors.concrete),
    spandrel,
    soffit: createPlacedSurface(null, colors.soffit),
    cladding: createPlacedSurface(null, colors.cladding),
    roof: createPlacedSurface(concrete, colors.roof),
    hallGlass,
    letters: createLettering(lettering, LETTERS_PX),
    letterEdges: createLettering({ ...lettering, color: LETTER_EDGE }, LETTERS_PX),
  };
}
