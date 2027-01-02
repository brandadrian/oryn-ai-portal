const DIRECTIONS = 16;
const SEARCH_M = 16;
const SEARCH_STEP_M = 0.5;
/** With this much room a direction is good enough */
const ENOUGH_ROOM = 27;

/** How far the view is free in metres, at most 16. `isSolid` gets the distance from the player. */
export function freeView(isSolid: (distance: number) => boolean): number {
  let distance = 0;
  while (distance < SEARCH_M && !isSolid(distance)) distance += SEARCH_STEP_M;
  return distance;
}

/** Nobody arrives with a wall before the eyes: keeps the direction or takes the one with the most room. */
export function openDirection(wish: number, roomAt: (direction: number) => number): number {
  let best = wish;
  let most = roomAt(wish);
  if (most >= ENOUGH_ROOM) return wish;
  for (let i = 1; i < DIRECTIONS; i++) {
    const direction = wish + (i * Math.PI) / (DIRECTIONS / 2);
    const room = roomAt(direction);
    if (room > most) [best, most] = [direction, room];
  }
  return best;
}
