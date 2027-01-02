# Passages through houses: old town and abbey district

Research for [FR-085](../../software-requirements-specification.md#fr-085), read on 2 January 2027.

Data: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright), Overpass query of 2 January 2027 for the box 47.418,9.364,47.432,9.390 (`tunnel`, `covered`, `indoor=corridor`). No photo or text of others is copied.

Every value is marked:

- **OSM**: taken from OpenStreetMap.
- **Measured**: computed from the OSM line and the game data (`footprints.png`, `houses.json`, street lines of `old-town.json`).
- **Estimate**: chosen for the game. Replace it when a measurement or own photo exists.

«Blocked» means that the footprint data of the game is solid along most of the line. It was **not walked in the running game**.

## Passages

| Key | Where, from → to | OSM way | Start → end (WGS84) | Length (measured) | Game today (measured) |
|---|---|---|---|---:|---|
| A | Marktplatz → Neugasse, through Neugasse 2 | [28835130](https://www.openstreetmap.org/way/28835130) | 47.425673,9.375639 → 47.425828,9.375527 | 19 m | Blocked |
| B | Marktplatz → Neugasse, through Neugasse 12, with a bend | [71953113](https://www.openstreetmap.org/way/71953113) | 47.425498,9.375332 → 47.425671,9.375110 | 28 m | Blocked |
| C | Hexengässlein, through Schwertgasse 21 | [729386776](https://www.openstreetmap.org/way/729386776) | 47.427342,9.377406 → 47.427339,9.377550 | 11 m | Blocked |
| D | Laubengang, Multergasse → Hinterlauben | [1193975400](https://www.openstreetmap.org/way/1193975400) | 47.424609,9.375955 → 47.424757,9.375768 | 22 m | Blocked |
| E | Toggenburggässlein, Schmiedgasse → Multergasse | [37938650](https://www.openstreetmap.org/way/37938650) | 47.424092,9.375971 → 47.424463,9.375803 | 44 m | Partly blocked (61 %) |
| F | Schmittengässlein, Schmiedgasse → Multergasse | [71441893](https://www.openstreetmap.org/way/71441893) | 47.423930,9.374860 → 47.423652,9.375364 | 50 m | Partly blocked (77 %) |
| G | Klosterhof → Moosbruggstrasse, through the south wing, wooden floor (OSM) | [1040039693](https://www.openstreetmap.org/way/1040039693), [107546082](https://www.openstreetmap.org/way/107546082) | 47.422788,9.377574 → 47.422708,9.377401 | 17 m | Blocked |
| H | Klosterhof, short drive-through near Stiftsweg | [131608026](https://www.openstreetmap.org/way/131608026) | 47.423268,9.377824 → 47.423162,9.377865 | 12 m | Blocked |
| I | Klosterhof, passage in the east wing | [131608027](https://www.openstreetmap.org/way/131608027) | 47.423774,9.378548 → 47.423711,9.378268 | 22 m | Blocked |
| K | Karlstor, Klosterhof → Karlstortreppe | [1044480662](https://www.openstreetmap.org/way/1044480662) | 47.423597,9.378872 → 47.423528,9.379036 | 15 m | Open, cut out by hand in `src/legacy/city/old-town/market.js` |

E and F are not tagged as passages in OSM. Only the game data shows that houses stand over or into these lanes.

## Width and height

OSM has no `width` or `maxheight` in metres for these ways (H only says «below default»). **Estimate** for the game: 2.5 m wide, 3 m high. The Karlstor in the game is cut 2.6 m wide.

## Not included

| What | Why |
|---|---|
| Brühltor-Passage (entry at Brühlgasse 11), Rathausunterführung, garages | Underground, not a passage through a house |
| Shop corridors Neugasse → Hinterlauben (ways [290512547](https://www.openstreetmap.org/way/290512547), [290512548](https://www.openstreetmap.org/way/290512548)) | Lead through shops, one is open only while the shop is open (OSM note) |
| Passages outside the old town (station, Kantonsschule and others) | Not asked for |

## Limits and further reading

- OpenStreetMap may not know every passage, above all short ones without their own path.
- No free photos of the single passages were found. Own photos would give the real shape.
- Links only: [Karlstor (German Wikipedia)](https://de.wikipedia.org/wiki/Karlstor_(St._Gallen)), [Tagblatt on the old fire lanes of the old town](https://www.tagblatt.ch/ostschweiz/stgallen/stgallen-heimatschutz-fuehrung-zu-alten-feuergassen-ld.4184094) (could not be read).
