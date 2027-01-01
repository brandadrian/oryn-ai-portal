# SANGAL ONE Plan

Status: **Draft**, awaiting approval by Adrian. Nothing is implemented before that.

Requirements: [Software Requirements Specification](../software-requirements-specification.md). Architecture: [Software Architecture Specification](../software-architecture-specification.md).

## Goal

One city, two eras: St. Gallen in 2026 and around 1908. The player moves freely, switches the era on the spot and sees what has changed.

## The two eras

| | 2026 | Around 1908 |
|---|---|---|
| Layout | OpenStreetMap and swissBUILDINGS3D | City map of 1899, supplemented with photos |
| Building heights and roofs | swissBUILDINGS3D | Taken from 2026 for surviving buildings, otherwise estimated from photos |
| Terrain | swissALTI3D | swissALTI3D, larger changes made by hand |
| Traffic | Cars, buses | Horse-drawn carts, tram, a few automobiles |
| Typical places | Marktplatz, Bohl, abbey district, railway station | Embroidery exchange, commercial buildings, Hotel Hecht, open market stalls |
| Mood | Summer day, clear colours | Gaslight, coal smoke, muted colours |

A building from 2026 is reused for 1908 if its footprint matches the map of 1899 well. All other buildings of 1908 are created from the old map.
Anything built between 1899 and 1908 is missing on the map and is added based on photos. Reconstructions are approximations and are labelled as such in the game.

## Sources

Checked on 1 January 2027. Nothing is downloaded before approval.

### Maps and geodata

| Source | Used for | Licence | Assessment |
|---|---|---|---|
| [City map of St. Gallen 1899](https://commons.wikimedia.org/wiki/File:Stadtplan_StGallen1899.jpg), 1:4000, 9999 x 7977 pixels ([e-rara](https://doi.org/10.3931/e-rara-34934)) | Layout of 1908. Private buildings are printed in red and public ones in brown, with street names and contour lines | CC0 | **Main source for 1908** |
| [City map around 1860](https://commons.wikimedia.org/wiki/File:UebersichtsplanStGallen.jpg) | Earlier state for comparison | CC0 | Supplement |
| Siegfried Map sheet 79 St. Gallen, editions 1901 and 1917 ([swisstopo](https://map.geo.admin.ch/?layers=ch.swisstopo.hiks-siegfried)) | Surroundings and railway lines | swisstopo, free with attribution | Supplement |
| City map 1911, Zollikofer (ETH, e-rara) | Closer in time to 1908 | Not yet clarified | To be checked, would be the best supplement |
| [swissBUILDINGS3D 3.0](https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissbuildings3d_3_0), tile 1075-33, as of 2022, CityGML 62 MB | Buildings with roof shapes for 2026 | swisstopo, free with attribution | **Main source for 2026** |
| [swissALTI3D](https://www.swisstopo.admin.ch/de/hoehenmodell-swissalti3d), 0.5 m grid | Terrain | swisstopo, free with attribution | Main source |
| [SWISSIMAGE](https://www.swisstopo.admin.ch/de/orthobilder-swissimage-10-cm), 10 cm, 2025 | Ground, roof colours, trees | swisstopo, free with attribution | Main source |
| OpenStreetMap | Streets, names, shops, existing game data | ODbL | Main source |
| [City map portal of St. Gallen](https://map.stadt.sg.ch/stadtplan/ext/?lang=de) with 3D view | Visual reference and checks | No open licence found | View only, copy nothing. Ask the city if needed |

swisstopo permits editing and commercial use, attribution is mandatory ([terms of use](https://www.swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste)).

### Photos around 1908

367 files about St. Gallen on Wikimedia Commons were recorded with their licence information. 93 of them are dated 1895 to 1915, all public domain, CC0 or CC BY-SA.
Many show outer districts and bridge construction. These are particularly useful for the city centre:

| Image | Shows | Licence |
|---|---|---|
| [Wehrli 12831](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12831-B.tif), around 1910 | Marktplatz | Public domain |
| [Wehrli 12833](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12833-B.tif), 1910 | Marktplatz and Hotel Hecht | Public domain |
| [Wehrli 12832](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12832-B.tif), 1910 | Hechtplatz and Magnus church | Public domain |
| [Wehrli 12592](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12592-B.tif), 1906 | Spisergasse | Public domain |
| [Balloon photo by Eduard Spelterini](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-32028-A.tiff), undated | Old town from above, important for roofs and courtyards | Public domain |
| [Bankverein](https://commons.wikimedia.org/wiki/File:Schweizerischer_Bankverein_Sankt_Gallen.jpg), 1910s | Unionbank with the embroidery exchange | Public domain |
| [StadtASG B 2278](https://commons.wikimedia.org/wiki/File:StadtASG_B_2278.tif), 1895 to 1904 | Marktgasse from the tower of St. Laurenzen | CC BY-SA 4.0 |

Gaps: interiors of embroidery workshops, clothing and the tram. Possible sources are the cantonal archive (Staatsarchiv), the Textile Museum and the ETH image archive, with rights to be checked per image.

### Photos 2026

The selection is still open. First choice are our own photos of the most important facades, followed by Commons images with a free licence.
Google Street View and similar services are not copied.

## Style

Adrian's screenshot and GTA set the direction: realistic proportions, lively streets, free movement, calm dark controls.
Characters, icons, map, texts, music and the layout of the displays are designed independently and not taken from an existing game.
Embroidery is the game's own signature: the map and menus use fine lace patterns, and the change of era is drawn across the screen like a thread.

## Stages

| # | Stage | Done when |
|---:|---|---|
| 1 | **Clean up the game:** folder `html` becomes `src`, punching and dodging are removed, the space bar hops, a click on the map jumps to that place | The current city runs live with the new controls, on PC and phone |
| 2 | **Collect material:** download maps, geodata and photos, record source and licence per image | Everything needed is stored in order in the project, gaps are named |
| 3 | **Test area:** Marktplatz and Bohl in both eras, with switching between them | Adrian assesses look and feel before the whole area is built |
| 4 | **Extend 2026:** terrain, buildings, streets and trees in the whole area | The whole area can be walked and driven |
| 5 | **Extend 1908:** buildings from the map of 1899, important buildings based on photos | The whole area is playable in both eras |
| 6 | **Life and polish:** pedestrians, traffic, sounds, performance on phones | All "Shall" requirements are met |

Stage 3 is the most important checkpoint. It shows whether the old map and the photos are enough for a credible 1908.

## Risks

| Risk | Response |
|---|---|
| Too few photos of the city centre around 1908 | Build a few important buildings precisely, the rest from matching facade types of the period |
| The map of 1899 does not fit today's coordinates exactly | Align it with surviving buildings such as the cathedral and St. Laurenzen and measure the deviation |
| The whole city is too heavy for phones | Load it in tiles, simplify distant buildings |
| Brand logos in the current game | Clarify before extending the game, see O-03 in the requirements |
