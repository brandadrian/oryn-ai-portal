# SANGAL ONE Software Requirements Specification

Status: **Draft**

## Introduction

This document specifies what the system must do. How it is built is described in the [Software Architecture Specification](software-architecture-specification.md).

Weights used to categorize the requirements:

- **Shall:** Indicates a mandatory requirement that must be implemented to meet the system's objectives.
- **Should:** Represents a highly desirable requirement that is not mandatory but would significantly enhance the system if included.
- **May:** Denotes an optional requirement that could be implemented if resources and time allow, but is not critical to the system's success.

## Customer Problems or Needs

- Adrian möchte St. Gallen in einem Spiel frei erkunden, heute und um 1908.
- Das heutige Spiel zeigt nur die Altstadt im Sommer und enthält Schlagen, das nicht mehr gewünscht ist.
- Auf der Karte kann man heute keinen Ort anklicken, und die Leertaste lässt die Figur nicht hüpfen.

## Stakeholders

| Id | Stakeholder | Role |
|---|---|---|
| S-01 | Adrian | Auftraggeber, gibt Plan und Etappen frei. |
| S-02 | Spieler | Spielen im Browser am PC oder Handy. |
| S-03 | Entwicklung | Setzt das Spiel um und betreibt es. |
| S-04 | Rechteinhaber | Stellen Pläne, Fotos und Geodaten unter ihren Bedingungen bereit. |

## Overall description

Der Spieler wählt eine Epoche und steht in St. Gallen. Er geht, rennt, hüpft oder fährt durch die Stadt, öffnet die Karte, springt per Klick an einen Ort und wechselt dort die Epoche.

## Scope

**In scope**
- Altstadt, Klosterviertel, Marktplatz, Bohl und Bahnhof in den Epochen 2026 und um 1908.
- Freies Erkunden zu Fuss und mit Fahrzeug, am PC und am Handy.

**Out of scope**
- Schlagen, Waffen und andere Gewalt.
- Mehrspielermodus und Benutzerkonten.
- Eine wissenschaftlich exakte Rekonstruktion von 1908.

## Use case specification

- UC-01 Stadt zu Fuss erkunden
- UC-02 Mit dem Fahrzeug fahren
- UC-03 Über die Karte an einen Ort springen
- UC-04 Epoche wechseln
- UC-05 Ort oder Laden besuchen
- UC-06 Quellen ansehen

## Functional Requirements

| ID | Name | Description | Weight | Stakeholder | Use case |
|---|---|---|---|---|---|
| FR-001 | Gehen und rennen | Der Spieler kann in alle Richtungen gehen und rennen. | Shall | S-01 | UC-01 |
| FR-002 | Hüpfen | Zu Fuss hüpft die Figur mit der Leertaste und landet wieder auf dem Boden. | Shall | S-01 | UC-01 |
| FR-003 | Umschauen | Der Spieler kann die Blickrichtung mit Maus oder Finger ändern. | Shall | S-02 | UC-01 |
| FR-004 | Hindernisse | Figur und Fahrzeug können nicht durch Gebäude gehen oder fahren. | Shall | S-02 | UC-01, UC-02 |
| FR-005 | Fahren | Der Spieler kann in ein Fahrzeug ein- und aussteigen und damit fahren. Im Fahrzeug bremst die Leertaste. | Shall | S-01 | UC-02 |
| FR-006 | Minikarte | Eine kleine Karte zeigt Position und Blickrichtung. | Shall | S-02 | UC-01, UC-02 |
| FR-007 | Grosse Karte | Der Spieler kann die grosse Karte öffnen und schliessen. | Shall | S-01 | UC-03 |
| FR-008 | Sprung per Klick | Ein Klick oder Tippen auf die grosse Karte versetzt die Figur an diesen Ort und schliesst die Karte. | Shall | S-01 | UC-03 |
| FR-009 | Sicherer Zielort | Liegt das Ziel in einem Gebäude oder ist es nicht begehbar, landet die Figur an der nächsten begehbaren Stelle. | Shall | S-02 | UC-03 |
| FR-010 | Zwei Epochen | Die Stadt ist in den Epochen 2026 und um 1908 spielbar. | Shall | S-01 | UC-04 |
| FR-011 | Epoche wechseln | Der Spieler kann die Epoche wechseln und bleibt dabei am gleichen Ort. FR-009 gilt auch hier. | Shall | S-01 | UC-04 |
| FR-012 | Wichtige Orte 1908 | Stickereibörse, Marktplatz, Hotel Hecht und Klosterviertel sind um 1908 erkennbar dargestellt. | Shall | S-01 | UC-05 |
| FR-013 | Kein Schlagen | Das Spiel enthält kein Schlagen und kein Ausweichen. Passanten greifen nicht an. | Shall | S-01 | UC-01 |
| FR-014 | Touch-Steuerung | Alle Funktionen mit dem Gewicht „Shall“ sind auch ohne Tastatur bedienbar. | Shall | S-01 | UC-01 bis UC-06 |
| FR-015 | Quellen zeigen | Das Spiel zeigt die Quellen und Lizenzen der verwendeten Bilder und Daten. | Shall | S-04 | UC-06 |
| FR-016 | Läden besuchen | Der Spieler kann ausgewählte Läden betreten. | Should | S-01 | UC-05 |
| FR-017 | Belebte Strassen | Passanten und Verkehr passen zur gewählten Epoche. | Should | S-01 | UC-01 |
| FR-018 | Ortsinformation | An wichtigen Orten erfährt der Spieler kurz, was er sieht und was belegt oder angenähert ist. | Should | S-02 | UC-05 |
| FR-019 | Stickerei erleben | Um 1908 kann der Spieler einen Stickereibetrieb von innen sehen. | Should | S-01 | UC-05 |
| FR-020 | Aufträge | Der Spieler kann kleine Aufträge erfüllen, zum Beispiel ein Muster zur Stickereibörse bringen. | May | S-01 | UC-05 |

## Non Functional Requirements

| ID | Name | Description | Weight | Stakeholder |
|---|---|---|---|---|
| NFR-001 | Flüssig am PC | Auf einem PC mit eigener Grafikkarte läuft das Spiel in Full HD mit mindestens 60 Bildern pro Sekunde. | Should | S-02 |
| NFR-002 | Flüssig am Handy | Auf einem aktuellen Mittelklasse-Handy läuft das Spiel mit mindestens 30 Bildern pro Sekunde. | Should | S-02 |
| NFR-003 | Schneller Start | Bei 50 Mbit/s kann der Spieler nach höchstens 10 Sekunden loslaufen. | Should | S-02 |
| NFR-004 | Ohne Installation | Das Spiel läuft in aktuellen Versionen von Chrome, Firefox, Safari und Edge. | Shall | S-02 |
| NFR-005 | Geklärte Rechte | Für jedes verwendete Bild und jeden Datensatz sind Quelle und Lizenz dokumentiert. | Shall | S-04 |
| NFR-006 | Eigenständigkeit | Figuren, Symbole, Bedienelemente und Musik stammen nicht aus einem bestehenden Spiel. | Shall | S-01 |
| NFR-007 | Wartbarkeit | Programm, Daten, Bilder und Dokumentation sind getrennt abgelegt. | Shall | S-01 |
| NFR-008 | Datenschutz | Das Spiel sammelt keine Personendaten und lädt während des Spiels nichts von fremden Servern. | Shall | S-02 |

## Assumptions and open issues

| # | Topic | Affects | Owner | Status |
|---:|---|---|---|---|
| A-01 | „206“ in Adrians Nachricht bedeutet 2026. | FR-010 | S-01 | Assumption, Bestätigung ausstehend |
| A-02 | Das Spiel wird im Ordner `sangal-one` weiterentwickelt, nicht in einem neuen Repository. | NFR-007 | S-01 | Assumption, abgeleitet aus dem Wunsch, `html` umzubenennen |
| A-03 | Der Plan von 1899 ist nahe genug an 1908. | FR-010, FR-012 | S-03 | Assumption, wird im Testgebiet geprüft |
| O-01 | Wie gross wird das Spielgebiet? Vorschlag: Altstadt, Klosterviertel und Bahnhof, rund 1,5 x 1 km. | FR-010 | S-01 | Open |
| O-02 | Sollen Aufträge von Anfang an dazugehören? Vorschlag: zuerst freies Erkunden. | FR-020 | S-01 | Open |
| O-03 | Sollen echte Markennamen und Logos im öffentlichen Spiel bleiben? Vorschlag: durch erfundene Namen ersetzen. | FR-016, NFR-005 | S-01 | Open |
| O-04 | Nutzungsrechte am Übersichtsplan 1911. | FR-010 | S-03 | Open |
