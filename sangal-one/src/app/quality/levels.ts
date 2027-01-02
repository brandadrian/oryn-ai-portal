// Quality good, middle and low. The choice counts from the next start, because pictures and shadows are made then
import type { DetailRange } from '../../world/city/district/district-view';
import type { GrassDetail } from '../../world/nature/grass-field';
import type { ViewRange } from '../../domain/city/tile-loader';

/** The names are stored in browsers and in links, so they stay as they are */
export type LevelName = 'gut' | 'mittel' | 'niedrig';

export interface QualityLevel {
  /** Name on the button */
  name: string;
  /** Most pixels per CSS pixel */
  pixels: number;
  /** View of the small parts of facades in metres, by their size */
  near: number;
  hood: number;
  far: number;
  part: number;
  small: number;
  /** Shadows: soft edge, size of the picture, distance from the surface and pause between two pictures in ms */
  soft: boolean;
  shadow: number;
  bias: number;
  gap: number;
  /** One clear sun, calm colours and reflections of the sky, see world/rendering/daylight.ts */
  hasClearLight: boolean;
  /** Sharpness of pictures on the ground that are seen from the side */
  sharp: number;
  view: ViewRange & DetailRange;
  walls: number;
  /** Blades of grass: metres from the player and tufts per square metre. null draws only the picture */
  grass: GrassDetail | null;
  /** Leaves near the player move */
  hasWind: boolean;
  /** Width of the painted ground nearby */
  ground: number;
  /** Trees up to this distance from a pond are reflected with leaves */
  mirror: number;
  /** Widest picture that is loaded, and size of the signs */
  picture: number;
  signs: number;
  /** People near the player with a skeleton */
  nearPeople: number;
  /** Widest picture of a model */
  modelPicture: number;
  /** Widest picture of a bus or train, and of the people in it */
  vehiclePicture: number;
  /** Lettering and number plates of vehicles: share of the full size */
  lettering: number;
  /** Large painted pictures */
  big: boolean;
  /** People and cars */
  crowd: number;
  lights: readonly [number, number];
  cars: number;
  build: number;
}

export const LEVELS: Readonly<Record<LevelName, QualityLevel>> = {
  gut: {
    name: 'Gut',
    pixels: 2,
    near: 75,
    hood: 120,
    far: 260,
    part: 330,
    small: 200,
    soft: true,
    shadow: 2048,
    bias: 0.048,
    gap: 0,
    hasClearLight: true,
    sharp: 8,
    view: { load: 470, drop: 700, fine: 85, rough: 150, tree: 130, solid: 60 },
    walls: 150,
    grass: { reach: 26, density: 14 },
    hasWind: true,
    ground: 1536,
    mirror: 45,
    picture: 8192,
    nearPeople: 24,
    modelPicture: 2048,
    vehiclePicture: 2048,
    lettering: 1,
    signs: 1,
    big: true,
    crowd: 28,
    lights: [160, 210],
    cars: 16,
    build: 4,
  },
  mittel: {
    name: 'Mittel',
    pixels: 1.5,
    near: 60,
    hood: 90,
    far: 260,
    part: 280,
    small: 170,
    soft: true,
    shadow: 2048,
    bias: 0.048,
    gap: 600,
    hasClearLight: true,
    sharp: 4,
    view: { load: 400, drop: 610, fine: 65, rough: 120, tree: 90, solid: 60 },
    walls: 120,
    grass: { reach: 18, density: 9 },
    hasWind: true,
    ground: 1024,
    mirror: 25,
    picture: 8192,
    nearPeople: 12,
    modelPicture: 1024,
    vehiclePicture: 1024,
    lettering: 1,
    signs: 1,
    big: true,
    crowd: 20,
    lights: [130, 175],
    cars: 12,
    build: 4,
  },
  niedrig: {
    name: 'Niedrig',
    pixels: 1.25,
    near: 41,
    hood: 60,
    far: 170,
    part: 190,
    small: 110,
    soft: false,
    shadow: 1024,
    bias: 0.08,
    gap: 1200,
    hasClearLight: false,
    sharp: 2,
    view: { load: 330, drop: 520, fine: 50, rough: 100, tree: 60, solid: 60 },
    walls: 90,
    grass: null,
    hasWind: false,
    ground: 1024,
    mirror: 14,
    picture: 2200,
    nearPeople: 0,
    modelPicture: 1024,
    vehiclePicture: 512,
    lettering: 0.5,
    signs: 0.6,
    big: false,
    crowd: 14,
    lights: [110, 150],
    cars: 8,
    build: 3,
  },
};

export const isLevelName = (name: string | null | undefined): name is LevelName =>
  Object.hasOwn(LEVELS, name ?? '');

/** The wish in the link counts more than the stored one. Without any, a phone starts with the lowest level. */
export function pickLevel(wish: string | null | undefined, isPhone: boolean): LevelName {
  if (isLevelName(wish)) return wish;
  return isPhone ? 'niedrig' : 'gut';
}
