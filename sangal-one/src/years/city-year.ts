import type { MultergasseContent } from '../content/schemas/multergasse';
import type { UnderpassesContent } from '../content/schemas/underpasses';
import type { MustardContent } from '../content/schemas/mustard';
import type { NeumarktContent } from '../content/schemas/neumarkt';
import type { PhoneContent } from '../content/schemas/phone';
import type { RoadTrafficContent } from '../content/schemas/road-traffic';
import type { RoadVehiclesContent } from '../content/schemas/road-vehicles';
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
  underpasses?: UnderpassesContent;
  scooters?: ScootersContent;
  multergasse?: MultergasseContent;
  neumarkt?: NeumarktContent;
  phone?: PhoneContent;
  roadTraffic?: RoadTrafficContent;
  roadVehicles?: RoadVehiclesContent;
}
