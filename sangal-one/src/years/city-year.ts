import type { SoundsContent } from '../content/schemas/sounds';
import type { RadioContent } from '../content/schemas/radio';
import type { FootballContent } from '../content/schemas/football';
import type { MultergasseContent } from '../content/schemas/multergasse';
import type { UnderpassesContent } from '../content/schemas/underpasses';
import type { MustardContent } from '../content/schemas/mustard';
import type { NeumarktContent } from '../content/schemas/neumarkt';
import type { StreetHousesContent } from '../content/schemas/houses';
import type { OldTownShopsContent } from '../content/schemas/old-town-shops';
import type { PhoneContent } from '../content/schemas/phone';
import type { ScootersContent } from '../content/schemas/scooters';
import type { ChurchesContent } from '../content/schemas/churches';
import type { UniversityContent } from '../content/schemas/university';
import type { MuehleggContent } from '../content/schemas/muehlegg';
import type { LandmarksContent } from '../content/schemas/landmarks';
import type { EspenmoosContent } from '../content/schemas/espenmoos';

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
  mustard?: MustardContent;
  sounds?: SoundsContent;
  radio?: RadioContent;
  football?: FootballContent;
  underpasses?: UnderpassesContent;
  scooters?: ScootersContent;
  multergasse?: MultergasseContent;
  neumarkt?: NeumarktContent;
  oldTownShops?: OldTownShopsContent;
  /** Houses of this street that are described by hand */
  spisergasse?: StreetHousesContent;
  phone?: PhoneContent;
  churches?: ChurchesContent;
  university?: UniversityContent;
  muehlegg?: MuehleggContent;
  landmarks?: LandmarksContent;
  espenmoos?: EspenmoosContent;
}
