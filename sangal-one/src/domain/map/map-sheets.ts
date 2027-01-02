import type { Area } from './area';

export const SHEET_SIZE_M = 1000;
/** Below this many pixels per metre the picture of the whole city is sharp enough */
const MIN_SCALE_FOR_SHEETS = 0.3;

export interface MapSheet {
  name: string;
  west: number;
  north: number;
}

/** The detailed map pictures that cover the visible part of the city, none from far away. */
export function visibleSheets(city: Area, visible: Area, scale: number): MapSheet[] {
  if (scale < MIN_SCALE_FOR_SHEETS) return [];
  const first = (from: number, edge: number) => Math.max(0, Math.floor((from - edge) / SHEET_SIZE_M));
  const last = (to: number, end: number, edge: number) =>
    Math.floor((Math.min(to, end - 1) - edge) / SHEET_SIZE_M);
  const sheets: MapSheet[] = [];
  for (let i = first(visible.west, city.west); i <= last(visible.east, city.east, city.west); i++) {
    for (let j = first(visible.north, city.north); j <= last(visible.south, city.south, city.north); j++) {
      sheets.push({
        name: `map_${i}_${j}`,
        west: city.west + i * SHEET_SIZE_M,
        north: city.north + j * SHEET_SIZE_M,
      });
    }
  }
  return sheets;
}
