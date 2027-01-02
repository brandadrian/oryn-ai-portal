// SANGAL ONE · Brings the parts together and sets them up in a fixed order
import { parts, type Parts } from './parts';
import * as assets from './core/assets';
import * as touch from './ui/touch';
import * as levels from './core/quality/levels';
import * as renderer from './core/renderer';
import * as terrain from './city/terrain';
import * as shapes from './core/shapes';
import * as facades from './city/facades';
import * as trees from './city/trees';
import * as houses from './city/old-town/houses';
import * as housesEast from './city/old-town/houses-east';
import * as housesWest from './city/old-town/houses-west';
import * as marketHouses from './city/old-town/market-houses';
import * as measured from './city/measured';
import * as abbey from './city/old-town/abbey';
import * as market from './city/old-town/market';
import * as oldtownDetails from './city/old-town/oldtown-details';
import * as shopFronts from './city/shop-fronts';
import * as multergasse from './city/old-town/multergasse';
import * as grabenhalle from './city/places/grabenhalle';
import * as blumenbergplatz from './city/places/blumenbergplatz';
import * as graben from './city/old-town/graben';
import * as doenerFront from './city/old-town/doener-front';
import * as posters from './city/posters';
import * as street from './city/street';
import * as merge from './core/merge';
import * as districts from './city/districts';
import * as districtBuild from './city/district-build';
import * as decks from './city/decks';
import * as water from './city/water';
import * as south from './city/places/south';
import * as muehlegg from './city/places/muehlegg';
import * as station from './city/places/station';
import * as stationParks from './city/places/station-parks';
import * as tibits from './city/places/tibits';
import * as kantonalbank from './city/places/kantonalbank';
import * as centre from './city/places/centre';
import * as neumarkt from './city/places/neumarkt';
import * as stadium from './city/places/stadium';
import * as places from './city/places/places';
import * as churches from './city/places/churches';
import * as lounge from './city/places/lounge';
import * as espenmoos from './city/places/espenmoos';
import * as university from './city/places/university';
import * as grass from './city/grass';
import * as people from './people/people';
import * as player from './people/player';
import * as pedestrians from './people/pedestrians';
import * as seated from './people/seated';
import * as characters from './people/characters';
import * as vehicles from './traffic/vehicles';
import * as traffic from './traffic/traffic';
import * as busRides from './traffic/bus-rides';
import * as reactions from './people/reactions';
import * as districtLife from './traffic/district-life';
import * as scooters from './traffic/scooters';
import * as funicular from './traffic/funicular';
import * as cyclists from './traffic/cyclists';
import * as railway from './traffic/railway';
import * as sound from './audio/sound';
import * as radio from './audio/radio';
import * as voices from './audio/voices';
import * as choice from './ui/choice';
import * as streetPeople from './people/street-people';
import * as stand from './people/mustard/stand';
import * as wurstTrudi from './people/mustard/wurst-trudi';
import * as mustard from './people/mustard/mustard';
import * as campusPeople from './people/campus-people';
import * as musicians from './people/musicians';
import * as pipoGreeting from './people/pipo-greeting';
import * as glace from './people/glace';
import * as doener from './people/doener';
import * as nature from './city/nature';
import * as camera from './ui/camera';
import * as travel from './ui/travel';
import * as loading from './ui/loading';
import * as hotspots from './ui/hotspots';
import * as citymap from './ui/citymap';
import * as guide from './ui/guide';
import * as search from './ui/search';
import * as info from './ui/info';
import * as settings from './ui/settings';
import * as touchMenu from './ui/touch-menu';
import * as placeInfo from './ui/place-info';
import * as start from './ui/start';
import * as input from './ui/input';
import * as quality from './core/quality/quality';
import * as loop from './core/loop';
import * as missions from './people/missions';
import * as calledPeople from './people/called-people';
import * as footballTraining from './people/football-training';
import * as eastPlaceTools from './city/old-town/east-place-tools';
import * as placeDistricts from './city/place-districts';
import * as placeTools from './city/place-tools';
import * as menuHost from './ui/menu-host';

// Later parts build on what the earlier ones have set up
const IN_ORDER = {
  assets,
  touch,
  levels,
  renderer,
  terrain,
  shapes,
  facades,
  trees,
  houses,
  housesEast,
  housesWest,
  marketHouses,
  measured,
  abbey,
  market,
  oldtownDetails,
  shopFronts,
  multergasse,
  grabenhalle,
  blumenbergplatz,
  graben,
  doenerFront,
  posters,
  street,
  merge,
  districts,
  districtBuild,
  decks,
  water,
  south,
  muehlegg,
  station,
  stationParks,
  tibits,
  kantonalbank,
  centre,
  neumarkt,
  stadium,
  places,
  churches,
  lounge,
  espenmoos,
  university,
  grass,
  people,
  player,
  pedestrians,
  seated,
  characters,
  vehicles,
  traffic,
  busRides,
  reactions,
  districtLife,
  scooters,
  cyclists,
  railway,
  sound,
  radio,
  voices,
  choice,
  streetPeople,
  stand,
  mustard,
  campusPeople,
  musicians,
  pipoGreeting,
  glace,
  doener,
  nature,
  camera,
  funicular,
  travel,
  loading,
  hotspots,
  citymap,
  guide,
  search,
  info,
  settings,
  touchMenu,
  placeInfo,
  start,
  input,
  quality,
  loop,
  missions,
  calledPeople,
  footballTraining,
};
const WITHOUT_SETUP = { wurstTrudi, eastPlaceTools, placeDistricts, placeTools, menuHost };

Object.assign(parts, { ...IN_ORDER, ...WITHOUT_SETUP } satisfies Parts);

export function setupAll(): void {
  for (const part of Object.values(IN_ORDER)) part.setup();
  loading.finishStart();
}
