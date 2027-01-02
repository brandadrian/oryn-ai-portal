# Plants and animals of an area

All entries are in `src/content/2027/dreiweieren.json`, no program code is needed.

| To add | Entry |
|---|---|
| A look of trees | `treeKinds`: colour of leaves and trunk, width and height as a factor of the measured tree |
| An area | `areas`: middle, radius, tree looks, bushes, reeds, ducks, meadow |
| Bushes, reeds | A place `[x, z]` in `bushes.at` or `reeds` |
| Ducks | `animals`: count, middle and radius on a pond |

Ducks are the only animal so far; another animal needs a figure in `src/world/nature/`.
