// Grass grows in squares that are fixed in the city. Squares behind the player are used again for those ahead

export const GRASS_CELL_M = 9;

export interface GrassCell {
  /** Place in the list of drawn squares */
  slot: number;
  column: number;
  row: number;
}

const keyOf = (column: number, row: number): string => `${column},${row}`;

export class GrassCells {
  readonly reach: number;
  /** Most squares that are needed at the same time */
  readonly slots: number;
  readonly #used = new Map<string, GrassCell>();
  readonly #free: number[];

  constructor(reach: number) {
    this.reach = reach;
    const side = Math.ceil(reach / GRASS_CELL_M) * 2 + 1;
    this.slots = side * side;
    this.#free = Array.from({ length: this.slots }, (_, slot) => slot);
  }

  /** Squares that have to be planted now, the nearest first, at most `most`. */
  next(x: number, z: number, most: number): GrassCell[] {
    for (const [key, { slot, column, row }] of this.#used)
      if (this.#distance(column, row, x, z) > this.reach) {
        this.#used.delete(key);
        this.#free.push(slot);
      }
    const [middle, line] = [Math.floor(x / GRASS_CELL_M), Math.floor(z / GRASS_CELL_M)];
    const around = Math.ceil(this.reach / GRASS_CELL_M);
    const missing: [distance: number, column: number, row: number][] = [];
    for (let column = middle - around; column <= middle + around; column++)
      for (let row = line - around; row <= line + around; row++) {
        const distance = this.#distance(column, row, x, z);
        if (distance <= this.reach && !this.#used.has(keyOf(column, row)))
          missing.push([distance, column, row]);
      }
    missing.sort(([first], [second]) => first - second);
    const planted: GrassCell[] = [];
    for (const [, column, row] of missing.slice(0, most)) {
      const slot = this.#free.pop();
      if (slot === undefined) break;
      const cell = { slot, column, row };
      this.#used.set(keyOf(column, row), cell);
      planted.push(cell);
    }
    return planted;
  }

  /** Plants everything again, for example after a tile was loaded. */
  clear(): void {
    for (const { slot } of this.#used.values()) this.#free.push(slot);
    this.#used.clear();
  }

  /** From the player to the nearest point of a square */
  #distance(column: number, row: number, x: number, z: number): number {
    const away = (place: number, index: number) =>
      Math.max(0, index * GRASS_CELL_M - place, place - (index + 1) * GRASS_CELL_M);
    return Math.hypot(away(x, column), away(z, row));
  }
}
