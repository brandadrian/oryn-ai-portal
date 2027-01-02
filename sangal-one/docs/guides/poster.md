# Add a poster or a place for posters

Posters hang on round columns, in panels at the stops and in shop windows, anywhere in the city. All of it is content, no program code.

## Where it belongs

| What | File | Path | Value |
|---|---|---|---|
| A poster | `src/content/2027/posters.json` | `["posters"]` | `id`, `title`, `lines`, `background`, `ink`, `shapes` |
| A round column | `src/content/2027/posters.json` | `["columns"]` | `at` with metres east and south, and three poster ids |
| A panel at a stop | `src/content/2027/posters.json` | `["panels"]` | `at` with metres east, south and the direction in radians, and two poster ids: front and back |
| A poster in the shop windows | `src/content/2027/posters.json` | `["shopWindows"]` | the poster id. The game spreads the posters of this list over the windows of ordinary shops |

**Another text:** change `title` or `lines` of the poster. It changes everywhere the poster hangs.

## Rules

- Every poster is invented. The name of a real shop or brand may appear as text. Its advertisement, picture or logo is never copied.
- The title has at most 16 letters, each of the two lines at most 30.
- The sheet is 300 wide and 430 high. The title is at the top down to 75, the lines are between 360 and 415. The picture goes in between.
- `shapes` are painted one over the other, the last one is on top. `path` is an outline as in the `d` of an SVG path and is filled with `color`.
- Keep columns and panels off tracks, roads and doors.

## Examples

1. A poster with a red sun:

```json
{
  "file": "src/content/2027/posters.json",
  "path": ["posters"],
  "add": {
    "id": "summer",
    "title": "SOMMER",
    "lines": ["Uf em Rosenberg"],
    "background": "#fff1c9",
    "ink": "#5a2418",
    "shapes": [{ "path": "M80 210A70 70 0 1 0 220 210A70 70 0 1 0 80 210Z", "color": "#d8402b" }]
  }
}
```

2. A column that shows it:

```json
{
  "file": "src/content/2027/posters.json",
  "path": ["columns"],
  "add": { "at": [-64, -185], "posters": ["summer", "spitze", "bratwurst"] }
}
```

## Check

`tools/node.sh npm run check` names the entry and the reason if a poster is unknown, a text is too long or a colour is wrong. Then look at the poster in the game.
