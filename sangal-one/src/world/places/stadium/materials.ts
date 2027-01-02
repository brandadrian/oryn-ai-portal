import {
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type CanvasTexture,
  type ColorRepresentation,
  type Material,
  type Texture,
} from 'three';
import type { StadiumContent } from '../../../content/schemas/stadium';
import type { Random } from '../../../shared/random';
import { createPlaceSurface } from '../place-kit/place-surface';
import * as field from './field-pictures';
import { paintPylon } from './pylon-picture';
import * as stand from './stand-pictures';

export interface StadiumMaterials {
  seats: Material;
  south: Material;
  ends: Material;
  concrete: Material;
  tiers: Material;
  perf: Material;
  clad: Material;
  roofM: Material;
  office: Material;
  glass: Material;
  boards: Material;
  pitch: Material;
  net: Material;
  screen: Material;
  lamp: Material;
  gateSign: Material;
  shop: Material;
  roofLetters: Material;
  roofShade: Material;
  pylon: Material;
  solar: Material;
  /** Roof of glass that lets the sky through */
  canopy: Material;
  hallNameBlue: Material;
  hallNameYellow: Material;
}

type Surfaces = Pick<
  StadiumMaterials,
  'concrete' | 'tiers' | 'perf' | 'clad' | 'roofM' | 'office' | 'glass' | 'boards'
>;
type FlatPictures = Pick<
  StadiumMaterials,
  'gateSign' | 'shop' | 'roofLetters' | 'roofShade' | 'pylon' | 'lamp' | 'hallNameBlue' | 'hallNameYellow'
>;

const flat = (map: Texture): MeshBasicMaterial => new MeshBasicMaterial({ map, side: DoubleSide });
/** Letters are painted in white once, the colour comes with the material */
const WHITE = '#ffffff';

const cutOut = (map: CanvasTexture, color: ColorRepresentation): MeshBasicMaterial =>
  new MeshBasicMaterial({ transparent: true, alphaTest: 0.45, side: DoubleSide, map, color });

function createSurfaces(random: Random, plaster: Texture | null, content: StadiumContent): Surfaces {
  const concrete = createPlaceSurface(plaster);
  const tiers = createPlaceSurface(stand.paintTiers(random));
  const perf = createPlaceSurface(stand.paintPerforated(random), { roughness: 0.5, metalness: 0.2 });
  const clad = createPlaceSurface(stand.paintCladding(random), { roughness: 0.45, metalness: 0.25 });
  const roofM = createPlaceSurface(stand.paintRoofing(random), { roughness: 0.55 });
  const office = createPlaceSurface(stand.paintOffice(random), { roughness: 0.22, metalness: 0.15 });
  const glass = createPlaceSurface(stand.paintGlass(), { roughness: 0.25, metalness: 0.2 });
  const boards = createPlaceSurface(field.paintBoards(content.boards), { roughness: 0.5 });
  return { concrete, tiers, perf, clad, roofM, office, glass, boards };
}

function createFlatPictures(content: StadiumContent): FlatPictures {
  const lamp = new MeshBasicMaterial({ color: 0xfffbe8, side: DoubleSide });
  const { gate, shop, roof, hall } = content.signs;
  const roofName = field.paintFreeLetters(roof, WHITE);
  const hallName = field.paintFreeLetters(hall, WHITE, { width: 512, font: 'bold 130px Arial' });
  const shopName = field.paintFreeLetters(shop, WHITE, {
    width: 1024,
    font: 'italic bold 112px Arial',
    baseline: 96,
  });
  return {
    lamp,
    gateSign: flat(field.paintSign(gate, '#0b7a3e', '#f4f4ef', 512)),
    shop: cutOut(shopName, '#1f4fa0'),
    hallNameBlue: cutOut(hallName, '#1a56a8'),
    hallNameYellow: cutOut(hallName, '#f2c230'),
    roofLetters: cutOut(roofName, '#f4f4ef'),
    roofShade: cutOut(roofName, '#6a7276'),
    pylon: flat(paintPylon(content)),
  };
}

/** Painted when the stadium is built for the first time. The order of the random numbers is fixed. */
export function createStadiumMaterials(
  random: Random,
  plaster: () => Texture | null,
  content: StadiumContent,
): StadiumMaterials {
  const seats = createPlaceSurface(stand.paintSeats(random), { roughness: 0.75 });
  const surfaces = createSurfaces(random, plaster(), content);
  const solar = createPlaceSurface(stand.paintSolar(), { roughness: 0.3, metalness: 0.2 });
  const pitch = new MeshStandardMaterial({
    roughness: 0.95,
    side: DoubleSide,
    map: field.paintPitch(random),
  });
  const net = new MeshBasicMaterial({
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
    map: field.paintNet(),
  });
  const screen = flat(field.paintScreen(content.screen));
  const canopy = new MeshStandardMaterial({
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    vertexColors: true,
    roughness: 0.15,
    side: DoubleSide,
  });
  const flatPictures = createFlatPictures(content);
  const south = createPlaceSurface(stand.paintSeatLetters(random, content.seatLetters.south), {
    roughness: 0.75,
  });
  const ends = createPlaceSurface(stand.paintSeatLetters(random, content.seatLetters.ends), {
    roughness: 0.75,
  });
  return { ...surfaces, ...flatPictures, seats, south, ends, pitch, net, screen, solar, canopy };
}
