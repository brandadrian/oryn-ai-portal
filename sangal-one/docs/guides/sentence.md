# Add a sentence

One new sentence for somebody in the city. It is content, no program code.

## Where it belongs

| Who says it, and when | File | Path | Value |
|---|---|---|---|
| Passers-by anywhere, to a car that honks | `src/content/2027/people.json` | `["dialect"]` | the sentence |
| Passers-by near one place | `src/content/2027/people.json` | `["localLines"]` | new place, see example 2 |
| The player's figure: hit, grumbling, greeting | `src/content/2027/talk.json` | `["hero", "ouch"]`, `["hero", "grumble"]`, `["hero", "hello"]` | the sentence |
| Wurst-Trudi: sold, sold without mustard, out of breath | `src/content/2027/mustard.json` | `["lines", "sold"]`, `["lines", "praise"]`, `["lines", "exhausted"]` | the sentence |

| The loading screen | `src/content/2027/loading.json` | `["sayings"]` | the sentence, never spoken |

The lines at Espenmoos are not part of this guide: a test demands a recording for each of them, so the voice comes first.

## Rules

- The sentence comes from the specification, letter for letter, with its punctuation.
- The same sentence exists only once in a list.
- A place has `x` and `z` in metres of the game and a `radius` in metres above 0.

## Examples

1. Passers-by say «Jo hoi, au do?» to a car that honks:

```json
{ "file": "src/content/2027/people.json", "path": ["dialect"], "add": "Jo hoi, au do?" }
```

2. Near the kiosk at `x` 120, `z` -40, within 60 metres, passers-by say «Hesch Münz?»:

```json
{
  "file": "src/content/2027/people.json",
  "path": ["localLines"],
  "add": { "x": 120, "z": -40, "radius": 60, "lines": ["Hesch Münz?"] }
}
```

3. Wurst-Trudi says «Guete!» after a sale:

```json
{ "file": "src/content/2027/mustard.json", "path": ["lines", "sold"], "add": "Guete!" }
```

## Check

`tools/node.sh npm run check` names the file, the entry and the reason if something is wrong. Without a recording the sentence is only shown as text. A voice is added afterwards, by Claude: one line in the table of `tools/build_voices.py`, written the way it is spoken.

## Specification

Adrian and Claude write it, for example `docs/guides/examples/sentence.md`. It names who speaks, when, and the sentence word for word.
