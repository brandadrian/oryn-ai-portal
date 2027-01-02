// Connects the texts about known places (src/ui/place-info) with the game
import { PlaceNotes } from '../../../domain/map/place-notes';
import { PlaceCard } from '../../../ui/place-info/place-card';
import { dataFolder } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** One line of place-texts.json */
type NoteLine = readonly [name: string, x: number, z: number, text: string];

/** Metres per second */
const FAST = 6;

const isFast = (): boolean => game.drive && Math.abs(game.v) > FAST;

async function loadNotes(): Promise<PlaceNotes> {
  const response = await fetch(`${dataFolder}place-texts.json`);
  const notes = response.ok ? ((await response.json()) as NoteLine[]) : [];
  return new PlaceNotes(notes.map(([name, x, z, text]) => ({ name, x, z, text })));
}

export function setup(): void {
  const { isMapOpen, isWindowOpen } = parts.menuHost;
  const card = new PlaceCard({
    player: () => game,
    isBusy: () => isMapOpen() || isWindowOpen() || isFast(),
  });
  loadNotes().then(
    (notes) => {
      card.useNotes(notes);
    },
    () => {
      // Without the texts the game goes on as usual
    },
  );
}
