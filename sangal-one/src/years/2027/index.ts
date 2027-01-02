import campusPeople from '../../content/2027/campus-people.json';
import controls from '../../content/2027/controls.json';
import credits from '../../content/2027/credits.json';
import districtStreets from '../../content/2027/district-streets.json';
import daylight from '../../content/2027/daylight.json';
import hotspots from '../../content/2027/hotspots.json';
import start from '../../content/2027/start.json';
import pipoGreeting from '../../content/2027/pipo-greeting.json';
import menus from '../../content/shared/menus.json';
import models from '../../content/2027/models.json';
import sounds from '../../content/2027/sounds.json';
import doener from '../../content/2027/doener.json';
import dreiweieren from '../../content/2027/dreiweieren.json';
import type { SignsContent } from '../../content/schemas/signs';
import signs from '../../content/2027/signs.json';
import south from '../../content/2027/south.json';
import stadium from '../../content/2027/stadium.json';
import stadiumStreets from '../../content/2027/stadium-streets.json';
import radio from '../../content/2027/radio.json';
import centre from '../../content/2027/centre.json';
import churches from '../../content/2027/churches.json';
import university from '../../content/2027/university.json';
import missions from '../../content/2027/missions.json';
import muehlegg from '../../content/2027/muehlegg.json';
import landmarks from '../../content/2027/landmarks.json';
import espenmoos from '../../content/2027/espenmoos.json';
import football from '../../content/2027/football.json';
import beerGardens from '../../content/2027/beer-gardens.json';
import facades from '../../content/2027/facades.json';
import grabenhalle from '../../content/2027/grabenhalle.json';
import loading from '../../content/2027/loading.json';
import lounge from '../../content/2027/lounge.json';
import bridges from '../../content/2027/bridges.json';
import type { BeerGardensContent } from '../../content/schemas/beer-gardens';
import type { StreetThingsContent } from '../../content/schemas/street-things';
import oldTownFurniture from '../../content/2027/old-town-furniture.json';
import streetThings from '../../content/2027/street-things.json';
import multergasse from '../../content/2027/multergasse.json';
import mustard from '../../content/2027/mustard.json';
import neumarkt from '../../content/2027/neumarkt.json';
import blumenbergplatz from '../../content/2027/blumenbergplatz.json';
import stationParks from '../../content/2027/station-parks.json';
import station from '../../content/2027/station.json';
import oldTownShops from '../../content/2027/old-town-shops.json';
import oldTownLandmarks from '../../content/2027/old-town-landmarks.json';
import oldTownPaving from '../../content/2027/old-town-paving.json';
import abbey from '../../content/2027/abbey.json';
import grass from '../../content/2027/grass.json';
import graben from '../../content/2027/graben.json';
import people from '../../content/2027/people.json';
import phone from '../../content/2027/phone.json';
import posters from '../../content/2027/posters.json';
import buses from '../../content/2027/buses.json';
import rail from '../../content/2027/rail.json';
import roadTraffic from '../../content/2027/road-traffic.json';
import roadVehicles from '../../content/2027/road-vehicles.json';
import scooters from '../../content/2027/scooters.json';
import spisergasse from '../../content/2027/spisergasse.json';
import streetMusicians from '../../content/2027/street-musicians.json';
import streetPeople from '../../content/2027/street-people.json';
import talk from '../../content/2027/talk.json';
import westLanes from '../../content/2027/west-lanes.json';
import eastLanes from '../../content/2027/east-lanes.json';
import marketSquare from '../../content/2027/market-square.json';
import tibits from '../../content/2027/tibits.json';
import kantonalbank from '../../content/2027/kantonalbank.json';
import underpasses from '../../content/2027/underpasses.json';
import voices from '../../content/2027/voices.json';
import waters from '../../content/2027/waters.json';
import { setupAll } from '../../app/parts/setup-all';
import type { CityYear, YearContent } from '../city-year';

export const year: CityYear = {
  dataFolder: 'data/2027/',
  // The build checks every file against its schema, which is stricter than the types of the JSON import
  content: {
    beerGardens: beerGardens as BeerGardensContent,
    campusPeople,
    controls,
    credits,
    daylight,
    districtStreets,
    loading,
    hotspots,
    menus,
    models,
    start,
    centre,
    churches,
    university,
    missions,
    muehlegg,
    landmarks,
    espenmoos,
    football,
    grabenhalle,
    lounge,
    buses,
    multergasse,
    mustard,
    pipoGreeting,
    neumarkt,
    blumenbergplatz,
    station,
    stationParks,
    tibits,
    kantonalbank,
    bridges,
    oldTownFurniture,
    // The JSON import widens the words of `kind` and `material`, the content check has checked them
    streetThings: streetThings as StreetThingsContent,
    phone,
    posters,
    radio,
    scooters,
    sounds,
    // The JSON import widens pairs and words, the content check has checked them
    signs: signs as unknown as SignsContent,
    south,
    doener,
    dreiweieren,
    stadium,
    stadiumStreets,
    oldTownShops,
    oldTownLandmarks,
    oldTownPaving,
    abbey,
    graben,
    grass,
    spisergasse,
    streetPeople,
    streetMusicians,
    people,
    rail,
    roadTraffic,
    roadVehicles,
    talk,
    westLanes,
    eastLanes,
    marketSquare,
    facades,
    underpasses,
    voices,
    waters,
  } as unknown as YearContent,
  setUp: setupAll,
};
