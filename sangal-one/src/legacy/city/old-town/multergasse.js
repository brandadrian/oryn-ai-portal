// SANGAL ONE · Multergasse, now in world/places/old-town/multergasse/. All shops, colours and positions: content/2027/multergasse.json
import { drawMultergasse } from '../../../world/places/old-town/multergasse/multergasse';
import { game } from '../../core/state.js';
import { content, measured } from '../../core/loaded-data.js';
import { placeTools } from '../place-tools.js';

export function setup() {
  drawMultergasse(placeTools(), game.batch, content.multergasse, measured);
}
