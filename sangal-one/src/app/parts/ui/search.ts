// Connects the search for places (src/ui/search) with the game
import {
  cityEntries,
  hotspotEntries,
  type CityPlace,
  type SearchEntry,
} from '../../../domain/search/place-search';
import { SpotSearch } from '../../../ui/search/spot-search';
import { content, dataFolder } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

async function loadCity(): Promise<SearchEntry[]> {
  const response = await fetch(`${dataFolder}search.json`);
  const places = response.ok ? ((await response.json()) as CityPlace[]) : [];
  return cityEntries(places, parts.citymap.cityArea(), content.hotspots.kindRanks);
}

export function setup(): void {
  new SpotSearch(parts.guide.guideWindow, content.menus.guide, hotspotEntries(content.hotspots.groups), {
    player: () => game,
    loadCity,
    hasKeyboard: parts.menuHost.hasKeyboard(),
  });
}
