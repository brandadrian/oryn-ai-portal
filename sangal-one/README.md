# SANGAL ONE

3D-Spiel in der Altstadt von St. Gallen (Sommer): frei herumlaufen, Auto fahren, Läden besuchen, Geschäfte-Guide.
Live unter **https://sangalone.oryn.brandadrian.com**, statisch ausgeliefert von nginx (`docker-compose.yml`), Traefik im oryn-gateway liest die Labels.

## Struktur

```
sangal-one/
├── docker-compose.yml     nginx + Traefik-Labels
├── QUELLEN.md             Quelle und Lizenz jedes Bildes
├── screenshots/           Vorschaubilder (werden nicht ausgeliefert)
└── html/                  wird ausgeliefert
    ├── index.html         nur Markup, lädt CSS und Skripte
    ├── css/               game.css, shop.css, guide.css, touch.css
    ├── data/city.json     OSM-Stadtdaten (Gebäude/Strassen, Bäume)
    ├── assets/img/
    │   ├── photos/        Fotos von Wikimedia Commons
    │   ├── textures/      Poly Haven (CC0)
    │   └── generated/     KI-generierte Fassaden, Stände, Gesichter
    ├── js/
    │   ├── vendor/three.min.js   three.js r160
    │   ├── assets.js      Bildpfade und Bildnachweise
    │   ├── touch.js       Touch-Steuerung (nur auf Touch-Geräten aktiv)
    │   ├── boot.js        lädt data/city.json, dann die Spielskripte der Reihe nach
    │   ├── world/         renderer, city, landmarks, people: baut die Szene
    │   └── game/          fight, player, shops, guide, input, loop: Spiellogik
    └── versionen/         ältere Fassungen als Einzeldatei (altstadt, blaue-stunde)
```

Die Spielskripte sind klassische Skripte und teilen sich den globalen Bereich. Die Reihenfolge in `js/boot.js` ist wichtig:
`world/landmarks.js` fasst am Ende alle Boxen und Flächen zu Instanzen zusammen, spätere Dateien fügen keine mehr hinzu.

## Lokal starten

Texturen und Stadtdaten werden nachgeladen, deshalb über einen Webserver öffnen (nicht als Datei):

```
cd html && python3 -m http.server 8000   # http://localhost:8000
```

Live: `docker compose up -d` in diesem Ordner. Da `html/` eingebunden ist, gelten Änderungen sofort.

## Steuerung

PC: WASD gehen/fahren, Maus ziehen umschauen, Shift sprinten, F schlagen, Leertaste ausweichen/bremsen, E ein-/aussteigen und Läden,
M Karte, L Guide, B/K McDonald’s/Kebap, 1–0 Orte, R Neustart. Handy: Joystick links, Knöpfe rechts, Wischen zum Umschauen.
