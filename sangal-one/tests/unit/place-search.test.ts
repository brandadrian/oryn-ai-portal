import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/hotspots.json';
import start from '../../src/content/2027/start.json';
import {
  cityEntries,
  formatDistance,
  hotspotEntries,
  plainText,
  searchPlaces,
  type CityPlace,
} from '../../src/domain/search/place-search';

const AREA = { west: -6000, east: 6000, north: -6000, south: 6000 };
const MARKET_SQUARE = { x: -151, z: -153 };
const CITY: CityPlace[] = [
  ['Bäckerei am Bahnhof', 'Laden', -480, 130],
  ['Bahnhofstrasse', 'Strasse', -420, 90],
  ['Bahnhof Nord', 'Bushaltestelle', -500, 60],
  ['Migros', 'Laden', 4000, 0],
  ['Migros', 'Laden', -200, -100],
  ['Zürcher Strasse', 'Strasse', -900, 300],
  ['Am Rand', 'Laden', 5900, 0],
];
const entries = [...hotspotEntries(content.groups), ...cityEntries(CITY, AREA, content.kindRanks)];
const namesFor = (text: string, player = MARKET_SQUARE) =>
  searchPlaces(entries, text, player).map(({ spot }) => spot.name);

describe('plainText', () => {
  it.each([
    ['Zürcher', 'zurcher'],
    ['Zuercher', 'zurcher'],
    ['  Café «Gschwend» ', 'cafe gschwend'],
    ['Zoe', 'zo'],
    ['Aepfel', 'apfel'],
    ['Muenchen', 'munchen'],
    ['Hauptstrasse, Zürich!', 'hauptstrasse zurich'],
    ['Bahnhof 5', 'bahnhof 5'],
    ['ÄÖÜ', 'aou'],
  ])('«%s» becomes «%s»', (text, expected) => {
    expect(plainText(text)).toBe(expected);
  });
});

describe('searchPlaces', () => {
  it.each([
    ['olma', 'Olma'],
    ['hsg', 'Universität'],
    ['zuercher str', 'Zürcher Strasse'],
  ])('«%s» finds «%s» first', (text, expected) => {
    expect(namesFor(text)[0]).toBe(expected);
  });

  it('shows known places before shops, then streets and stops', () => {
    // New hotspots may be found too, only the order counts
    const ranked = ['Bahnhof', 'Bäckerei am Bahnhof', 'Bahnhofstrasse', 'Bahnhof Nord'];
    expect(namesFor('bahnhof').filter((name) => ranked.includes(name))).toEqual(ranked);
  });

  it('shows the closer one of two shops with the same name first', () => {
    const closest = (player: { x: number; z: number }) => searchPlaces(entries, 'migros', player)[0]?.spot.x;
    expect(closest(MARKET_SQUARE)).toBe(-200);
    expect(closest({ x: 3900, z: 0 })).toBe(4000);
  });

  it.each(['', '  ', '«»', 'qqqq', 'olma qqqq'])('finds nothing for «%s»', (text) => {
    expect(namesFor(text)).toEqual([]);
  });

  it('finds one or two letters only at the start of a word', () => {
    expect(namesFor('gr')).toContain('Grabenhalle');
    expect(namesFor('gr')).not.toContain('Migros');
    expect(namesFor('gro')).toContain('Migros');
  });

  it('shows at most 18 hits', () => {
    const many: CityPlace[] = Array.from({ length: 40 }, (_, i) => [`Bar ${i}`, 'Bar', i, 0]);
    expect(searchPlaces(cityEntries(many, AREA, {}), 'bar', MARKET_SQUARE)).toHaveLength(18);
  });

  it('leaves out places at the edge of the city', () => {
    expect(namesFor('am rand')).toEqual([]);
  });
});

describe('formatDistance', () => {
  it.each([
    [344, '340 m'],
    [949, '950 m'],
    [1250, '1,3 km'],
    [0, '0 m'],
    [950, '0,9 km'],
    [999, '1,0 km'],
    [1234, '1,2 km'],
    [10000, '10,0 km'],
  ])('%d m is shown as «%s»', (metres, expected) => {
    expect(formatDistance(metres)).toBe(expected);
  });
});

describe('known places', () => {
  const names = content.groups.flatMap(({ places }) => places.map(({ name }) => name));

  it('have names that occur only once', () => {
    expect(new Set(names).size).toBe(names.length);
  });

  it.each(start.places.map(({ name }) => name))('the start place %s is one of them', (place) => {
    expect(names).toContain(place);
  });

  it.each(names)('%s is found first by its own name', (name) => {
    expect(namesFor(name)[0]).toBe(name);
  });
});
