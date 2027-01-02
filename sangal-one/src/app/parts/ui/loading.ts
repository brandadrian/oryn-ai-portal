// Connects the loading screen with the game
import { LoadingScreen } from '../../../ui/loading/loading-screen';
import { isLoaded } from '../../../domain/city/tile';
import type { DistrictMap } from '../../../domain/city/district-map';
import type { Point } from '../../../shared/geometry';
import { pendingPictures } from '../../../world/rendering/picture-loader';
import { firstPicture } from '../../loading/first-picture';
import { LoadingGate } from '../../loading/loading-gate';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

export let gate: LoadingGate;

const districts = (): DistrictMap => {
  const source: { districts: DistrictMap } = parts.districts;
  return source.districts;
};

/** The player has left the start screen: wait for the surroundings of the chosen place. */
export function coverStart(name?: string): void {
  void gate.coverStart({
    place: { x: game.x, z: game.z },
    name,
    back: () => {
      parts.start.showStart();
    },
  });
}

/** Everything is set up. The screen stays until the city is visible, then the start screen takes over. */
export function finishStart(): void {
  void firstPicture({
    drawn: () => parts.renderer.R.info.render.frame,
    pendingPictures,
    nextFrame: () => new Promise((resolve) => requestAnimationFrame(resolve)),
    now: () => performance.now(),
  }).then(() => {
    // A jump from the address is still under way: its arrival opens the screen
    if (parts.citymap.travelTarget) return;
    if (parts.start.starting) gate.open();
    // Without a start screen the player waits here for the surroundings
    else coverStart();
  });
}

export function setup(): void {
  gate = new LoadingGate({
    screen: new LoadingScreen(),
    content: { labels: content.menus.loading, loading: content.loading },
    // The city has its own seeded numbers, the choice of a saying must not use them up
    random: Math.random,
    world: {
      keysAround: ({ x, z }: Point, reach) =>
        districts()
          .keysAround(x, z, reach)
          .filter((key) => districts().known.has(key)),
      isBuilt: (key) => isLoaded(districts().tiles.get(key)),
      load: (key) => parts.districts.loadTile(key),
    },
  });
}
