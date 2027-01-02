// Shape of the content files. The build checks every file against its schema, the types are derived from it
import { multergasse } from './multergasse';
import { mustard } from './mustard';
import { neumarkt } from './neumarkt';
import { roadTraffic } from './road-traffic';
import { roadVehicles } from './road-vehicles';
import { scooters } from './scooters';
import { phone } from './phone';
import { underpasses } from './underpasses';
import { voices } from './voices';

export const schemas = {
  multergasse,
  mustard,
  neumarkt,
  phone,
  'road-traffic': roadTraffic,
  'road-vehicles': roadVehicles,
  scooters,
  underpasses,
  voices,
};
