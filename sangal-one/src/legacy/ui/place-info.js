// SANGAL ONE · Connects the texts about known places (src/ui/place-info) with the former scripts
import { PlaceNotes } from '../../domain/map/place-notes';
import { PlaceCard } from '../../ui/place-info/place-card';
import { dataFolder } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { archive } from './guide.js';
import { info } from './info.js';
import { isMapOpen } from './menu-host.js';
import { settings } from './settings.js';
import { starting } from './start.js';

const isFast = () => game.drive && Math.abs(game.v) > 6;

async function loadNotes() {
  const response = await fetch(`${dataFolder}place-texts.json`);
  const notes = response.ok ? await response.json() : [];
  return new PlaceNotes(notes.map(([name, x, z, text]) => ({ name, x, z, text })));
}

export function setup() {
  const card = new PlaceCard({
    player: () => game,
    isBusy: () => isMapOpen() || archive.open || info.open || starting || settings.open || isFast(),
  });
  loadNotes().then(
    (notes) => card.useNotes(notes),
    () => {},
  );
}
