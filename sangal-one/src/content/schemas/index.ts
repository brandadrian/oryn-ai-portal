import { football } from './football';
import { radio } from './radio';
import { sounds } from './sounds';
// Shape of the content files. The build checks every file against its schema, the types are derived from it
import { multergasse } from './multergasse';
import { mustard } from './mustard';
import { neumarkt } from './neumarkt';
import { oldTownShops } from './old-town-shops';
import { oldTownLandmarks } from './old-town-landmarks';
import { oldTownPaving } from './old-town-paving';
import { abbey } from './abbey';
import { graben } from './graben';
import { streetHouses } from './houses';
import { scooters } from './scooters';
import { phone } from './phone';
import { underpasses } from './underpasses';
import { voices } from './voices';

export const schemas = {
  football,
  multergasse,
  mustard,
  neumarkt,
  phone,
  radio,
  scooters,
  sounds,
  'old-town-shops': oldTownShops,
  'old-town-landmarks': oldTownLandmarks,
  'old-town-paving': oldTownPaving,
  abbey,
  graben,
  spisergasse: streetHouses,
  underpasses,
  voices,
};
