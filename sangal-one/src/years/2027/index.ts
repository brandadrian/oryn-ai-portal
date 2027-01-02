import multergasse from '../../content/2027/multergasse.json';
import mustard from '../../content/2027/mustard.json';
import neumarkt from '../../content/2027/neumarkt.json';
import phone from '../../content/2027/phone.json';
import roadTraffic from '../../content/2027/road-traffic.json';
import roadVehicles from '../../content/2027/road-vehicles.json';
import scooters from '../../content/2027/scooters.json';
import underpasses from '../../content/2027/underpasses.json';
import voices from '../../content/2027/voices.json';
import { setupAll } from '../../legacy/setup-all.js';
import type { CityYear, YearContent } from '../city-year';

export const year: CityYear = {
  dataFolder: 'data/2027/',
  // The build checks every file against its schema, which is stricter than the types of the JSON import
  content: {
    multergasse,
    mustard,
    neumarkt,
    phone,
    roadTraffic,
    roadVehicles,
    scooters,
    underpasses,
    voices,
  } as unknown as YearContent,
  setUp: setupAll,
};
