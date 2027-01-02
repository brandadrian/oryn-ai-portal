# OLMA: facts, sources and space in the game

Research for [FR-064](../../software-requirements-specification.md#proposed-fr-064) and [FR-077](../../software-requirements-specification.md#proposed-fr-077), read on 2 January 2027. Facts are from the OLMA of October 2026. No text or photo of others is copied, photos are only linked.

## <a id="site"></a>Site

Official [site plan 2026](https://www.olma-messen.ch/wp-content/uploads/2026/10/OL26_Gelaendeplan_U_weiss.pdf) (link only).

| Place | Content at the OLMA 2026 |
|---|---|
| Halle 2.0 / 3.0, 2.1 / 3.1 | Building, kitchen and household goods, health, clothing, restaurants |
| Halle 4 / 5 | Wine and beer tasting |
| Halle 7.0 | Animal show: dairy cows, suckler cows with calves, pigs |
| Halle 7.1 | Small animals, farm animals to touch, feeding goat kids |
| Halle 9.0 | Action area, army show |
| Halle 9.1, 9.2 | Furniture, guest canton, forum |
| St.Galler Kantonalbank Halle | Food from Swiss farming, «Genussmarkt» |
| Arena | Daily animal shows, pig race at 16:00 |
| Open air F1 to F5 | Machines, garden goods, food stands |

## Fair and fun fair

| Fact | Source |
|---|---|
| 8 to 18 October 2026, daily 9:00 to 18:00, about 330,000 visitors expected, 640 exhibitors | [Opening release](https://www.olma-messen.ch/wp-content/uploads/2026/10/20261008_MM_Eroeffnung_OLMA_2026.pdf), [stgallen24](https://stgallen24.ch/articles/409539-olma-2026-saeulirennen-schwyzer-spezialitaeten-und-eine-halle-zum-mitmachen) |
| Fun fair between Blumenaupärkli and the main entrance on Jägerstrasse: 205 market stalls, 39 attractions, among them a Ferris wheel and an 80 m free-fall tower, 21 game and shooting booths | [polizeinews](https://www.polizeinews.ch/2026/10/03/herbstjahrmarkt-startet-mit-205-marktstaenden-39-attraktionen-sorgen-fuer-elf-tage-spektakel/) |
| Stalls along Notker-, Scheffel-, Park- and Sonnenstrasse, rides on Spelteriniplatz and around the Hadwig school | [Olmapedia](https://olmapedia.ch/ueber-die-grenzen-hinaus/herbstjahrmarkt/) |

## <a id="pig-race"></a>Pig race

| Fact | Source |
|---|---|
| Since 1997, daily at 16:00 in the arena, female pigs only, about two months of training | [Olmapedia](https://olmapedia.ch/publikumsliebling/tiere/), [St. Galler Bauer](https://www.stgallerbauer.ch/landleben/ich-gehe-in-die-arena-und-gebe-vollgas/) |
| Three races of five pigs, start boxes, a small horn as start signal, curved track with a small hurdle, feed trough at the finish, coats, gallop music | [TierWelt](https://www.tierwelt.ch/artikel/hoftiere/rennsauen-im-rampenlicht-442993) |
| The curve goes left, training sessions with music | [gossau24](https://gossau24.ch/articles/405002-so-werden-die-olma-rennsaeuli-in-gossau-trainiert-mit-video) |

The real race allows bets. The game does not ([FR-077](../../software-requirements-specification.md#fr-077)). Names, coats, announcer and music of the game are invented.

## Parade and food

| Fact | Source |
|---|---|
| Parade of the guest canton on the first Saturday from 10:00: Vadianstrasse, Multergasse, Marktgasse, Bohl, Brühltor, Museumstrasse, Parkstrasse, Notkerstrasse, Sonnenstrasse. In 2026 about 1,300 people in 32 groups, with cows, goats, costumes, carnival groups and whip crackers | [blue News](https://www.bluewin.ch/en/news/switzerland/the-guest-canton-of-schwyz-draws-thousands-of-spectators-to-the-olma-parade-li.3630918), [release](https://www.olma-messen.ch/wp-content/uploads/2026/10/Medienmitteilung_OLMA_Tag_des_Gastkantons_2026.pdf) |
| The Olma bratwurst is a veal sausage | [Blick](https://www.blick.ch/schweiz/ab-heute-wird-die-ostschweiz-wieder-zur-festhuette-blick-lueftet-das-geheimnis-der-olma-bratwurst-id15558129.html) |

Estimates without a source: eating it without mustard as a scene in the game (asked by [FR-064](../../software-requirements-specification.md#fr-064)), clothing of the visitors, stalls outside such as Magenbrot, candyfloss and peeler demonstrators.

## Space in the game

Read from the data of the game (`public/data/2027/tiles/`, © swisstopo, © OpenStreetMap contributors). Distances are measured on the footprints, about ±5 m. The matching of buildings and halls is an **estimate** by eye. Nothing was walked in the running game.

| Place | Building ids | Middle (x, z) | Today |
|---|---|---|---|
| St.Galler Kantonalbank Halle | 125286554 | 672, -956 | Plain district house |
| Halle 9 | 42956419 | 561, -838 | Hall with signs |
| Halle 2 | 421083105 | 529, -934 | Hall with sign |
| Halle 3 | 421083104 | 469, -864 | Hall with sign |
| Halle 4 / 5 | 421083099 | 411, -794 | Hall with signs |
| Halle 7 | 125286600 | 464, -749 | Hall with sign |
| Arena | 954048000 | 508, -767 | Closed block, must become an open oval |
| Spelteriniplatz | car park | 279, -526 | Flat car park, free for rides |

Free space: about 25 m between Halle 3 and Halle 9 (F3), about 30 m between Halle 9 and the Kantonalbank Halle (F2). The halls have no inside today, their footprints block the way.

## <a id="normal-day"></a>Grounds on a normal day

Research for [FR-138](../../software-requirements-specification.md#proposed-fr-138), read on 2 January 2027.

| Fact | Source |
|---|---|
| St.Galler Kantonalbank Halle: 60 x 150 m, opened in 2024 over the motorway. Base of large dark exposed-concrete piers, load-bearing concrete ring, later a lantern on the roof | [Divisare](https://divisare.com/projects/500486-ilg-santer-architects-felix-krumbholz-new-olma-hall), [BauNetz](https://www.baunetz.de/meldungen/Meldungen-Ilg_Santer_Architekten_in_St._Gallen_9604354.html) |
| Green roof, lantern, canopy and surroundings were missing at the opening and were to follow within four years. Their present state is not verified | as above |
| Halls 2 and 3 from 1987 along St. Jakob-Strasse, arena in use since 1988 with a car park below, Hall 9 of 1999 in steel, timber, glass and concrete | [Olmapedia](https://olmapedia.ch/bauliche-entwicklung/bauprojekte-ab-1970/) |
| Hall 7 of 2002 has a roughly triangular footprint and a light-diffusing skin | [World-Architects](https://world-architects.com/en/projects/view/halle-7-olma-messen) |
| Hall 9 is to be replaced before 2030, no date for the demolition found. It still stands in the game | [Blick](https://www.blick.ch/schweiz/ostschweiz/st-gallen/olma-halle-wird-abgerissen-dann-haette-der-konkurs-gedroht-id19628886.html) |
| Entrances, halls and open areas | [Hall plan 2026](https://www.olma-messen.ch/wp-content/uploads/2026/02/Hallenuebersichtsplan.pdf) |

Seen on the aerial photo (© swisstopo, SWISSIMAGE, date of the flight not checked): the new hall has a light roof with dark solar panels and a strip with a brown surface and dark blue edges on its north-west side. Around it lies plain asphalt with a light curved path, a gravel area to the west and a green strip with young trees along Splügenstrasse. Hall 9 has a dark roof with small skylights. The arena is an open oval of sand, Hall 7 a triangle with a planted roof.
