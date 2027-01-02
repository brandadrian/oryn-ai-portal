import type { HotspotsContent } from '../../content/schemas/hotspots';
import { distanceBetween, type Point } from '../../shared/geometry';
import type { Area } from '../map/area';

/** A place to jump to, with the point that the player looks at afterwards. */
export interface Spot extends Point {
  name: string;
  hint: string;
  lookX: number;
  lookZ: number;
}

export interface SearchEntry {
  spot: Spot;
  /** 0 for a hotspot, 1 for a shop, higher for streets, bus stops and car parks */
  rank: number;
  plainName: string;
  plainHint: string;
  /** Everything the words are searched in */
  plainText: string;
}

/** One line of the list of the whole city: name, kind, x, z */
export type CityPlace = readonly [name: string, kind: string, x: number, z: number];

const MAX_HITS = 18;
const POINTS_PER_RANK = 10;
const MAX_DISTANCE_POINTS = 8;
const METRES_PER_POINT = 700;
const DEFAULT_RANK = 1;
/** Places at the edge of the city have no ground around them */
const EDGE_M = 150;

/** Text without umlauts and punctuation: Zürcher, Zuercher and Zurcher become the same. */
export function plainText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä|ae/g, 'a')
    .replace(/ö|oe/g, 'o')
    .replace(/ü|ue/g, 'u')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function createEntry(spot: Spot, rank: number, searchWords = ''): SearchEntry {
  return {
    spot,
    rank,
    plainName: plainText(spot.name),
    plainHint: plainText(spot.hint),
    plainText: plainText(`${spot.name} ${spot.hint} ${searchWords}`),
  };
}

export function hotspotEntries(groups: HotspotsContent['groups']): SearchEntry[] {
  return groups.flatMap(({ places }) => places.map((place) => createEntry(place, 0, place.searchWords)));
}

export function cityEntries(
  places: readonly CityPlace[],
  area: Area,
  kindRanks: Readonly<Record<string, number>>,
): SearchEntry[] {
  const isInside = ([, , x, z]: CityPlace) =>
    x > area.west + EDGE_M && x < area.east - EDGE_M && z > area.north + EDGE_M && z < area.south - EDGE_M;
  return places
    .filter(isInside)
    .map(([name, hint, x, z]) =>
      createEntry({ name, hint, x, z, lookX: x, lookZ: z }, kindRanks[hint] ?? DEFAULT_RANK),
    );
}

/** Short words only match the start of a word, longer ones also the middle. */
const hasWord = ({ plainText: text }: SearchEntry, word: string): boolean =>
  ` ${text}`.includes(` ${word}`) || (word.length > 2 && text.includes(word));

/** Fewer points are better. */
function namePoints({ plainName, plainHint, rank }: SearchEntry, query: string): number {
  if (plainName === query) return 0;
  if (plainName.startsWith(query)) return 2;
  if (` ${plainName}`.includes(` ${query}`)) return 5;
  if (rank > 0) return 12;
  return plainHint.includes(query) ? 6 : 13;
}

/** The best hits first: known places, then shops, then streets and stops, each with the near ones first. */
export function searchPlaces(entries: readonly SearchEntry[], text: string, player: Point): SearchEntry[] {
  const query = plainText(text);
  if (!query) return [];
  const words = query.split(' ');
  return entries
    .filter((entry) => words.every((word) => hasWord(entry, word)))
    .map((entry) => ({
      entry,
      points:
        entry.rank * POINTS_PER_RANK +
        namePoints(entry, query) +
        Math.min(MAX_DISTANCE_POINTS, distanceBetween(player, entry.spot) / METRES_PER_POINT),
    }))
    .sort((first, second) => first.points - second.points)
    .slice(0, MAX_HITS)
    .map(({ entry }) => entry);
}

/** «340 m» or «1,2 km» */
export function formatDistance(metres: number): string {
  if (metres < 950) return `${Math.round(metres / 10) * 10} m`;
  return `${(metres / 1000).toFixed(1).replace('.', ',')} km`;
}
