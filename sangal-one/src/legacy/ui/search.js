// SANGAL ONE · Connects the search for places (src/ui/search) with the former scripts
import { cityEntries, hotspotEntries } from '../../domain/search/place-search';
import { SpotSearch } from '../../ui/search/spot-search';
import { cityArea } from './citymap.js';
import { content, dataFolder } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { guideWindow } from './guide.js';
import { hasKeyboard } from './menu-host.js';

async function loadCity() {
  const response = await fetch(`${dataFolder}search.json`);
  const places = response.ok ? await response.json() : [];
  return cityEntries(places, cityArea(), content.hotspots.kindRanks);
}

export function setup() {
  const host = { player: () => game, loadCity, hasKeyboard: hasKeyboard() };
  new SpotSearch(guideWindow, content.menus.guide, hotspotEntries(content.hotspots.groups), host);
}
