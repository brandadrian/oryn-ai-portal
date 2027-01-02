// The new people sit in the buses, trains and cars near the player
import type { Object3D } from 'three';
import { SeatedPeople } from '../../../world/people/seated-people';
import { gameModels } from '../core/game-models';
import { parts } from '../parts';

const LOOK = 'people-seated';
/** On a phone only the drivers are on board */
const PHONE = { most: 8, near: 18 };
const NEAR_M = 45;
const SEATED_PER_WALKER = 4;

let seated: SeatedPeople;
let isLoading = false;

/** The figures are loaded with the first vehicle that has seats. Without the file the seats stay empty */
async function load(): Promise<void> {
  isLoading = true;
  const model = await gameModels().create(LOOK);
  if (model) seated.dress(model);
}

/** Call after the model was added to the scene */
export function seatPeople(vehicle: Object3D): void {
  if (!isLoading) void load();
  seated.add(vehicle);
}

export function placeSeated(): void {
  seated.update(parts.renderer.C.position);
}

export function setup(): void {
  const { big, nearPeople } = parts.levels.DETAIL;
  seated = new SeatedPeople(big ? { most: nearPeople * SEATED_PER_WALKER, near: NEAR_M } : PHONE);
  parts.renderer.S.add(seated.root);
}
