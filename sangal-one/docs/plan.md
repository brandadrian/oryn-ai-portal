# SANGAL ONE Plan

Status: **Draft**, wartet auf Freigabe durch Adrian. Vorher wird nichts umgesetzt.

## Ziel

Eine Stadt, zwei Zeiten: St. Gallen 2026 und um 1908. Man bewegt sich frei, wechselt am gleichen Ort die Epoche und sieht, was sich verändert hat.

## Idee für die zwei Epochen

| | 2026 | um 1908 |
|---|---|---|
| Grundriss | OpenStreetMap und swissBUILDINGS3D | Übersichtsplan 1899, ergänzt mit Fotos |
| Gebäudehöhen und Dächer | swissBUILDINGS3D | Für erhaltene Häuser aus 2026 übernommen, sonst nach Fotos geschätzt |
| Gelände | swissALTI3D | swissALTI3D, grössere Änderungen von Hand |
| Verkehr | Autos, Busse | Fuhrwerke, Tram, wenige Automobile |
| Typische Orte | Marktplatz, Bohl, Klosterviertel, Bahnhof | Stickereibörse, Geschäftshäuser, Hotel Hecht, offene Marktstände |
| Stimmung | Sommertag, klare Farben | Gaslicht, Kohlerauch, gedämpfte Farben |

Ein Haus von 2026 wird für 1908 übernommen, wenn sein Grundriss gut zum Plan von 1899 passt. Die übrigen Häuser von 1908 entstehen aus dem alten Plan.
Was zwischen 1899 und 1908 gebaut wurde, fehlt im Plan und wird anhand der Fotos ergänzt. Rekonstruktionen sind Annäherungen und werden im Spiel so bezeichnet.

## Quellen

Geprüft am 1.1.2027. Heruntergeladen wird erst nach der Freigabe.

### Pläne und Geodaten

| Quelle | Wofür | Lizenz | Urteil |
|---|---|---|---|
| [Übersichtsplan der Stadt St. Gallen 1899](https://commons.wikimedia.org/wiki/File:Stadtplan_StGallen1899.jpg), 1:4000, 9999 x 7977 Pixel ([e-rara](https://doi.org/10.3931/e-rara-34934)) | Grundriss 1908. Private Gebäude sind rot und öffentliche braun gedruckt, dazu Strassennamen und Höhenkurven | CC0 | **Hauptquelle 1908** |
| [Übersichtsplan um 1860](https://commons.wikimedia.org/wiki/File:UebersichtsplanStGallen.jpg) | Älterer Zustand zum Vergleich | CC0 | Ergänzung |
| Siegfriedkarte Blatt 79 St. Gallen, Ausgaben 1901 und 1917 ([swisstopo](https://map.geo.admin.ch/?layers=ch.swisstopo.hiks-siegfried)) | Umgebung und Bahnlinien | swisstopo, frei mit Quellenangabe | Ergänzung |
| Übersichtsplan 1911, Zollikofer (ETH, e-rara) | Zeitlich näher an 1908 | noch offen | Prüfen, wäre die beste Ergänzung |
| [swissBUILDINGS3D 3.0](https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissbuildings3d_3_0), Kachel 1075-33, Stand 2022, CityGML 62 MB | Häuser mit Dachformen 2026 | swisstopo, frei mit Quellenangabe | **Hauptquelle 2026** |
| [swissALTI3D](https://www.swisstopo.admin.ch/de/hoehenmodell-swissalti3d), Raster 0,5 m | Gelände | swisstopo, frei mit Quellenangabe | Hauptquelle |
| [SWISSIMAGE](https://www.swisstopo.admin.ch/de/orthobilder-swissimage-10-cm), 10 cm, 2025 | Böden, Dachfarben, Bäume | swisstopo, frei mit Quellenangabe | Hauptquelle |
| OpenStreetMap | Strassen, Namen, Läden, bestehende Spieldaten | ODbL | Hauptquelle |
| [Stadtplan der Stadt St. Gallen](https://map.stadt.sg.ch/stadtplan/ext/?lang=de) mit 3D-Ansicht | Anschauung und Kontrolle | keine offene Lizenz gefunden | Nur ansehen, nichts kopieren. Bei Bedarf die Stadt anfragen |

swisstopo erlaubt Bearbeitung und auch kommerzielle Nutzung, die Quellenangabe ist Pflicht ([Nutzungsbedingungen](https://www.swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste)).

### Fotos um 1908

Auf Wikimedia Commons habe ich 367 Dateien zu St. Gallen mit ihren Lizenzangaben erfasst. 93 davon sind auf 1895 bis 1915 datiert, alle gemeinfrei, CC0 oder CC BY-SA.
Viele zeigen Aussenquartiere und Brückenbau. Für die Innenstadt sind diese besonders brauchbar:

| Bild | Zeigt | Lizenz |
|---|---|---|
| [Wehrli 12831](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12831-B.tif), um 1910 | Marktplatz | gemeinfrei |
| [Wehrli 12833](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12833-B.tif), 1910 | Marktplatz und Hotel Hecht | gemeinfrei |
| [Wehrli 12832](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12832-B.tif), 1910 | Hechtplatz und Magnuskirche | gemeinfrei |
| [Wehrli 12592](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12592-B.tif), 1906 | Spisergasse | gemeinfrei |
| [Ballonaufnahme von Eduard Spelterini](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-32028-A.tiff), undatiert | Altstadt von oben, wichtig für Dächer und Höfe | gemeinfrei |
| [Bankverein](https://commons.wikimedia.org/wiki/File:Schweizerischer_Bankverein_Sankt_Gallen.jpg), 1910er-Jahre | Unionbank mit Stickereibörse | gemeinfrei |
| [StadtASG B 2278](https://commons.wikimedia.org/wiki/File:StadtASG_B_2278.tif), 1895 bis 1904 | Marktgasse vom Turm der Laurenzenkirche | CC BY-SA 4.0 |

Lücken: Innenräume der Stickereien, Kleidung und Tram. Dafür kommen das Staatsarchiv, das Textilmuseum und das ETH-Bildarchiv infrage, Rechte je Bild.

### Fotos 2026

Die Auswahl steht noch aus. Erste Wahl sind eigene Fotos der wichtigsten Fassaden, danach Commons-Bilder mit freier Lizenz.
Google Street View und ähnliche Dienste werden nicht kopiert.

## Stil

Das Bildschirmfoto von Adrian und GTA geben die Richtung vor: realistische Proportionen, belebte Strassen, freie Bewegung, ruhige dunkle Bedienelemente.
Figuren, Symbole, Karte, Texte, Musik und Anordnung der Anzeigen werden eigenständig gestaltet und nicht aus einem bestehenden Spiel übernommen.
Eigenes Merkmal ist die Stickerei: Karte und Menüs nutzen feine Spitzenmuster, und der Epochenwechsel wird wie ein Faden durch das Bild gezogen.

## Etappen

| # | Etappe | Fertig, wenn |
|---:|---|---|
| 1 | **Spiel aufräumen:** Ordner `html` heisst `src`, Schlagen und Ausweichen sind entfernt, Leertaste hüpft, Klick auf die Karte springt an den Ort | Die heutige Stadt läuft live mit der neuen Steuerung, am PC und am Handy |
| 2 | **Material sammeln:** Pläne, Geodaten und Fotos laden, je Bild Quelle und Lizenz notieren | Alles Nötige liegt geordnet im Projekt, Lücken sind benannt |
| 3 | **Testgebiet:** Marktplatz und Bohl in beiden Epochen, mit Epochenwechsel | Adrian beurteilt Aussehen und Spielgefühl, bevor die ganze Fläche entsteht |
| 4 | **2026 ausbauen:** Gelände, Gebäude, Strassen und Bäume im ganzen Gebiet | Das ganze Gebiet ist begehbar und befahrbar |
| 5 | **1908 ausbauen:** Gebäude aus dem Plan von 1899, wichtige Häuser nach Fotos | Das ganze Gebiet ist in beiden Epochen spielbar |
| 6 | **Leben und Feinschliff:** Passanten, Verkehr, Geräusche, Tempo auf dem Handy | Die Anforderungen mit „Shall“ sind erfüllt |

Etappe 3 ist der wichtigste Prüfpunkt. Dort zeigt sich, ob der alte Plan und die Fotos für ein glaubwürdiges 1908 reichen.

## Risiken

| Risiko | Umgang |
|---|---|
| Zu wenige Fotos der Innenstadt um 1908 | Wenige wichtige Häuser genau bauen, den Rest aus passenden Fassadentypen der Zeit |
| Der Plan von 1899 passt nicht genau auf heutige Koordinaten | Mit erhaltenen Gebäuden wie Kathedrale und St. Laurenzen ausrichten und die Abweichung messen |
| Die ganze Stadt ist zu schwer für Handys | In Kacheln laden, ferne Häuser vereinfachen |
| Markenlogos im heutigen Spiel | Vor dem Ausbau klären, siehe O-03 in den Anforderungen |
