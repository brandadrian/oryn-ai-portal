// Where the tables of a restaurant stand outside and who sits at them (FR-128)
import type { BeerGardenContent, BeerGardensContent } from '../../content/schemas/beer-gardens';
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

type Taken = BeerGardensContent['taken'];

/** Two to four guests at a table, as many as it has seats */
function guestsAt(seats: readonly Seated[], random: Random): Guest[] {
  const most = Math.max(FEWEST_GUESTS, seats.length);
  const size = FEWEST_GUESTS + Math.floor(random() * (most - FEWEST_GUESTS + 1));
  return seats.slice(0, size).map((seat) => ({ ...seat, holdsGlass: random() < 1 / DRINKS_ONE_IN }));
}

/** All tables of a garden with the guests of this quality level. */
export function planGarden(
  garden: BeerGardenContent,
  taken: Taken,
  level: string,
  random: Random,
): GardenTable[] {
  const tables = gardenTables(garden);
  const count = tables.length;
  // Even the smallest garden has guests on a PC
  const pc = Math.max(1, Math.round(taken.pc * count));
  const takenCount = numberAt({ pc, phone: Math.round(taken.phone * count) }, level);
  const withGuests = new Set(shuffled(count, random).slice(0, takenCount));
  return tables.map((table, i) => ({
    ...table,
    guests: withGuests.has(i) ? guestsAt(seatsOf(table), random) : [],
  }));
}

/** A table that a place draws in its own look, with the seats around it */
export interface ServedTable {
  x: number;
  z: number;
  seats: readonly Seated[];
}

/** Seats around a table: the first one in the direction `turn`, all look at the middle. */
export function seatsAround([x, z]: readonly [number, number], turn: number, count: number, reach: number) {
  return Array.from({ length: count }, (_, i): Seated => {
    const around = turn + (i * 2 * Math.PI) / count;
    return { x: x + reach * Math.sin(around), z: z + reach * Math.cos(around), angle: around + Math.PI };
  });
}

/** Guests of the table with this number in the list. The taken ones are spread evenly over the list. */
export function servedGuests(
  { seats }: ServedTable,
  number: number,
  taken: Taken,
  level: string,
  random: Random,
): Guest[] {
  const share = numberAt({ pc: taken.pc * 100, phone: taken.phone * 100 }, level) / 100;
  const isTaken = Math.floor((number + 1) * share) > Math.floor(number * share);
  return isTaken ? guestsAt(seats, random) : [];
}
