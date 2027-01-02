import * as m0 from './core/assets.js';
import * as m1 from './ui/touch.js';
import * as m2 from './core/quality/levels.js';
import * as m3 from './core/renderer.js';
import * as m4 from './city/terrain.js';
import * as m5 from './core/parts.js';
import * as m6 from './city/facades.js';
import * as m7 from './city/trees.js';
import * as m8 from './city/old-town/houses.js';
import * as m9 from './city/old-town/houses-east.js';
import * as m10 from './city/old-town/houses-west.js';
import * as m11 from './city/old-town/market-houses.js';
import * as m12 from './city/measured.js';
import * as m13 from './city/old-town/abbey.js';
import * as m14 from './city/old-town/market.js';
import * as m15 from './city/old-town/oldtown-details.js';
import * as m16 from './city/shop-fronts.js';
import * as m17 from './city/old-town/multergasse.js';
import * as m18 from './city/places/grabenhalle.js';
import * as m19 from './city/places/blumenbergplatz.js';
import * as m20 from './city/old-town/graben.js';
import * as m21 from './city/street.js';
import * as m22 from './core/merge.js';
import * as m23 from './city/districts.js';
import * as m24 from './city/district-build.js';
import * as m25 from './city/deck-data.js';
import * as m26 from './city/decks.js';
import * as m27 from './city/water.js';
import * as m28 from './city/places/south.js';
import * as m29 from './city/places/muehlegg.js';
import * as m30 from './city/places/station.js';
import * as m31 from './city/places/centre.js';
import * as m32 from './city/places/neumarkt.js';
import * as m33 from './city/places/stadium.js';
import * as m34 from './city/places/places.js';
import * as m35 from './city/places/churches.js';
import * as m36 from './city/places/lounge.js';
import * as m37 from './city/places/espenmoos.js';
import * as m38 from './city/places/hospital.js';
import * as m39 from './city/places/university.js';
import * as m40 from './city/places/city-park.js';
import * as m41 from './city/places/olma.js';
import * as m42 from './people/people.js';
import * as m43 from './people/player.js';
import * as m44 from './people/pedestrians.js';
import * as m45 from './people/characters.js';
import * as m46 from './traffic/vehicles.js';
import * as m47 from './traffic/traffic.js';
import * as m48 from './traffic/bus-data.js';
import * as m49 from './traffic/bus-rides.js';
import * as m50 from './people/reactions.js';
import * as m51 from './traffic/district-life.js';
import * as m52 from './traffic/scooters.js';
import * as m53 from './traffic/railway-data.js';
import * as m54 from './traffic/railway.js';
import * as m55 from './audio/sound.js';
import * as m56 from './audio/radio.js';
import * as m57 from './audio/voices.js';
import * as m58 from './ui/choice.js';
import * as m59 from './people/street-people.js';
import * as m60 from './people/mustard/stand.js';
import * as m61 from './people/mustard/chase.js';
import * as m62 from './people/mustard/wurst-trudi.js';
import * as m63 from './people/mustard/mustard.js';
import * as m64 from './people/campus-people.js';
import * as m65 from './traffic/helicopter.js';
import * as m66 from './ui/camera.js';
import * as m67 from './ui/travel.js';
import * as m68 from './ui/citymap.js';
import * as m69 from './ui/hotspots.js';
import * as m70 from './ui/guide.js';
import * as m71 from './ui/search.js';
import * as m72 from './ui/info.js';
import * as m73 from './ui/settings.js';
import * as m74 from './ui/place-info.js';
import * as m75 from './ui/start.js';
import * as m76 from './ui/input.js';
import * as m77 from './core/quality/quality.js';
import * as m78 from './core/loop.js';
import * as m79 from './people/called-people.js';
import * as m80 from './people/football-training.js';

// The former order of the scripts
const MODULES = [
  m0,
  m1,
  m2,
  m3,
  m4,
  m5,
  m6,
  m7,
  m8,
  m9,
  m10,
  m11,
  m12,
  m13,
  m14,
  m15,
  m16,
  m17,
  m18,
  m19,
  m20,
  m21,
  m22,
  m23,
  m24,
  m25,
  m26,
  m27,
  m28,
  m29,
  m30,
  m31,
  m32,
  m33,
  m34,
  m35,
  m36,
  m37,
  m38,
  m39,
  m40,
  m41,
  m42,
  m43,
  m44,
  m45,
  m46,
  m47,
  m48,
  m49,
  m50,
  m51,
  m52,
  m53,
  m54,
  m55,
  m56,
  m57,
  m58,
  m59,
  m60,
  m61,
  m62,
  m63,
  m64,
  m65,
  m66,
  m67,
  m68,
  m69,
  m70,
  m71,
  m72,
  m73,
  m74,
  m75,
  m76,
  m77,
  m78,
  m79,
  m80,
];

export function setupAll() {
  for (const module of MODULES) module.setup();
}

export const allModules = MODULES;
