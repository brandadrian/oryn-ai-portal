// SANGAL ONE · Brings the parts together and sets them up in a fixed order
import { parts } from './parts.js';
import * as assets from './core/assets.js';
import * as touch from './ui/touch.js';
import * as levels from './core/quality/levels.js';
import * as renderer from './core/renderer.js';
import * as terrain from './city/terrain.js';
import * as shapes from './core/shapes.js';
import * as facades from './city/facades.js';
import * as trees from './city/trees.js';
import * as houses from './city/old-town/houses.js';
import * as housesEast from './city/old-town/houses-east.js';
import * as housesWest from './city/old-town/houses-west.js';
import * as marketHouses from './city/old-town/market-houses.js';
import * as measured from './city/measured.js';
import * as abbey from './city/old-town/abbey.js';
import * as market from './city/old-town/market.js';
import * as oldtownDetails from './city/old-town/oldtown-details.js';
import * as shopFronts from './city/shop-fronts.js';
import * as multergasse from './city/old-town/multergasse.js';
import * as grabenhalle from './city/places/grabenhalle.js';
import * as blumenbergplatz from './city/places/blumenbergplatz.js';
import * as graben from './city/old-town/graben.js';
import * as street from './city/street.js';
import * as merge from './core/merge.js';
import * as districts from './city/districts.js';
import * as districtBuild from './city/district-build.js';
import * as deckData from './city/deck-data.js';
import * as decks from './city/decks.js';
import * as water from './city/water.js';
import * as south from './city/places/south.js';
import * as muehlegg from './city/places/muehlegg.js';
import * as station from './city/places/station.js';
import * as centre from './city/places/centre.js';
import * as neumarkt from './city/places/neumarkt.js';
import * as stadium from './city/places/stadium.js';
import * as places from './city/places/places.js';
import * as churches from './city/places/churches.js';
import * as lounge from './city/places/lounge.js';
import * as espenmoos from './city/places/espenmoos.js';
import * as hospital from './city/places/hospital.js';
import * as university from './city/places/university.js';
import * as cityPark from './city/places/city-park.js';
import * as olma from './city/places/olma.js';
import * as people from './people/people.js';
import * as player from './people/player.js';
import * as pedestrians from './people/pedestrians.js';
import * as characters from './people/characters.js';
import * as vehicles from './traffic/vehicles.js';
import * as traffic from './traffic/traffic.js';
import * as busData from './traffic/bus-data.js';
import * as busRides from './traffic/bus-rides.js';
import * as reactions from './people/reactions.js';
import * as districtLife from './traffic/district-life.js';
import * as scooters from './traffic/scooters.js';
import * as railwayData from './traffic/railway-data.js';
import * as railway from './traffic/railway.js';
import * as sound from './audio/sound.js';
import * as radio from './audio/radio.js';
import * as voices from './audio/voices.js';
import * as choice from './ui/choice.js';
import * as streetPeople from './people/street-people.js';
import * as stand from './people/mustard/stand.js';
import * as chase from './people/mustard/chase.js';
import * as wurstTrudi from './people/mustard/wurst-trudi.js';
import * as mustard from './people/mustard/mustard.js';
import * as campusPeople from './people/campus-people.js';
import * as helicopter from './traffic/helicopter.js';
import * as camera from './ui/camera.js';
import * as travel from './ui/travel.js';
import * as hotspots from './ui/hotspots.js';
import * as citymap from './ui/citymap.js';
import * as guide from './ui/guide.js';
import * as search from './ui/search.js';
import * as info from './ui/info.js';
import * as settings from './ui/settings.js';
import * as placeInfo from './ui/place-info.js';
import * as start from './ui/start.js';
import * as input from './ui/input.js';
import * as quality from './core/quality/quality.js';
import * as loop from './core/loop.js';
import * as calledPeople from './people/called-people.js';
import * as footballTraining from './people/football-training.js';
import * as eastPlaceTools from './city/old-town/east-place-tools.js';
import * as werk from './city/old-town/werk.js';
import * as placeDistricts from './city/place-districts.js';
import * as placeTools from './city/place-tools.js';
import * as districtHouses from './city/places/district-houses.js';
import * as menuHost from './ui/menu-host.js';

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
  street,
  merge,
  districts,
  districtBuild,
  deckData,
  decks,
  water,
  south,
  muehlegg,
  station,
  centre,
  neumarkt,
  stadium,
  places,
  churches,
  lounge,
  espenmoos,
  hospital,
  university,
  cityPark,
  olma,
  people,
  player,
  pedestrians,
  characters,
  vehicles,
  traffic,
  busData,
  busRides,
  reactions,
  districtLife,
  scooters,
  railwayData,
  railway,
  sound,
  radio,
  voices,
  choice,
  streetPeople,
  stand,
  chase,
  wurstTrudi,
  mustard,
  campusPeople,
  helicopter,
  camera,
  travel,
  hotspots,
  citymap,
  guide,
  search,
  info,
  settings,
  placeInfo,
  start,
  input,
  quality,
  loop,
  calledPeople,
  footballTraining,
};
const WITHOUT_SETUP = { eastPlaceTools, werk, placeDistricts, placeTools, districtHouses, menuHost };

Object.assign(parts, IN_ORDER, WITHOUT_SETUP);

export function setupAll() {
  for (const part of Object.values(IN_ORDER)) part.setup();
}

export const allModules = Object.values(parts);
