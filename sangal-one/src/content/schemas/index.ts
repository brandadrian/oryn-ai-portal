// Shape of the content files. The build checks every file against its schema, the types are derived from it
import { abbey } from './abbey';
import { beerGardens } from './beer-gardens';
import { blumenbergplatz } from './blumenbergplatz';
import { bridges } from './bridges';
import { buses } from './buses';
import { campusPeople } from './campus-people';
import { centre } from './centre';
import { churches } from './churches';
import { controls } from './controls';
import { districtStreets } from './district-streets';
import { credits } from './credits';
import { daylight } from './daylight';
import { doener } from './doener';
import { dreiweieren } from './dreiweieren';
import { espenmoos } from './espenmoos';
import { football } from './football';
import { grass } from './grass';
import { graben } from './graben';
import { facades } from './facades';
import { grabenhalle } from './grabenhalle';
import { hotspots } from './hotspots';
import { landmarks } from './landmarks';
import { loading } from './loading';
import { lounge } from './lounge';
import { menus } from './menus';
import { missions } from './missions';
import { models } from './models';
import { muehlegg } from './muehlegg';
import { multergasse } from './multergasse';
import { mustard } from './mustard';
import { pipoGreeting } from './pipo-greeting';
import { neumarkt } from './neumarkt';
import { oldTownFurniture } from './old-town-furniture';
import { oldTownHouses } from './old-town-houses';
import { oldTownLandmarks } from './old-town-landmarks';
import { oldTownPaving } from './old-town-paving';
import { oldTownShops } from './old-town-shops';
import { people } from './people';
import { phone } from './phone';
import { posters } from './posters';
import { radio } from './radio';
import { rail } from './rail';
import { roadTraffic } from './road-traffic';
import { roadVehicles } from './road-vehicles';
import { scooters } from './scooters';
import { sounds } from './sounds';
import { signs } from './signs';
import { south } from './south';
import { stadium } from './stadium';
import { stadiumStreets } from './stadium-streets';
import { start } from './start';
import { stationParks } from './station-parks';
import { station } from './station';
import { streetHouses } from './houses';
import { streetMusicians } from './street-musicians';
import { streetPeople } from './street-people';
import { streetThings } from './street-things';
import { talk } from './talk';
import { tibits } from './tibits';
import { kantonalbank } from './kantonalbank';
import { underpasses } from './underpasses';
import { university } from './university';
import { voices } from './voices';
import { waters } from './waters';

export const schemas = {
  'beer-gardens': beerGardens,
  'campus-people': campusPeople,
  'east-lanes': oldTownHouses,
  'market-square': oldTownHouses,
  'old-town-furniture': oldTownFurniture,
  'old-town-landmarks': oldTownLandmarks,
  'old-town-paving': oldTownPaving,
  'old-town-shops': oldTownShops,
  'district-streets': districtStreets,
  'road-traffic': roadTraffic,
  'road-vehicles': roadVehicles,
  'station-parks': stationParks,
  'street-musicians': streetMusicians,
  'street-people': streetPeople,
  'street-things': streetThings,
  'west-lanes': oldTownHouses,
  abbey,
  blumenbergplatz,
  bridges,
  buses,
  centre,
  churches,
  controls,
  credits,
  daylight,
  doener,
  dreiweieren,
  espenmoos,
  facades,
  football,
  graben,
  grass,
  grabenhalle,
  hotspots,
  landmarks,
  loading,
  lounge,
  menus,
  missions,
  models,
  muehlegg,
  multergasse,
  mustard,
  neumarkt,
  people,
  'pipo-greeting': pipoGreeting,
  phone,
  posters,
  radio,
  rail,
  scooters,
  sounds,
  signs,
  south,
  spisergasse: streetHouses,
  stadium,
  'stadium-streets': stadiumStreets,
  start,
  station,
  talk,
  tibits,
  kantonalbank,
  underpasses,
  university,
  voices,
  waters,
};
