# Plants and animals of an area

All entries are in `src/content/2027/dreiweieren.json`, no program code is needed.

| To add | Entry |
|---|---|
| A look of trees | `treeKinds`: round or hanging crown, colour of leaves and trunk, radius by the height of the tree, free trunk in metres |
| An area | `areas`: middle, radius, tree looks, thickets, reeds, lilies, ducks |
| Bushes, reeds | `from` and `to` on the shore. They follow the shore between both places. Leave bathing spots free (`bathing.spots` in `south.json`) |
| Water lilies | `lilies`: middle, radius and count on a pond |
| Ducks | `animals`: count, middle and radius on a pond |

Only measured trees nearer to the water than `shoreReach` get these looks. All others stay as in the rest of the city.

Where the measured outline of a pond is too simple, `bentShores` in `waters.json` replaces the stretch between two places on the shore.

Grass and flowers of the meadows are set for the whole city in `src/content/2027/grass.json`.

Ducks are the only animal so far; another animal needs a figure in `src/world/nature/`.

Diving boards, walls and decks in the water, ropes with floats, slides and playgrounds are entries under `ponds` in `src/content/2027/south.json`.
