import type { CityYear } from '../years/city-year';
import { START_YEAR } from '../years/start-year';

/** The only place that knows which years there are. Each one is loaded on its own. */
const YEARS = {
  '2027': () => import('../years/2027'),
} satisfies Record<string, () => Promise<{ year: CityYear }>>;

export type YearName = keyof typeof YEARS;

export async function loadYear(name: YearName = START_YEAR): Promise<CityYear> {
  const { year } = await YEARS[name]();
  return year;
}
