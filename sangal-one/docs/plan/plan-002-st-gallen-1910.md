# Plan 002: St. Gallen 1910

Status: **Draft**, starts after [Plan 001](plan-001-st-gallen-2027.md).

Requirements: [Software Requirements Specification](../software-requirements-specification.md). Architecture: [Software Architecture Specification](../software-architecture-specification.md).

## Goal

The same area in the heyday of the embroidery industry. The player switches between 2027 and 1910 on the spot and sees what has changed.

## Why 1910

- **History:** Around 1910, embroidery was the largest export industry in Switzerland with 18 % of all exports ([Historical Dictionary of Switzerland](https://hls-dhs-dss.ch/de/articles/013963/2012-03-23/)).
- **Photos:** The best views of the city centre on Wikimedia Commons are from around 1910, including Marktplatz, Hotel Hecht and the embroidery exchange.

Dated photos of St. Gallen on Wikimedia Commons, without the outer districts and bridge construction:

| Years | Photos |
|---|---:|
| 1890 to 1894 | 8 |
| 1895 to 1899 | 2 |
| 1900 to 1904 | 12 |
| 1905 to 1909 | 8 |
| **1910 to 1914** | **14** |

Photos with a date range are counted under their first year. There are more photos after 1915, but many of them are aerial views of the 1920s, after the heyday.
Photos from 1900 to 1914 are used as references for 1910 if the building did not change in between.

## Sources

Checked on 1 January 2027. Nothing is downloaded before approval.

### Maps

| Source | Used for | Licence | Assessment |
|---|---|---|---|
| [City map of St. Gallen 1899](https://commons.wikimedia.org/wiki/File:Stadtplan_StGallen1899.jpg), 1:4000, 9999 x 7977 pixels ([e-rara](https://doi.org/10.3931/e-rara-34934)) | Layout. Private buildings are printed in red and public ones in brown, with street names and contour lines | CC0 | **Main source** |
| City map 1911, Zollikofer (ETH, e-rara) | Almost exactly the chosen year | Not yet clarified | **Check first**, would be better than 1899 |
| Siegfried Map sheet 79 St. Gallen, editions 1901 and 1917 ([swisstopo](https://map.geo.admin.ch/?layers=ch.swisstopo.hiks-siegfried)) | Surroundings and railway lines | swisstopo, free with attribution | Supplement |
| [City map around 1860](https://commons.wikimedia.org/wiki/File:UebersichtsplanStGallen.jpg) | Earlier state for comparison | CC0 | Supplement |

### Photos

| Image | Shows | Licence |
|---|---|---|
| [Wehrli 12831](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12831-B.tif), around 1910 | Marktplatz | Public domain |
| [Wehrli 12833](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12833-B.tif), 1910 | Marktplatz and Hotel Hecht | Public domain |
| [Wehrli 12832](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12832-B.tif), 1910 | Hechtplatz and Magnus church | Public domain |
| [Wehrli 12592](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-12592-B.tif), 1906 | Spisergasse | Public domain |
| [Bankverein](https://commons.wikimedia.org/wiki/File:Schweizerischer_Bankverein_Sankt_Gallen.jpg), 1910s | Unionbank with the embroidery exchange | Public domain |
| [StadtASG B 2278](https://commons.wikimedia.org/wiki/File:StadtASG_B_2278.tif), 1894 to 1905 | Marktgasse from the tower of St. Laurenzen | CC BY-SA 4.0 |
| [Balloon photo by Eduard Spelterini](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-32028-A.tiff), undated | Old town from above, for roofs and courtyards | Public domain |

Gaps: interiors of embroidery workshops, clothing and the tram. Possible sources are the cantonal archive (Staatsarchiv), the Textile Museum and the ETH image archive, with rights to be checked per image.

## Approach

- A building from 2027 is reused if its footprint matches the old map well and it already existed in 1910. All other buildings are created from the old map.
- Changes between the map and 1910 are added based on photos.
- The terrain comes from 2027, larger changes are made by hand.
- Traffic consists of horse-drawn carts, tram and a few automobiles. The mood is gaslight, coal smoke and muted colours.
- The change of era is drawn across the screen like a thread.
- Reconstructions are approximations and are labelled as such in the game.

## Sample first

Marktplatz and Bohl in 1910 (stage 2). Stages 3 and 4 start after Adrian has confirmed the look. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

## Stages

The last column is a recommendation, explained in the [plan overview](README.md#which-claude-model-for-which-work).

| # | Stage | Requirements | Done when | Claude model |
|---:|---|---|---|---|
| 1 | **Collect material:** clarify the map of 1911, download maps and photos, close the gaps with the archives | NFR-005 | Main map chosen, sources recorded, gaps named | Sonnet: research and recording sources |
| 2 | **Test area:** Marktplatz and Bohl in 1910, with switching between the eras | FR-011, FR-015, NFR-006 | Adrian assesses whether 1910 is credible | Opus: two eras in one game |
| 3 | **Whole area:** buildings from the old map, key buildings based on photos | FR-010 (1910), FR-012, FR-004 | The whole area is playable in both eras | Sonnet for houses with the kit, Opus for aligning the old map and for key buildings |
| 4 | **Life and embroidery:** pedestrians, carts, tram, place information, embroidery workshop, deliveries such as a pattern for the embroidery exchange | FR-017 to FR-020, FR-022 to FR-024, NFR-001 to NFR-004, NFR-008 | All "Shall" requirements are met in both eras | Sonnet for texts, place information and deliveries, Opus for tram and carts |

The camera, driving feel and mission logic come from plan-001. The car radio only exists in 2027. NFR-007 applies to every stage.

## Risks

| Risk | Response |
|---|---|
| Too few photos of the city centre | Build a few important buildings precisely, the rest from matching facade types of the period |
| The old map does not fit today's coordinates exactly | Align it with surviving buildings such as the cathedral and St. Laurenzen and measure the deviation |
