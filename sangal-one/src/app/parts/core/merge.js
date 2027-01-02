// SANGAL ONE · Joins the finished old town to a few bodies, see world/city/join-old-town.ts
import { parts } from '../parts';
import { joinOldTown } from '../../../world/city/join-old-town';

export function setup() {
  joinOldTown(parts.renderer.S, parts.facades.cityKit.signs, {
    sheetPx: parts.levels.DETAIL.big ? 4096 : 2048,
    signScale: parts.levels.DETAIL.signs,
  });
}
