import type { Group, Material, Object3D } from 'three';
import { toCharacterId, type CharacterId } from '../../domain/people/player-character';
import {
  createPlayerFigure,
  type PlayerFigure,
  type PlayerFigureKit,
} from '../../world/people/player/player-figure';

const STORAGE_KEY = 'figur';

/** The player as the other scripts know it: they move the group and the limbs. */
export interface Hero {
  group: Group;
  limbs: PlayerFigure['limbs'];
}

/** Loads the model of a figure. Null keeps the simple one. */
export type LoadModel = (id: CharacterId, figure: PlayerFigure) => Promise<Object3D | null>;

/** Dresses the player as Saba or Ueli and remembers the choice. */
export class PlayerWardrobe {
  #hero: Hero;
  #kit: PlayerFigureKit;
  #shadow: Material;
  #figures: Partial<Record<CharacterId, PlayerFigure>> = {};
  #models = new Map<CharacterId, Object3D>();
  #load: LoadModel;
  #worn: CharacterId | null = null;

  /** `shadow` is the material of the soft shadow, which stays when the figure changes. */
  constructor(hero: Hero, kit: PlayerFigureKit, shadow: Material, load: LoadModel) {
    this.#load = load;
    this.#hero = hero;
    this.#kit = kit;
    this.#shadow = shadow;
  }

  /** Puts on a figure. An unknown name leads to the usual one. */
  choose(name: string | null): { id: CharacterId; head: Group } {
    const id = toCharacterId(name);
    remember(id);
    const isNew = !this.#figures[id];
    const figure = (this.#figures[id] ??= createPlayerFigure(this.#kit, id));
    this.#worn = id;
    const { group } = this.#hero;
    for (const child of [...group.children])
      if (!('material' in child) || child.material !== this.#shadow) group.remove(child);
    group.add(...figure.parts);
    this.#hero.limbs = figure.limbs;
    const model = this.#models.get(id);
    if (model) this.#showModel(figure, model);
    else if (isNew) void this.#fetch(id, figure);
    return { id, head: figure.head };
  }

  async #fetch(id: CharacterId, figure: PlayerFigure): Promise<void> {
    const model = await this.#load(id, figure);
    if (!model) return;
    this.#models.set(id, model);
    if (this.#worn === id) this.#showModel(figure, model);
  }

  /** The simple figure stays in the group unseen, its joints move the model. */
  #showModel(figure: PlayerFigure, model: Object3D): void {
    for (const part of figure.parts) part.visible = false;
    this.#hero.group.add(model);
  }
}

/** The choice of the last visit. A browser can forbid the storage, the game then starts without it. */
export function rememberedCharacter(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function remember(id: CharacterId): void {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Without storage the choice only holds for this visit
  }
}
