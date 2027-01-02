# HSG interior: main building, library building, Audimax

Research for the rooms of the university on Rosenberg, read on 2 January 2027. Used by the proposed [FR-073](../../software-requirements-specification.md#proposed-fr-073) and [FR-074](../../software-requirements-specification.md#proposed-fr-074) and by [plan-007](../../plan/plan-007-hsg-audimax.md).

Nothing from this page is copied into the game. Photos are only looked at. Every value is marked:

- **Documented**: stated by a source listed here.
- **Seen**: read from a listed photo, no number in any source.
- **Estimate**: chosen for the game so that it looks right next to the photos. Replace it as soon as a measurement or own photo exists.

## The most important finding

The Audimax is **not in the main building**. It is room **09-010** on the ground floor of the **library building (building 09)**, opened on 17 April 1989, with **642 seats** (documented, see sources 1, 3, 8 and photo P8).

| Building | Number | Built | Architect | What is inside for us |
|---|---|---|---|---|
| Main building («Hauptgebäude») | 01 | 1960–63 | Walter M. Förderer, Rolf G. Otto, Hans Zwimpfer | Entrance hall with the free concrete stair, info desk, cafeteria, art |
| Aula building | 02 | 1963 | same | The Aula, a second large hall. Not the Audimax |
| Library building («Bibliotheksgebäude») | 09 | 1986–89 | Bruno Gerosa (steel structure, glass pyramid) | Foyer, library, **Audimax 09-010**, Senate room (96 seats), seven seminar rooms |

Room codes: «A 09-010» means campus A (Rosenberg), building 09, floor 0, room 10. A «U» instead of the floor number means basement (source 8).

The two buildings are connected: a covered walk and outdoor seating lie between the main building and the cafeteria of the library building, and inside a passage leads from the main building to the library building (sources 3, 9). In the library building the central corridor is called the «Avenue» since the renovation of 2019–2021 (sources 6, 10).

## Campus plan

Adrian sent the campus plan of the HSG (P0c, not in the repository). It shows no SQUARE, so it is older than 2022; where it differs, the state of 2027 applies.

| No. | Building | Position on the plan |
|---|---|---|
| 01 | Main building | Middle of the campus, the information desk «i» at its entrance |
| 02 | Aula | Next to the main building, towards Dufourstrasse |
| 07 | Mensa | Beside 05 and 08, west of the main building |
| 08 | Service building | Between Mensa and Aula |
| 09 | Library building | North-east of the main building along Guisanstrasse, with the glass pyramid and the quarter circle of the Audimax on its west side, the side facing the main building |
| 23 | Classroom pavilion | South of the main building towards Dufourstrasse |

This confirms the way: from the entrance of 01 the library building lies north-east, the Audimax at the end of 09 that is nearest to the main building. Whether the game places these outer buildings the same way ([FR-057](../../software-requirements-specification.md#fr-057)) is to be checked when building, one point of plan-007.

## Way from the door to the Audimax

```mermaid
flowchart LR
	Park["Terrace and park<br/>(already in the game)"] --> Door01["Door of the<br/>main building 01"]
	Door01 --> Hall["Entrance hall<br/>free concrete stair"]
	Hall --> Pass["Passage"]
	Park --> Door09["Sliding door<br/>library building 09"]
	Pass --> Foyer["Foyer 09<br/>Avenue, cafeteria"]
	Door09 --> Foyer
	Foyer --> Aud["Audimax 09-010"]
```

Both ways are real. Whoever comes from the terrace can go through the main building (the famous hall) or straight into the library building.

## Main building 01: entrance hall

| Part | Value | Status | Source |
|---|---|---|---|
| Style | Raw board-marked concrete («rohen Beton») everywhere, «construction and material made visible without compromise» | Documented | 3, 4 |
| Light | Dim light through window bands around the hall, a «solemn half-darkness» | Documented | 3, 5 |
| Main door | Heavy door of iron and glass | Documented | 5 |
| Stair | Free-standing sculptural concrete stair in the middle of the hall, strong diagonals, goes up to the 1st, 2nd and 3rd floor | Documented | 3, 5, P1–P4 |
| Stair parapet | Solid board-marked concrete, about 1.1 m high and 0.25 m thick, red-brown wooden handrail on top. Small red-brown wooden boxes with a light sit in the parapets and walls at about knee height | Seen | P0b, P1 |
| Stair form | Angular flights of about 12 steps, turning at landings. In the middle a large closed concrete body floats above the hall and carries the upper flights | Seen | P0b |
| P0c | Campus plan of the HSG, sent by Adrian on 2 January 2027, before 2022 | Numbers and positions of the buildings | University of St. Gallen | Not in the repository |
| Stair treads | Dark grey, about 1.8 m wide per run, rise 0.16 m, tread 0.30 m | Seen / estimate | P0b, P1 |
| Columns | Square, board-marked concrete, about 0.8 × 0.8 m, in a grid of about 7 m | Seen / estimate | P1 |
| Ceiling | Board-marked concrete, about 4.5 m above the floor in the ground floor, square recessed lights about 0.6 × 0.3 m | Seen / estimate | P1 |
| Floor | Grey polished stone slabs with a fine grain, about 0.6 × 0.6 m, reflect the lights | Seen / estimate (slab size) | P0b, P1 |
| Skylight | A square skylight above the stair well, about 3 × 3 m; the mobile hangs there (protected art, placeholder only) | Seen / estimate | P0b |
| Walls | Upper floors behind a red-brown wooden band with white walls, a long board with leaflets at the ground floor, a window band at the far end | Seen | P0b |
| Wooden bands | Dark wood fascia along the edge of the upper floors | Seen | P1 |
| Info desk | White counters in the ground floor | Seen | P1, P5 |
| Cafeteria | In the ground floor, students sit there in the breaks | Seen | P6 |
| Colours | Concrete `#c4c1ba`, floor `#6b6c6c`, stair treads `#4a4b4d`, handrail and light boxes `#7b3e24`, wood band `#6a3a22`, counters `#eeeeea` | Estimate from P0b and P1 | – |

## Library building 09: foyer and Avenue

| Part | Value | Status | Source |
|---|---|---|---|
| Hall | Wide, bright, not high («nicht sehr hoch wirkende, doch weite und helle Halle») | Documented | 5 |
| Floor | Radial pattern, rays from the Audimax | Documented | 5 |
| Ceiling | Concrete ribs that follow the rays of the floor | Documented | 5, P7 |
| Columns | Round concrete columns, about 0.5 m | Seen / estimate | P7 |
| Stair | Wide straight stair to the upper floor, thin white metal railings | Seen (1997) | P7 |
| Audimax wall | The curved rear wall of the Audimax runs through the foyer. Under the rising seats is the cloakroom | Documented | 2, 5 |
| Cafeteria | In a window niche, with a long bench | Documented | 5 |
| Entrance | Automatic sliding door since the renovation. Library entrance on the left side of the «Avenue». HSG Shop moved there | Documented | 6 |
| Pyramid | Glass pyramid on the roof lights the two-storey library zone, renewed with UV protection | Documented | 5, 10 |
| Height | About 3.2 m under the ribs | Estimate | P7 |
| Colours | Concrete `#c9c5bc`, floor `#8a8580`, white furniture and shelves since 2021 | Estimate / documented (white shelves) | 10, P7 |

## Audimax 09-010

| Part | Value | Status | Source |
|---|---|---|---|
| Name | Auditorium maximum, «Audimax», room 09-010 | Documented | 8, P8 |
| Seats | 642 | Documented | 1, 3 |
| Use | Mostly courses of the assessment year and bachelor | Documented | 8 |
| Outline | Quarter circle: a quarter-circle copper roof in the west wing marks it from outside | Documented | 2 |
| Seating | Rows as arcs around the stage, rising towards the back, continuous desks with a grey top and a light wooden edge, single shell chairs of light moulded wood, two aisles | Seen | P0, P8 |
| Gallery | A raised gallery at the back with its own rows behind a wooden parapet, a band of windows with blinds behind it, concrete wall with a door below | Seen | P0 |
| Stage | Low platform at the focus of the arcs with a wooden front, red-brown floor in front of the first row, dark grey curtain behind | Seen | P0, P8 |
| Lectern | Wooden lectern with a white sign of the university on the front | Seen | P0, P9 |
| Screens | Three projection screens side by side on the front wall, the picture on the middle one, dark panels between them | Seen (today) | P0 |
| Walls | Board-marked concrete at the sides and under the gallery, a wooden door at stage level, green exit signs | Seen | P0, P8 |
| Windows | A band of windows high at the back, behind the gallery. In 2013 shelves of the library could be seen through them, today blinds | Seen | P0, P8 |
| Ceiling | Wooden slats in a warm mid brown between radial concrete beams, round recessed downlights, a lighting truss with about ten spotlights above the stage | Seen | P0, P8 |
| Power | Almost every seat has a power outlet since the renovation | Documented | 6 |

### Dimensions for the game (all estimates)

Chosen so that the quarter circle holds about 642 seats with the seat sizes usual in lecture halls.

| Value | Estimate | Why |
|---|---|---|
| Opening angle of the fan | 90° | Quarter-circle roof (source 2) |
| Radius of the first row | 5.0 m from the centre of the stage | Stage and space for the lectern |
| Number of rows | 19: 16 in the fan, 3 on the gallery | P0 |
| Row depth | 0.95 m (seat and desk) | Usual in lecture halls |
| Rise per row | 0.22 m in the fan; gallery floor 4.5 m above the stage, its rows rise 0.35 m | P0: the fan rises gently, the gallery sits high |
| Seat width | 0.55 m | Usual |
| Aisles | Two radial aisles, 1.2 m wide, with steps of 0.15 m | P8 |
| Seats that result | About 650 | Close to the documented 642 |
| Walkway behind the last row | 1.5 m, outer radius about 23.6 m | |
| Stage | Radius 3.5 m, 0.4 m high | P8 |
| Ceiling | 9 m above the stage, 3.5 m above the last row, falling towards the back | P8 |
| Screens | Three, each 5.5 × 4.0 m, 0.8 m apart, lower edge 3.2 m above the stage | P0 |
| Windows at the back | 10 windows, 1.6 × 2.4 m, lower edge 1.2 m above the gallery floor | P0, P8 |
| Colours | Desk top `#b3b1aa`, desk edge and chairs `#c9a27a`, ceiling slats `#a8714a`, concrete `#b9b4aa`, floor in front `#7a3f2c`, curtain `#5c5c5c`, panels between the screens `#3a3a3a` | From P0 |

Position on the campus: the quarter circle of the copper roof can be seen in the aerial photos and in the footprint of swissBUILDINGS3D, which the game already loads. The exact position of the door and the stage is to be taken from there when building.

## Signs

| Sign | Value | Status |
|---|---|---|
| Colour of the university | Green `#00713d` with white text, already used outside in `university.js` | Used in the game |
| Room plates | «09-010 Audimax» | Number documented, look of the plate is an estimate |
| Direction signs | Plates hung from the ceiling with room numbers and arrows (1997 photo P7 shows one) | Seen (1997), today unknown |

## Art in the buildings

The buildings are planned as a total work of art: art is not labelled or shown like in a museum, people live with it (source 2). **All works below are protected by copyright.** In Switzerland this lasts 70 years after the death of the artist. The exception for works on public ground (art. 27 URG) does not cover the inside of a building. The game therefore shows **no copy** of any of them, only its own neutral placeholders at the same spot, or nothing. This is not legal advice.

| Work | Artist (died) | Where | Size | Protected until | Source |
|---|---|---|---|---|---|
| Ceramic frieze, 1964 | Joan Miró with Josep Llorens Artigas (1983) | Along the window band of the entrance hall 01, between the columns | 29 × 1.1 m | 2053 | 2 |
| Lead relief, three parts, 1963 | Etienne Hajdu (1996) | Near the entrance, opposite the main stair 01 | – | 2066 | 2 |
| Mosaic «Oiseau», design 1958 | Georges Braque (1963) | Wall of the corridor, visible from the entrance 01 | 150 × 150 cm | 2033 | 2 |
| Mobile, 1966 | Alexander Calder (1976) | In the middle of the stair well 01 | – | 2046 | 2 |
| «Stehende», 1960 | Alberto Giacometti (1966) | At the top of the stair, under a square skylight, 3rd floor 01 | 59 × 19 × 10 cm | 2036 | 2 |
| Tapestry, 1963 | Pierre Soulages (2022) | Lounge by the window, 1st floor 01 | 670 × 280 cm | 2092 | 2 |
| Brass relief, 1963 | Zoltan Kemeny (1965) | Stair wall between ground and 1st floor 01 | – | 2035 | 2 |
| Ceiling, 1963 | Soniatta | Painted wooden panels at the start of the corridor 01 | – | unknown | 2 |
| Wall panels, 1962–63 | Antoni Tàpies (2012) | Former library, 2nd and 3rd floor 01 | 31–32 × 3.5 m | 2082 | 2 |
| «Nicht betretbare Räume», 1988 | Walter M. Förderer (2006) | Small foyer before the library, basement 01 | – | 2076 | 5, P10 |
| «happiness is expensive», 2010 | Alejandro Díaz (living) | Passage towards the library building | 390 × 45 cm, neon | – | 2 |
| «Steinschlag» | Lothar Baumgarten (2018) | Six curved enamel screens in front of the cloakroom under the Audimax seats, foyer 09 | – | 2088 | 2 |
| Wall painting, 2025 | Ingo Giezendanner (living) | «Under the auditorium» | – | – | 2 |

The architecture of both buildings is also a work. The game already shows the outside in a simplified form. Inside it stays simplified too: proportions, materials and light, no copy of details. The 1997 photo P9 shows a large abstract picture behind the stage of the Audimax. Whether it is permanent art or decoration of the event is unknown, so the game leaves the wall plain.

## Photos (only linked, not copied)

| # | Photo | Shows | Author | Licence |
|---|---|---|---|---|
| P0 | Photo of the Audimax during a conference, sent by Adrian on 2 January 2027 | **Audimax today**: rows, chairs, gallery, three screens, ceiling, stage | unknown | Unknown, therefore **not in the repository**. Only looked at; people and slides not used |
| P0b | Photo of the hall of the main building 01 from the upper floor, sent by Adrian on 2 January 2027 | **Hall 01 today**: stair, floating concrete body, skylight, floor | unknown | Unknown, therefore **not in the repository**. Only looked at |
| P1 | [Erdgeschoss des Hauptgebäudes, in der Mitte die grosse Treppe, hinten die Keramikplatten von Joan Miro (2010)](https://commons.wikimedia.org/wiki/File:Innenansichten_Hauptgeb%C3%A4ude_nach_der_Sanierung_2010_Erdgeschoss_des_Hauptgeb%C3%A4udes,_in_der_Mitte_die_grosse_Treppe,_hinten_die_Keramikplatten_von_Joan_Miro_(November_2010)_HSGH_022-002146-15.jpg) | Entrance hall 01, stair, columns, floor | Hanspeter Schiess, HSG archive | CC BY-SA 4.0 |
| P2 | [Erdgeschoss des Hauptgebäudes, in der Mitte die grosse Treppe (2010)](https://commons.wikimedia.org/wiki/File:Innenansichten_Hauptgeb%C3%A4ude_nach_der_Sanierung_2010_Erdgeschoss_des_Hauptgeb%C3%A4udes,_in_der_Mitte_die_grosse_Treppe_(November_2010)_HSGH_022-002146-16.jpg) | Stair, upright | HSG archive | CC BY-SA 4.0 |
| P3 | [1. Obergeschoss, in der Mitte die grosse Treppe (2010)](https://commons.wikimedia.org/wiki/File:Innenansichten_Hauptgeb%C3%A4ude_nach_der_Sanierung_2010_1._Obergeschoss_des_Hauptgeb%C3%A4udes,_in_der_Mitte_die_grosse_Treppe_(August_2010)_HSGH_022-002146-11.jpg) | Upper floor of the hall | HSG archive | CC BY-SA 4.0 |
| P4 | [Grosse Treppe ins 2. Obergeschoss (2010)](https://commons.wikimedia.org/wiki/File:Innenansichten_Hauptgeb%C3%A4ude_nach_der_Sanierung_2010_Ansicht_der_grossen_Treppe_ins_2._Obergeschoss_des_Hauptgeb%C3%A4udes,_in_der_Mitte_das_Mobile_von_Alexander_Calder_(November_2010)_HSGH_022-002146-10.jpg) | Stair well | HSG archive | CC BY-SA 4.0 |
| P5 | [Erdgeschoss, Informationsschalter (2010)](https://commons.wikimedia.org/wiki/File:Innenansichten_Hauptgeb%C3%A4ude_nach_der_Sanierung_2010_Erdgeschoss_des_Hauptgeb%C3%A4udes,_Informationsschalter_(Oktober_2010)_HSGH_022-002146-18.jpg) | Info desk | HSG archive | CC BY-SA 4.0 |
| P6 | [Erdgeschoss, in der Mitte die Cafeteria (2010)](https://commons.wikimedia.org/wiki/File:Innenansichten_Hauptgeb%C3%A4ude_nach_der_Sanierung_2010_Erdgeschoss_des_Hauptgeb%C3%A4udes,_in_der_Mitte_die_Cafeteria_(November_2010)_HSGH_022-002146-22.jpg) | Cafeteria 01 | HSG archive | CC BY-SA 4.0 |
| P7 | [Eingangshalle HSG-Bibliothekgebäude (1997)](https://commons.wikimedia.org/wiki/File:Eingangshalle_HSG-Bibliothekgeb%C3%A4ude_HSGH_022-001431-01.jpg), also [-02](https://commons.wikimedia.org/wiki/File:Eingangshalle_HSG-Bibliothekgeb%C3%A4ude_HSGH_022-001431-02.jpg) and [-03](https://commons.wikimedia.org/wiki/File:Eingangshalle_HSG-Bibliothekgeb%C3%A4ude_HSGH_022-001431-03.jpg) | Foyer 09 before the renovation | University of St. Gallen | CC BY-SA 4.0 |
| P8 | [Opening Panel – HSG TALENTS Conference (2013)](https://commons.wikimedia.org/wiki/File:Opening_Panel_-_HSG_TALENTS_Conference.jpg) | **Audimax 09-010, full view**: rows, stage, screen, ceiling, inner windows | HSGTalents | CC BY-SA 3.0 |
| P9 | [27. Internationales Management Symposium 1997, Veranstaltung im Audimax](https://commons.wikimedia.org/wiki/File:27._Internationales_Management_Symposium_1997-Veranstaltung_im_Audimax-HSGH_022-000754-10.jpg) | Stage and lectern, black and white | Regina Kühne | CC BY-SA 4.0 |
| P10 | [1. Untergeschoss, Korridor, Nicht betretbare Räume von Walter Förderer (2010)](https://commons.wikimedia.org/wiki/File:Innenansichten_Hauptgeb%C3%A4ude_nach_der_Sanierung_2010_1._Untergeschoss,_Korridor,_in_der_Mitte_Nicht_betretbare_R%C3%A4ume_von_Walter_F%C3%B6rderer_(November_2010)_HSGH_022-002146-26.jpg) | Corridor in the basement 01 | HSG archive | CC BY-SA 4.0 |
| P11 | [Audimax von aussen bei Dämmerung, ca. 2013](https://commons.wikimedia.org/wiki/File:Impressionen_Bibliotheksgeb%C3%A4ude_Auditorium_Maximum,_Audimax_von_aussen_bei_D%C3%A4mmerung,_ca._2013_HSGH_022-002453-08.jpg) | Outside of the Audimax | University of St. Gallen | CC BY-SA 4.0 |
| P12 | [Videokonferenz im Audimax, 15.10.1991](https://commons.wikimedia.org/wiki/File:UdSSR-Botschafter_Vladimir_B._Lomeiko_im_Gespr%C3%A4ch_mit_Rektor_Rolf_Dubs_w%C3%A4hrend_der_Videokonferenz_im_Audimax_am_15.10.1991_HSGH_022-002170-1.jpg) | Stage 1991 | HSG archive | CC BY-SA 4.0 |

More photos of the main building (69 files, among them the Aula and photos of 1963): [Commons category «Interior of the HSG-Campus Rosenberg»](https://commons.wikimedia.org/wiki/Category:Interior_of_the_HSG-Campus_Rosenberg_(F%C3%B6rderer-Bauten_1963),_St._Gallen). The licences of P1, P7, P8, P9, P11 and P12 were checked one by one on Commons; the others belong to the same series of the HSG archive.

## Written sources

| # | Source | Used for |
|---|---|---|
| 1 | [HSG chronology: 1989 opening of the library building](https://www.unisg.ch/de/universitaet/ueber-uns/geschichte/chronologie/1989-eroeffnung-bibliothek/) | 642 seats, opening 17 April 1989, Senate room 96 seats, seven seminar rooms, Gerosa |
| 2 | [HSG, Kunst am Bau, brochure 2025](https://www.unisg.ch/fileadmin/user_upload/HSG_ROOT/_Kernauftritt_HSG/Universitaet/Ueber_uns/Kunst/hsg_kunstambau_bro_150x235_2025_de_zusammen.pdf) | Art, places, sizes, quarter-circle copper roof, Audimax in the library building, «Steinschlag» |
| 3 | [HSG art guide (publishing.unisg.ch 1373)](https://publishing.unisg.ch/de/download/1373) | Hall, stair, light, raw concrete, iron and glass door |
| 4 | [Inventory of cultural property, HSG](https://api3.geo.admin.ch/featureattachments/ch.babs.kulturgueter/PDF/kgs_08331_gsk-d.pdf) | Dates, architects, list of art |
| 5 | [HSG art guide 2013 (publishing.unisg.ch 112)](https://publishing.unisg.ch/de/download/112) | Foyer 09: bright wide hall, radial floor, concrete ribs, cafeteria niche |
| 6 | [Reopening of the library building](https://www.unisg.ch/de/universitaet/bibliothek/wiedereroeffnung/) | Sliding door, Avenue, HSG Shop, outlets in the Audimax, new windows |
| 8 | [Uni ABC](https://www.unisg.ch/de/studium/orientierung/uni-abc/) and [Campus](https://www.unisg.ch/en/studying/orientation/campus/) | Audimax in building 09, Aula in building 02, room codes |
| 9 | Commons file «Laubengang und Cafeteria-Aussenbestuhlung zwischen Haupt- und Bibliotheksgebäude» (1997) | Covered walk between 01 and 09 |
| 10 | [Renovations give library building a new look (6 September 2021)](https://www.unisg.ch/en/newsdetail/news/renovations-give-library-building-a-new-look/) | Renovation 2019–2021, white shelves, carpet, pyramid |
| 11 | [Renovated HSG inaugurated (16 September 2011)](https://www.unisg.ch/en/newsdetail/news/renovated-hsg-inaugurated-1) | Renovation of the main building 2006–2011 |

## What is missing

No public photo of the Audimax after the renovation of 2019–2021 was found, and no plan with dimensions. Adrian's photo P0 shows the hall today from the side of the rows. Own photos would still help at these spots:

1. Audimax from the stage upwards, and the gallery from close by.
2. The stage: lectern, screens, where the beamer hangs.
3. The doors of the Audimax from the foyer, and the room plate.
4. The foyer 09 and the «Avenue» today, with the floor pattern.
5. The passage from the main building to the library building.
6. Direction signs in both buildings.
