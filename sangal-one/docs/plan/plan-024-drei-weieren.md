Status: **In preview**, approved in advance by Adrian on 2 January 2027. It builds [FR-110](../software-requirements-specification.md#proposed-fr-110).

## Sample first

Stage 1 was the sample at the Mannenweier. Adrian found it not good enough («so lala») and asked for nicer ponds and grass after pictures from the web. Stage 2 is the rework. Adrian confirmed the look on 2 January 2027 from the pictures before and after.

## What the photos showed

Photos: [photo-references.md](../assets/sources/photo-references.md), section «Drei Weieren». They were only looked at.

| In reality | Before | Now |
|---|---|---|
| Large old trees with crowns down to the water, dense bushes | Narrow crowns on bare trunks, empty shore | Broad crowns by the height of the tree, hanging willows, a copper beech, thickets along the shore |
| Dark green, calm water with a clear reflection | Grey blue, sky as bright as above | Darker, ripples only where a gust passes, reflection broken up by them |
| Jetty of the western bath stands in the water | Grass and gravel under it | The shore runs along the wall of the gallery, panels of boards, steps into the water |
| Reeds and some water lilies at the natural shores | Single stiff stalks | Beds of bent leaves, patches of lilies |
| Brown weathered roof tiles | Bright orange | Weathered tone on the baths of 1899 |

## Stages

| Stage | Spec | Package and files | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|---|
| 1 Sample | FR-110 7 to 9 | Milchhüsli with Glace, plants and ducks at the jetty | Opus | None | Done |
| 2 Rework | FR-110 2, 12 to 14 | Water `world/city/water/`, bent shore `domain/city/water.ts` and `content/2027/waters.json`, plants `world/nature/` and `content/2027/dreiweieren.json`, jetty `world/places/south/west-bath.ts`, all three ponds | Opus: performance, shapes | None | Built, look confirmed |
| 3 Meadows | FR-110 12 | Grass of the whole city from [plan-010](plan-010-models-and-pictures.md) replaces the blades of stage 1, short lawns and high slopes per place in `content/2027/grass.json` | Opus | None | In preview |
| 4 Things at the ponds | FR-110 1, 3, 4 | Boards of 1 m and 3 m, walls, decks, ropes, slide, playground, paved walk: `ponds` in `content/2027/south.json`, `world/places/south/pond-things.ts` | Opus | None | In preview |
| 5 Rest | FR-110 5, 6 | Fences, allotments north of the Mannenweier, view over the city | Opus | None | Planned |

## Tests

| Test | How | Result |
|---|---|---|
| FR-110 1 | Outlines drawn over the aerial photo SWISSIMAGE of swisstopo | Fulfilled for the three ponds: shore and houses agree, by eye within about 3 m. Two invented things were removed: the long jetty at the Frauenweiher and towels at the forest shore. The rafts stay, one of them is on the photo |
| FR-110 3, 4 | Each thing at its place on the aerial photo, unit test `pond-things.test`, pictures | Built. Adrian compares |
| FR-110 2, 12, 13 | Pictures before and after from four places next to the photos | Made on 2 January 2027 with software graphics. Fulfilled, confirmed by Adrian |
| FR-110 14 | Walk from the land onto the jetty and back, unit test `shore.test` | Fulfilled |
| FR-110 8, 9 | `tools/test.sh glace` | Not repeated after stage 2 |
| FR-110 10 | Draw calls and triangles at four places, phone layout, level low | At most 170 draw calls (before 155, limit 1200) and 582 000 triangles (before 309 000, limit 1 800 000). Frame rate and memory not measured yet |
| FR-110 11 | Review, `tools/test.sh years` | No photo was added. Test of the years not run yet |
