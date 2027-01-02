import type { SoundsContent } from '../content/schemas/sounds';
import type { RadioContent } from '../content/schemas/radio';
import type { FootballContent } from '../content/schemas/football';
import type { MultergasseContent } from '../content/schemas/multergasse';
import type { UnderpassesContent } from '../content/schemas/underpasses';
import type { MustardContent } from '../content/schemas/mustard';
import type { NeumarktContent } from '../content/schemas/neumarkt';
import type { StreetHousesContent } from '../content/schemas/houses';
import type { OldTownShopsContent } from '../content/schemas/old-town-shops';
import type { OldTownLandmarksContent } from '../content/schemas/old-town-landmarks';
import type { OldTownPavingContent } from '../content/schemas/old-town-paving';
import type { AbbeyContent } from '../content/schemas/abbey';
import type { GrabenContent } from '../content/schemas/graben';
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
  mustard?: MustardContent;
  sounds?: SoundsContent;
  radio?: RadioContent;
  football?: FootballContent;
  underpasses?: UnderpassesContent;
  scooters?: ScootersContent;
  multergasse?: MultergasseContent;
  neumarkt?: NeumarktContent;
  oldTownShops?: OldTownShopsContent;
  oldTownLandmarks?: OldTownLandmarksContent;
  oldTownPaving?: OldTownPavingContent;
  abbey?: AbbeyContent;
  graben?: GrabenContent;
  /** Houses of this street that are described by hand */
  spisergasse?: StreetHousesContent;
  phone?: PhoneContent;
}
