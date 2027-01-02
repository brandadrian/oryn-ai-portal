import { churches } from './churches';
import { university } from './university';
import { muehlegg } from './muehlegg';
import { espenmoos } from './espenmoos';
import { landmarks } from './landmarks';
import { football } from './football';
import { radio } from './radio';
import { sounds } from './sounds';
// Shape of the content files. The build checks every file against its schema, the types are derived from it
import { multergasse } from './multergasse';
import { mustard } from './mustard';
import { neumarkt } from './neumarkt';
import { oldTownShops } from './old-town-shops';
import { streetHouses } from './houses';
import { scooters } from './scooters';
import { phone } from './phone';
import { underpasses } from './underpasses';
import { voices } from './voices';

export const schemas = {
  churches,
  university,
  muehlegg,
  landmarks,
  espenmoos,
  football,
  multergasse,
  mustard,
  neumarkt,
  phone,
  radio,
  scooters,
  sounds,
  'old-town-shops': oldTownShops,
  spisergasse: streetHouses,
  underpasses,
  voices,
};
