import sounds from '../../content/2027/sounds.json';
import radio from '../../content/2027/radio.json';
import churches from '../../content/2027/churches.json';
import university from '../../content/2027/university.json';
import muehlegg from '../../content/2027/muehlegg.json';
import landmarks from '../../content/2027/landmarks.json';
import espenmoos from '../../content/2027/espenmoos.json';
import football from '../../content/2027/football.json';
import multergasse from '../../content/2027/multergasse.json';
import mustard from '../../content/2027/mustard.json';
import neumarkt from '../../content/2027/neumarkt.json';
import oldTownShops from '../../content/2027/old-town-shops.json';
import phone from '../../content/2027/phone.json';
import scooters from '../../content/2027/scooters.json';
import spisergasse from '../../content/2027/spisergasse.json';
import underpasses from '../../content/2027/underpasses.json';
import voices from '../../content/2027/voices.json';
import { setupAll } from '../../legacy/setup-all.js';
import type { CityYear, YearContent } from '../city-year';

export const year: CityYear = {
  dataFolder: 'data/2027/',
  // The build checks every file against its schema, which is stricter than the types of the JSON import
  content: {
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
    oldTownShops,
    spisergasse,
    underpasses,
    voices,
  } as unknown as YearContent,
  setUp: setupAll,
};
