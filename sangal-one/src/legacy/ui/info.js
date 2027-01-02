// SANGAL ONE · Infobutton mit allen Tastenkürzeln, auf dem Handy mit den Knöpfen
import { game } from '../core/state.js';
import { archive } from './guide.js';
import { settings } from './settings.js';
import { starting } from './start.js';

export let info, infoTrigger;
export function showInfo() {
  if (info.open) {
    info.close();
    return;
  }
  if (archive.open || settings.open || starting) return;
  document.getElementById('big').hidden = true;
  game.keys = {};
  info.showModal();
}
export function setup() {
  info = document.createElement('dialog');
  infoTrigger = document.createElement('button');
  info.id = 'info';
  {
    let touch = document.documentElement.classList.contains('touch'),
      parts = touch
        ? [
            [
              'Zu Fuss',
              [
                ['Joystick', 'gehen'],
                ['Wischen', 'umschauen'],
                ['Hüpfen', 'hüpfen'],
                ['Sprint', 'ein- und ausschalten'],
                ['Einsteigen', 'erscheint neben einem Fahrzeug'],
                ['Boxen', 'nur mit Saba'],
                ['Prcc', 'Saba brummelt'],
              ],
            ],
            [
              'Im Fahrzeug',
              [
                ['Joystick', 'Gas, Rückwärts und Lenken'],
                ['Bremsen', 'bremsen'],
                ['Hupe', 'hupen'],
                ['Radio', 'Sender wechseln'],
                ['Aussteigen', 'aussteigen'],
              ],
            ],
            [
              'Im Bus',
              [
                ['Mitfahren', 'einsteigen, der Bus fährt seine Linie'],
                ['Ansicht', 'von aussen oder von vorne'],
                ['Aussteigen', 'der Bus hält an'],
                ['Selber fahren', 'ans Steuer'],
              ],
            ],
            [
              'Überall',
              [
                ['Kleine Karte', 'grosse Karte öffnen, Ort antippen und hinspringen'],
                ['Hotspots', 'bekannte Orte'],
                ['Ton', 'ein- und ausschalten'],
                ['Telefon', 'jemanden anrufen, Aufträge'],
                ['Zahnrad', 'Einstellungen, Startort und Figur'],
              ],
            ],
          ]
        : [
            [
              'Zu Fuss',
              [
                ['W A S D', 'gehen und drehen, auch Pfeiltasten'],
                ['Maus ziehen', 'umschauen'],
                ['Shift', 'sprinten'],
                ['Leertaste', 'hüpfen'],
                ['E', 'in ein Fahrzeug einsteigen'],
                ['B', 'boxen, nur mit Saba'],
                ['P', 'Saba brummelt «prcc», Ueli grüsst'],
              ],
            ],
            [
              'Im Fahrzeug',
              [
                ['W A S D', 'Gas, Rückwärts und Lenken'],
                ['Leertaste', 'bremsen'],
                ['H', 'hupen'],
                ['T', 'Radiosender wechseln'],
                ['E', 'aussteigen'],
              ],
            ],
            [
              'Im Bus',
              [
                ['E', 'mitfahren, der Bus fährt seine Linie'],
                ['F', 'daneben: selber fahren'],
                ['F', 'unterwegs: Ansicht von aussen oder vorne'],
                ['E', 'aussteigen, der Bus hält an'],
              ],
            ],
            [
              'Überall',
              [
                ['M', 'grosse Karte, Ort anklicken und hinspringen'],
                ['L', 'Hotspots'],
                ['1 – 9', 'Altstadttour'],
                ['N', 'Ton ein und aus'],
                ['C', 'Telefon: Pfeiltasten, Enter, Rücktaste'],
                ['O', 'Einstellungen'],
                ['R', 'Startort und Figur wählen'],
                ['I', 'diese Übersicht'],
              ],
            ],
          ];
    info.innerHTML =
      '<button id=closeInfo>Schliessen' +
      (touch ? '' : '　I') +
      '</button><h2>Steuerung</h2>' +
      '<div>' +
      parts
        .map(
          ([n, l]) =>
            '<article><h3>' +
            n +
            '</h3><dl>' +
            l.map(([k, t]) => '<dt>' + k + '</dt><dd>' + t + '</dd>').join('') +
            '</dl></article>',
        )
        .join('') +
      '</div><article id=credits><h3>Nachweise</h3><p>Strassen und Orte: © <a href="https://www.openstreetmap.org/copyright" target=_blank rel=noopener>OpenStreetMap-Mitwirkende</a>, ODbL. Gelände, Gebäudeformen und Baumstandorte: © swisstopo. Laternen und Brunnen: Stadt St.Gallen, CC BY. Standorte der Scooter: sharedmobility.ch, Bundesamt für Energie.</p><p>Oberflächen und Himmel: Poly Haven, CC0 (Leafy Grass, Patterned Cobblestone, Cobblestone Square, Roof Tiles 14, Kloofendal 48d Partly Cloudy PureSky).</p><p>Die Fassaden sind im Spiel gebaut und frei nach der Stadt gestaltet. Bäume, Marktware und Gesichter der Passanten sind KI-generierte Bilder. Musik und Geräusche entstehen im Spiel. Die Stimmen sind computererzeugt mit Piper und frei lizenzierten Sprachmodellen (Thorsten-Voice und Kerstin, CC0; LJ Speech, gemeinfrei).</p><p>Beat Breu, den man anrufen kann, ist eine freundliche Parodie auf den Radrennfahrer. Seine Sätze sind erfunden, seine Stimme ist nicht nachgeahmt.</p><p>Die Dame am Rednerpult der Universität ist eine freundliche Parodie auf Magdalena Martullo-Blocher; die Stimme ist computererzeugt und nicht ihre. Marc Zellweger und Tranquillo Barnetta beim Training im Espenmoos sind ebenfalls eine freundliche Parodie, mit erfundenen Sätzen und computererzeugten Stimmen. Alle anderen Figuren sind erfunden.</p></article>';
    infoTrigger.id = 'infoTrigger';
    infoTrigger.textContent = 'i';
    infoTrigger.title = 'Steuerung und Nachweise';
    infoTrigger.setAttribute('aria-label', 'Steuerung und Nachweise anzeigen');
    document.body.append(info, infoTrigger);
  }
  infoTrigger.onclick = () => {
    infoTrigger.blur();
    showInfo();
  };
  document.getElementById('closeInfo').onclick = () => info.close();
  info.onclick = (e) => {
    if (e.target === info) info.close();
  };
  info.onclose = () => (game.keys = {});
}
