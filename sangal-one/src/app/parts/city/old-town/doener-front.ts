// Front of the Haus des Döners in the Spisergasse, see world/places/doener/. The room: parts/people/doener.ts
import { createPlacedSurface } from '../../../../world/rendering/materials';
import { drawDoenerFront } from '../../../../world/places/doener/front';
import { ShopPlace } from '../../../../world/places/doener/layout';
import { content } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

const DARK = 0x1c1917;

/** After all houses of the old town are drawn and before they are joined */
export function setup(): void {
  const { doener } = content;
  const dark = createPlacedSurface(parts.facades.cityKit.plasters.get(16), DARK);
  drawDoenerFront(game.batch, doener, new ShopPlace(doener), dark);
}
