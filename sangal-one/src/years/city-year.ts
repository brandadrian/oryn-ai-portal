import type { SoundsContent } from '../content/schemas/sounds';
import type { RadioContent } from '../content/schemas/radio';
import type { BlumenbergplatzContent } from '../content/schemas/blumenbergplatz';
import type { CentreContent } from '../content/schemas/centre';
import type { FootballContent } from '../content/schemas/football';
import type { GrabenhalleContent } from '../content/schemas/grabenhalle';
import type { MultergasseContent } from '../content/schemas/multergasse';
import type { UnderpassesContent } from '../content/schemas/underpasses';
import type { MustardContent } from '../content/schemas/mustard';
import type { NeumarktContent } from '../content/schemas/neumarkt';
import type { StreetHousesContent } from '../content/schemas/houses';
import type { OldTownShopsContent } from '../content/schemas/old-town-shops';
import type { PhoneContent } from '../content/schemas/phone';
import type { ScootersContent } from '../content/schemas/scooters';

/**
 * Everything that makes up one year of the city. What a year does not list does not exist in it,
 * so the rest of the program never has to ask which year it is.
 */
export interface CityYear {
  /** Folder of the measured city below the page, with a slash at the end. */
  dataFolder: string;
  content: YearContent;
  /** Builds places, people, vehicles, sounds and controls of this year. */
  setUp: () => void;
}

export interface YearContent {
  voices: Record<string, string>;
  blumenbergplatz?: BlumenbergplatzContent;
  centre?: CentreContent;
  mustard?: MustardContent;
  sounds?: SoundsContent;
  radio?: RadioContent;
  football?: FootballContent;
  grabenhalle?: GrabenhalleContent;
  underpasses?: UnderpassesContent;
  scooters?: ScootersContent;
  multergasse?: MultergasseContent;
  neumarkt?: NeumarktContent;
  oldTownShops?: OldTownShopsContent;
  /** Houses of this street that are described by hand */
  spisergasse?: StreetHousesContent;
  phone?: PhoneContent;
}
