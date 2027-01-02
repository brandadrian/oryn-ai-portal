// Multergasse, see world/places/old-town/multergasse/. All shops, colours and positions: content/2027/multergasse.json
import { drawMultergasse } from '../../../../world/places/old-town/multergasse/multergasse';
import { content, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

export function setup(): void {
  drawMultergasse(parts.placeTools.placeTools(), game.batch, content.multergasse, measured);
}
