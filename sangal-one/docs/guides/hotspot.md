# Add a hotspot

One new place in the list of hotspots, to which the player jumps. It also appears on the large map and in the search. It is content, no program code.

## Where it belongs

File `src/content/2027/hotspots.json`, path `["groups", NUMBER, "places"]`.

| NUMBER | Group |
|---:|---|
| 0 | Altstadt |
| 1 | Aussicht und Grün |
| 2 | Kultur |
| 3 | Stadtleben |

## Fields

| Field | Value |
|---|---|
| `name` | Name of the place, not used by another hotspot |
| `hint` | Two to five words that say what is there |
| `x`, `z` | Where the player stands after the jump, in metres of the game |
| `lookX`, `lookZ` | The place the player looks at |
| `searchWords` | Other names in small letters without umlauts and commas. Leave the field out if the specification names none |

## Example

Specification: hotspot «Kiosk» in the group Altstadt, hint «Zeitungen und Kafi», player at 120 / -40, looks at 131 / -52, also found as «zeitig» and «kafi».

```json
{
  "file": "src/content/2027/hotspots.json",
  "path": ["groups", 0, "places"],
  "add": {
    "name": "Kiosk",
    "hint": "Zeitungen und Kafi",
    "x": 120,
    "z": -40,
    "lookX": 131,
    "lookZ": -52,
    "searchWords": "zeitig kafi"
  }
}
```

## Check

`tools/node.sh npm run check`, then `tools/test.sh hotspots "NAME"`. The second one jumps there on PC and phone, and fails if the player stands inside something. Whether the view is good, Claude checks with a picture.
