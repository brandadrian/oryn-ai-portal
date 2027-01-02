<<<<<<< HEAD
import { centre } from './centre';
import { football } from './football';
import { grabenhalle } from './grabenhalle';
import { radio } from './radio';
import { sounds } from './sounds';
=======
>>>>>>> origin/plan-005-code-structure
// Shape of the content files. The build checks every file against its schema, the types are derived from it
import { buses } from './buses';
import { controls } from './controls';
import { credits } from './credits';
import { football } from './football';
import { hotspots } from './hotspots';
import { menus } from './menus';
import { multergasse } from './multergasse';
import { mustard } from './mustard';
import { neumarkt } from './neumarkt';
import { oldTownShops } from './old-town-shops';
import { people } from './people';
import { phone } from './phone';
import { radio } from './radio';
import { rail } from './rail';
import { roadTraffic } from './road-traffic';
import { roadVehicles } from './road-vehicles';
import { scooters } from './scooters';
import { sounds } from './sounds';
import { start } from './start';
import { streetHouses } from './houses';
import { talk } from './talk';
import { underpasses } from './underpasses';
import { voices } from './voices';

export const schemas = {
<<<<<<< HEAD
  centre,
  football,
  grabenhalle,
=======
  'old-town-shops': oldTownShops,
  'road-traffic': roadTraffic,
  'road-vehicles': roadVehicles,
  buses,
  controls,
  credits,
  football,
  hotspots,
  menus,
>>>>>>> origin/plan-005-code-structure
  multergasse,
  mustard,
  neumarkt,
  people,
  phone,
  radio,
  rail,
  scooters,
  sounds,
  spisergasse: streetHouses,
  start,
  talk,
  underpasses,
  voices,
};
