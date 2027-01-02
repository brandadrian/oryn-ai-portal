import type { BeerGardensContent } from '../content/schemas/beer-gardens';
import type { StreetMusiciansContent } from '../content/schemas/street-musicians';
import type { CampusPeopleContent } from '../content/schemas/campus-people';
import type { ControlsContent } from '../content/schemas/controls';
import type { CreditsContent } from '../content/schemas/credits';
import type { DistrictStreetsContent } from '../content/schemas/district-streets';
import type { DaylightContent } from '../content/schemas/daylight';
import type { DoenerContent } from '../content/schemas/doener';
import type { DreiweierenContent } from '../content/schemas/dreiweieren';
import type { HotspotsContent } from '../content/schemas/hotspots';
import type { LoadingContent } from '../content/schemas/loading';
import type { MenusContent } from '../content/schemas/menus';
import type { ModelsContent } from '../content/schemas/models';
import type { StartContent } from '../content/schemas/start';
import type { SoundsContent } from '../content/schemas/sounds';
import type { SignsContent } from '../content/schemas/signs';
import type { SouthContent } from '../content/schemas/south';
import type { StadiumContent } from '../content/schemas/stadium';
import type { StadiumStreetsContent } from '../content/schemas/stadium-streets';
import type { RadioContent } from '../content/schemas/radio';
import type { CentreContent } from '../content/schemas/centre';
import type { FootballContent } from '../content/schemas/football';
import type { FacadesContent } from '../content/schemas/facades';
import type { GrabenhalleContent } from '../content/schemas/grabenhalle';
import type { LoungeContent } from '../content/schemas/lounge';
import type { BridgesContent } from '../content/schemas/bridges';
import type { OldTownFurnitureContent } from '../content/schemas/old-town-furniture';
import type { StreetThingsContent } from '../content/schemas/street-things';
import type { MultergasseContent } from '../content/schemas/multergasse';
import type { TalkContent } from '../content/schemas/talk';
import type { TibitsContent } from '../content/schemas/tibits';
import type { KantonalbankContent } from '../content/schemas/kantonalbank';
import type { UnderpassesContent } from '../content/schemas/underpasses';
import type { MustardContent } from '../content/schemas/mustard';
import type { PipoGreetingContent } from '../content/schemas/pipo-greeting';
import type { NeumarktContent } from '../content/schemas/neumarkt';
import type { BlumenbergplatzContent } from '../content/schemas/blumenbergplatz';
import type { StationParksContent } from '../content/schemas/station-parks';
import type { StationContent } from '../content/schemas/station';
import type { StreetHousesContent } from '../content/schemas/houses';
import type { OldTownShopsContent } from '../content/schemas/old-town-shops';
import type { OldTownLandmarksContent } from '../content/schemas/old-town-landmarks';
import type { OldTownPavingContent } from '../content/schemas/old-town-paving';
import type { AbbeyContent } from '../content/schemas/abbey';
import type { GrassContent } from '../content/schemas/grass';
import type { GrabenContent } from '../content/schemas/graben';
import type { StreetPeopleContent } from '../content/schemas/street-people';
import type { PeopleContent } from '../content/schemas/people';
import type { OldTownHousesContent } from '../content/schemas/old-town-houses';
import type { MissionsContent } from '../content/schemas/missions';
import type { PhoneContent } from '../content/schemas/phone';
import type { PostersContent } from '../content/schemas/posters';
import type { RailContent } from '../content/schemas/rail';
import type { BusesContent } from '../content/schemas/buses';
import type { RoadTrafficContent } from '../content/schemas/road-traffic';
import type { RoadVehiclesContent } from '../content/schemas/road-vehicles';
import type { ScootersContent } from '../content/schemas/scooters';
import type { WatersContent } from '../content/schemas/waters';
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
  centre?: CentreContent;
  /** Names of buttons and windows, the same in every year */
  menus: MenusContent;
  controls: ControlsContent;
  credits: CreditsContent;
  /** Sun, sky, haze and reflections */
  daylight: DaylightContent;
  hotspots: HotspotsContent;
  start: StartContent;
  loading: LoadingContent;
  campusPeople?: CampusPeopleContent;
  /** Shapes and pictures of vehicles and figures */
  models?: ModelsContent;
  mustard?: MustardContent;
  pipoGreeting?: PipoGreetingContent;
  sounds?: SoundsContent;
  signs?: SignsContent;
  south?: SouthContent;
  dreiweieren?: DreiweierenContent;
  stadium?: StadiumContent;
  stadiumStreets?: StadiumStreetsContent;
  radio?: RadioContent;
  football?: FootballContent;
  grabenhalle?: GrabenhalleContent;
  lounge?: LoungeContent;
  underpasses?: UnderpassesContent;
  scooters?: ScootersContent;
  multergasse?: MultergasseContent;
  neumarkt?: NeumarktContent;
  blumenbergplatz?: BlumenbergplatzContent;
  station?: StationContent;
  stationParks?: StationParksContent;
  /** Former bank at the station square */
  tibits?: TibitsContent;
  kantonalbank?: KantonalbankContent;
  doener?: DoenerContent;
  bridges?: BridgesContent;
  oldTownFurniture?: OldTownFurnitureContent;
  streetThings?: StreetThingsContent;
  oldTownShops?: OldTownShopsContent;
  oldTownLandmarks?: OldTownLandmarksContent;
  oldTownPaving?: OldTownPavingContent;
  abbey?: AbbeyContent;
  graben?: GrabenContent;
  grass?: GrassContent;
  /** Houses of this street that are described by hand */
  spisergasse?: StreetHousesContent;
  people?: PeopleContent;
  /** Restaurants with tables and guests outside */
  beerGardens?: BeerGardensContent;
  streetPeople?: StreetPeopleContent;
  /** Musicians who play in the street, with their tunes */
  streetMusicians?: StreetMusiciansContent;
  talk?: TalkContent;
  /** Houses described by hand in the lanes west and east of the Marktgasse and around the market square */
  westLanes?: OldTownHousesContent;
  eastLanes?: OldTownHousesContent;
  marketSquare?: OldTownHousesContent;
  /** Plaster, stains, shutters, flower boxes and lit windows of fronts drawn by hand */
  facades?: FacadesContent;
  phone?: PhoneContent;
  posters?: PostersContent;
  missions?: MissionsContent;
  rail?: RailContent;
  districtStreets?: DistrictStreetsContent;
  buses?: BusesContent;
  roadTraffic?: RoadTrafficContent;
  roadVehicles?: RoadVehiclesContent;
  waters?: WatersContent;
  churches?: ChurchesContent;
  university?: UniversityContent;
  muehlegg?: MuehleggContent;
  landmarks?: LandmarksContent;
  espenmoos?: EspenmoosContent;
}
