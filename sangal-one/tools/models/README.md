# Models (FR-089)

A model is a shape (`.glb`) made by a script in this folder. A look is a shape with one picture (`.webp`).
Both are named in `src/content/<year>/models.json` and lie below `public/assets/models/<year>/`.

```json
{
  "models": [{ "id": "man", "file": "assets/models/2027/people/man.glb" }],
  "looks": [{ "id": "bus-post", "model": "bus-post", "picture": "assets/models/2027/bus/post.webp" }]
}
```

A new look of a known shape is a picture and one line in `looks`. The build checks that every file exists.

## Rules for shapes

| Topic | Rule |
|---|---|
| Units | Metres, real size |
| Origin | On the ground, in the middle of the model |
| Front in the exported file | People face +Z. Vehicles face -Z, like the bodies of the game |
| Front in Blender (export with «Y up», the default) | People face -Y, vehicles face +Y |
| Materials | None in the file. The game puts the picture of the look on every mesh |
| Glass | Name of the mesh starts with `glass`: the game makes it see-through |
| Parts that move | Own objects with clear names, for example `wheel-front-left`, `door-1-a`. The code that moves them finds them with `getObjectByName` |
| Picture | Square `.webp`, at most 2048 px. The quality level scales it down (`modelPicture` in `src/app/quality/levels.ts`) |

## Use in the game

```ts
import { gameModels } from '../core/game-models'; // in a part below src/app/parts/

const model = await gameModels().create('bus-post'); // null: keep the former shape
if (model) group.add(model);
```

Call it only when the model is needed, never during the start.

## Scripts

Blender as a Python package, no window needed: `pip install bpy==5.3.1 numpy pillow` with Python 3.13.
Each kind has its own script. `build_people.py` describes its call at the top.

## People

Their pictures are painted in fixed reference colours. A second, small picture (`parts` in `models.json`) says which part every place belongs to: skin, hair, top, second colour (stripes, shirt below a jacket), trousers or skirt, shoes. The game gives each person own colours for these parts (`src/domain/people/near-colours.ts`) and draws all people with the same look in one call (`src/world/people/near-batch.ts`). A new piece of clothing is a line in `PICTURES` of the script and an entry in `models.json`.

## Buses (FR-087)

`buses.py` makes one GLB per bus or part of a bus in `bus/` (`man`, `post`, `hess-front`, `hess-mid`, `hess-tail`, `hess-end`), `bus_pictures.py` their pictures, both after `bus_layout.py`. Every surface takes its colour from the picture. The names of the parts are used by `src/world/vehicles/bus-model.ts`, which also gives glass, lacquer and lamps their own materials.

## Sample car (FR-122)

`car.py` makes `car/hatch.glb` and its picture. The meshes named `paint` take the colour of the car, all others the picture; `src/world/vehicles/car-model.ts` uses the names. The number plates are added by the game. For now only the own car uses it.
