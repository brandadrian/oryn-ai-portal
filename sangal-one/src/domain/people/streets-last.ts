/**
 * Reads a list that grows while it is read. What lies on a street waits in `later` until nothing else is
 * left, so that ways found like this touch streets as little as possible.
 */
export function* streetsLast(cells: number[], later: number[]): Generator<number> {
  for (let i = 0; i < cells.length || later.length; i++) {
    if (i === cells.length) for (const cell of later.splice(0)) cells.push(cell);
    yield cells[i] ?? 0;
  }
}
