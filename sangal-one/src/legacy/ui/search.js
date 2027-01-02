// SANGAL ONE · Connects the search for places (src/ui/search) with the former scripts
import { parts } from '../parts.js';
import { cityEntries, hotspotEntries } from '../../domain/search/place-search';
import { SpotSearch } from '../../ui/search/spot-search';
import { content, dataFolder } from '../core/loaded-data.js';
import { game } from '../core/state.js';

async function loadCity() {
  const response = await fetch(`${dataFolder}search.json`);
  const places = response.ok ? await response.json() : [];
  return cityEntries(places, parts.citymap.cityArea(), content.hotspots.kindRanks);
}

export function setup() {
  const host = { player: () => game, loadCity, hasKeyboard: parts.menuHost.hasKeyboard() };
  new SpotSearch(parts.guide.guideWindow, content.menus.guide, hotspotEntries(content.hotspots.groups), host);
}
