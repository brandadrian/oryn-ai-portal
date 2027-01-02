// SANGAL ONE · Joins the finished old town to a few bodies, see world/city/join-old-town.ts
import { joinOldTown } from '../../world/city/join-old-town';
import { cityKit } from '../city/facades.js';
import { DETAIL } from './quality/levels.js';
import { S } from './renderer.js';

export function setup() {
  joinOldTown(S, cityKit.signs, { sheetPx: DETAIL.big ? 4096 : 2048, signScale: DETAIL.signs });
}
