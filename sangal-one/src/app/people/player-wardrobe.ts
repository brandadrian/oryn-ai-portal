import type { Group, Material } from 'three';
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

/** Dresses the player as Saba or Ueli and remembers the choice. */
export class PlayerWardrobe {
  #hero: Hero;
  #kit: PlayerFigureKit;
  #shadow: Material;
  #figures: Partial<Record<CharacterId, PlayerFigure>> = {};

  /** `shadow` is the material of the soft shadow, which stays when the figure changes. */
  constructor(hero: Hero, kit: PlayerFigureKit, shadow: Material) {
    this.#hero = hero;
    this.#kit = kit;
    this.#shadow = shadow;
  }

  /** Puts on a figure. An unknown name leads to the usual one. */
  choose(name: string | null): { id: CharacterId; head: Group } {
    const id = toCharacterId(name);
    remember(id);
    const figure = (this.#figures[id] ??= createPlayerFigure(this.#kit, id));
    const { group } = this.#hero;
    for (const child of [...group.children])
      if (!('material' in child) || child.material !== this.#shadow) group.remove(child);
    group.add(...figure.parts);
    this.#hero.limbs = figure.limbs;
    return { id, head: figure.head };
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
