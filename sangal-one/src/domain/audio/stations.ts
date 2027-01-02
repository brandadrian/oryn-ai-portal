/** Number of the station the radio starts with when nothing (valid) is stored. 0 is off. */
const FIRST_STATION = 1;

export function readStation(stored: string | null, stationCount: number): number {
  const station = stored === null ? FIRST_STATION : Number(stored);
  const isKnown = Number.isInteger(station) && station >= 0 && station <= stationCount;
  return isKnown ? station : FIRST_STATION;
}

/** From station to station, then off, then the first one again. */
export const nextStation = (station: number, stationCount: number): number =>
  (station + 1) % (stationCount + 1);
