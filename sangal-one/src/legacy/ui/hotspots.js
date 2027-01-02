// SANGAL ONE · Hotspots: Liste der bekannten Orte zum Hinspringen und als Startort
// Gruppe: [Name, Hinweis, Standort x z, Blickziel x z]

export const HOTSPOTS = {
  Altstadt: [
    ['Kathedrale', 'Stiftsbezirk, Unesco-Welterbe', 92, 98, 40, 128],
    ['Klosterplatz', 'Stiftsbezirk', 85, 88, 40, 120],
    ['Stiftsbibliothek', 'Barocksaal mit alten Büchern', -12, 206, -42, 193],
    ['Karlstor', 'Letztes Stadttor', 132, 98, 146, 104],
    ['St. Laurenzen', 'Reformierte Stadtkirche', -26, -10, 4, 16],
    ['Spisergasse', 'Häuser mit Erkern', 38, -40, 80, -26],
    ['Multergasse', 'Einkaufsgasse', -114, 22, -60, -20],
    ['Marktplatz', 'Markt, Rondelle, Vadian', -151, -153, -143, -157.5],
    ['Waaghaus und Bohl', 'Altes Handelshaus', -33, -214, 20, -212],
    ['St. Mangen', 'Kirche und Park', -95, -330, -64, -356],
    ['Oberer Graben', 'Seeger, südbar, News', -215, -150, -235, -110],
    ['Roter Platz', 'Stadtlounge Bleicheli', -300, 262, -301, 290],
    ['Broderbrunnen', 'Brunnen am Graben', -226, 80, -237, 64],
    ['Blumenbergplatz', 'Palace, Unterer Graben', -245, -203, -200, -222],
  ],
  'Aussicht und Grün': [
    ['Drei Weieren', 'Baden über der Stadt', 598, 406, 594, 466],
    ['Mühleggbahn', 'Standseilbahn nach St. Georgen', 38, 254, 48, 262],
    ['Stadtpark', 'Museen, Bäume, Volieren', 330, -300, 390, -370],
    ['St. Georgen', 'Dorfzentrum', 368, 908, 392, 904],
    ['Sitterviadukt', 'Höchste Bahnbrücke der Schweiz', -4010, 2570, -3928, 2652],
  ],
  Kultur: [
    ['Theater und Tonhalle', 'Museumstrasse', 190, -318, 217, -350],
    ['Kunstmuseum', 'Am Stadtpark', 330, -330, 346, -366],
    ['Kulturmuseum', 'Am Stadtpark', 440, -430, 468, -465],
    ['Textilmuseum', 'Stadt der Stickerei', -240, 150, -257, 124],
    ['Lokremise', 'Kunst, Theater, Kino', -800, 290, -822, 320],
    ['Grabenhalle', 'Konzerte seit 1984', -225, -285, -215, -314],
  ],
  Stadtleben: [
    ['Bahnhof', 'Bahnhofplatz', -488, 120, -562, 125],
    ['Universität', 'HSG auf dem Rosenberg', -163.4, -774.8, -168.5, -778.5],
    ['Olma', 'Messegelände', 480, -800, 440, -822],
    ['Stadion', 'FC St. Gallen, Winkeln', -5320, 1890, -5372, 1810],
    ['Espenmoos', 'Altes Stadion', 1500, -1475, 1455, -1500],
    ['Kantonsspital', 'Mit Landeplatz der Rega', 760, -560, 811, -605],
    ['Neumarkt', 'Einkaufszentrum', -474, 311, -454, 309.6],
    ['Coop City', 'Am Bohl', -7, -200, -5, -191],
  ],
};
export const hotspot = (name) =>
  Object.values(HOTSPOTS)
    .flat()
    .find((p) => p[0] == name);
export function setup() {}
