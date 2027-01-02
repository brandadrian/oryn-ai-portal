import type { MeshStandardMaterial } from 'three';
import type { CityLook } from '../../content/schemas/facades';
import type { Random } from '../../shared/random';
import { createPlacedSurface } from '../rendering/materials';
import { createFacadeMaterials, PlasterPictures, type FacadeMaterials } from './facade-materials';
import { MotifMaterials } from './motif-materials';
import { createMural } from './mural-picture';
import { createPartCatalog, type PartCatalog } from './part-catalog';
import type { PosterSheet } from './poster-pictures';
import { SignMaterials } from './sign-materials';
import { createWeatherMaterials, type WeatherMaterials } from './weather-pictures';

/** Lettering of a shop that is known by name */
export interface ShopSign {
  text: string;
  color: string;
  textColor: string;
}

/** What the streets of a year offer. It decides how the shop windows look. */
export interface ShopLists {
  /** Signs of shops by wall */
  signs: Readonly<Record<string, ShopSign>>;
  /** Used for shops without a known name */
  trades: readonly Readonly<{ name: string; color: string }>[];
  /** Kind of the window display by name of the shop */
  kinds: Readonly<Record<string, number>>;
}

export interface KitOptions {
  posters: PosterSheet;
  /** False on weak devices */
  hasLargePictures: boolean;
  cityLook?: CityLook | undefined;
}

/** Everything that all houses share: materials, parts, signs and painted panels. */
export class BuildingKit {
  readonly plasters: PlasterPictures;
  readonly materials: FacadeMaterials;
  readonly parts: PartCatalog;
  readonly signs = new SignMaterials();
  readonly motifs = new MotifMaterials();
  readonly shops: ShopLists;
  readonly posters: PosterSheet;
  readonly #random: Random;
  readonly #awnings = new Map<number, MeshStandardMaterial>();
  /** Pictures of plaster and stains. Weak devices have no memory for them */
  readonly weather: WeatherMaterials | undefined;
  /** How much of it the invented houses show */
  readonly cityLook: CityLook | undefined;
  #mural: MeshStandardMaterial | undefined;

  constructor(random: Random, shops: ShopLists, { posters, hasLargePictures, cityLook }: KitOptions) {
    this.#random = random;
    this.shops = shops;
    this.posters = posters;
    this.plasters = new PlasterPictures(random);
    this.materials = createFacadeMaterials(random, this.plasters, hasLargePictures);
    this.weather = hasLargePictures ? createWeatherMaterials() : undefined;
    this.cityLook = hasLargePictures ? cityLook : undefined;
    this.parts = createPartCatalog(this.materials);
  }

  awning(color: number): MeshStandardMaterial {
    let material = this.#awnings.get(color);
    if (!material) {
      material = createPlacedSurface(null, color);
      this.#awnings.set(color, material);
    }
    return material;
  }

  get mural(): MeshStandardMaterial {
    return (this.#mural ??= createMural(this.#random));
  }
}
