# plan-019 Banks, Tibits and Neumarkt closer to reality

Requirement: [FR-119](../software-requirements-specification.md#proposed-fr-119), confirmed by Adrian on 2 January 2027.

| # | Stage | Model | Status |
|---:|---|---|---|
| 1 | Sample: the Tibits house at Bahnhofplatz 1a | Sonnet | Built, waits for pictures and Adrian |
| 2 | Kantonalbank headquarters and the name at the branch in Multergasse | Opus | Waits until Adrian has chosen |
| 3 | Raiffeisen houses at the Red Square | Sonnet | Waits until Adrian has chosen |
| 4 | Neumarkt 1 to 5 | Opus | Waits until Adrian has chosen |

## Stage 1

Compared with the photo [«Bahnhofplatz 1a (Südostbahn) in St. Gallen (2026)»](https://commons.wikimedia.org/wiki/File:Bahnhofplatz_1a_(S%C3%BCdostbahn)_in_St._Gallen_(2026).jpg) on Wikimedia Commons, only as a reference.

Built from measured walls and roof of the survey, with the fronts laid onto them (`world/places/station/corner-house.ts`, content `cornerHouse` in `content/2027/station.json`): round corner with dome, round windows, lettering «Schweizerische Südostbahn», entrance with three plain reliefs, tall windows with carved diamonds, dormers, awnings and «tibits» as text.

Left out: terrace with umbrellas and trees (street furniture).

### Test result

| Check | Result |
|---|---|
| `npm run check` in the cloud (types, lint, format, layers, 824 unit tests, build) | Passed |
| Comparison pictures and browser tests | Not run yet, they need the Linux PC or the Mac |
