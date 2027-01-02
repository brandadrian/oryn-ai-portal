// Headquarters of the Kantonalbank. Drawn by world/places/kantonalbank/, content in content/2027/kantonalbank.json
import { addKantonalbank } from '../../../../world/places/kantonalbank/kantonalbank';
import { content, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

export function setup(): void {
  addKantonalbank(parts.renderer.S, content.kantonalbank, {
    collect: parts.districtBuild.collect,
    detailDistance: parts.levels.DETAIL.walls,
    town: measured,
    groundAt: game.ground,
  });
}
