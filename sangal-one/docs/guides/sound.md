# Add a recording

1. Add the original to the [source list](../assets/sources/ambient-sounds.md) with author and licence: only CC0, public domain, CC BY or own.
2. Add a line in `tools/cut_sounds.py` and run `python3 -I tools/cut_sounds.py FOLDER` (FOLDER holds the originals).
3. Add an entry in `recordings` of `src/content/2027/sounds.json`:

```json
"churchyard": { "files": ["churchyard"], "gain": 0.08, "places": [[85, 88]], "range": 60 }
```

| Value | Meaning |
|---|---|
| `files` | Names without `.mp3` in `public/assets/sounds/2027/` |
| `gain` | 0 to 1, how loud it is next to the place |
| `places` | `[x, z]` of the game, the closest one counts |
| `range` | Metres until it is silent |

4. A CC BY recording also needs its author in `src/content/2027/credits.json` and a row in [QUELLEN.md](../assets/sources/QUELLEN.md).
5. Check: `tools/node.sh npm run check`, then walk to the place.

Music from a place is an entry in `music` (`from`: `door` is muffled, `loudspeaker` is in the open; `station` counts the radio stations from 1). The church organ is `organ`: `place` of the church, `portal` and `range`. The murmur (`murmur`) follows the figures, it has no places.

The places of `terrace` are the bars and restaurants with outdoor tables; glasses clink there too. The gardens of `beer-gardens.json` are added to them by the program, do not list them twice.

Cars, bus, train and steps are not places. Their names are used by the program, only their files and `gain` can be changed.
