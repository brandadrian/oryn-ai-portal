// Where the tables of a restaurant stand outside and who sits at them (FR-128)
import type { BeerGardenContent } from '../../content/schemas/beer-gardens';
import type { Random } from '../../shared/random';
import { numberAt, type Seated } from './place-crowd';

export interface Guest extends Seated {
  /** Has the glass in the hand, otherwise it stands on the table */
  holdsGlass: boolean;
}

export interface GardenTable {
  x: number;
  z: number;
  /** Direction from the table to the chairs on its outer side */
  angle: number;
  guests: Guest[];
}

/** From the middle of a table to its chairs: to the side and away from it, in metres */
export const SEAT = { aside: 0.32, away: 0.74 } as const;
const SEATS = [
  [-1, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
] as const;
const FEWEST_GUESTS = 2;
/** One in so many guests is just about to drink */
const DRINKS_ONE_IN = 3;

/** A place beside (x, z), seen in the direction `angle` */
function beside({ x, z, angle }: Seated, aside: number, away: number): { x: number; z: number } {
  const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
  return { x: x + cosine * aside + sine * away, z: z - sine * aside + cosine * away };
}

export function seatsOf(table: Seated): Seated[] {
  return SEATS.map(([aside, away]) => ({
    ...beside(table, aside * SEAT.aside, away * SEAT.away),
    // Everybody looks across the table
    angle: away > 0 ? table.angle + Math.PI : table.angle,
  }));
}

/** The same numbers in the same order, mixed */
function shuffled(count: number, random: Random): number[] {
  const order = Array.from({ length: count }, (_, i) => ({ i, key: random() }));
  return order.sort((first, second) => first.key - second.key).map(({ i }) => i);
}

export function gardenTables({ at: [x, z], angle, tables }: BeerGardenContent): Seated[] {
  return tables.map(([along, away]) => ({ ...beside({ x, z, angle }, along, away), angle }));
}

/** Where the talk and the glasses of a garden are heard from */
export function gardenMiddle(garden: BeerGardenContent): [x: number, z: number] {
  const tables = gardenTables(garden);
  const middle = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  return [middle(tables.map(({ x }) => x)), middle(tables.map(({ z }) => z))];
}

/** All tables of a garden with the guests of this quality level. */
export function planGarden(garden: BeerGardenContent, level: string, random: Random): GardenTable[] {
  const tables = gardenTables(garden);
  const { pc, phone } = garden.taken;
  const count = tables.length;
  const takenCount = numberAt({ pc: Math.round(pc * count), phone: Math.round(phone * count) }, level);
  const taken = new Set(shuffled(count, random).slice(0, takenCount));
  return tables.map((table, i) => {
    if (!taken.has(i)) return { ...table, guests: [] };
    const size = FEWEST_GUESTS + Math.floor(random() * (SEATS.length - FEWEST_GUESTS + 1));
    const guests = seatsOf(table)
      .slice(0, size)
      .map((seat) => ({ ...seat, holdsGlass: random() < 1 / DRINKS_ONE_IN }));
    return { ...table, guests };
  });
}
