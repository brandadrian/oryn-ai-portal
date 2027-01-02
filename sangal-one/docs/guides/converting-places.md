# Converting a place to the building kit

For everybody who turns a former script of a place into TypeScript. The kit is in `src/world/building-kit/` and `src/world/rendering/`. This page disappears together with `src/legacy/`, the guide for new places replaces it ([plan-005](../plan/plan-005-code-structure.md)).

## Old call and new call

A place is a function `drawX(tools: PlaceTools, batch: CityBatch, content)`. It gets `tools` from `placeTools()` in `src/legacy/city/place-tools.js`; call that inside `setup()` or later. Landmark callbacks now get the batch as third argument: `landmark(key, (tile, group, batch) => …)`. In old-town `setup()` code use `game.batch`.

**Heights:** only boxes (`batch.box`, `addCopy`) are lifted onto the ground automatically. In tile landmarks, parts and faces need the real height, so use `tools.groundAt(x, z)` as the `base` of a wall.

| Old | New |
|---|---|
| `box(x,y,z,w,h,d,color,turn,geo)` | `batch.box([x,y,z],[w,h,d],color,turn,body)` |
| `quad(m,a,b,c,d,w,h)` / `tri(m,a,b,c,uvs)` | `batch.quad(m,[a,b,c,d],w,h)` / `batch.triangle(m,[a,b,c],uvs)` |
| `fill(outline,y,m)` | `batch.area(m,outline,y)` |
| `put(kind,x,y,z,turn,w,h,d,color,tilt)` | `batch.part(kind,[x,y,z],[w,h,d],turn,color)`, or `[turn,tilt]` instead of `turn` |
| `game.groups.get(m)` / `game.batches` | `batch.trianglesOf(m)` (creates the entry if missing) / `batch.boxes` |
| `mat(map,color)` / `placed(map,color)` | `createSurface` / `createPlacedSurface` (`rendering/materials`) |
| `mesh(geo,m,x,y,z,parent)` | `addMesh(parent,geo,m,[x,y,z])` (`rendering/meshes`) |
| `tex(w,h,fn)` | `paintTexture(w,h,fn)` (`rendering/canvas-texture`) |
| `picture(name)` | `tools.loadPicture(name)` |
| `rand` / `dice(id)` | `tools.random` / `createRandomFor(id)` (`shared/random`) |
| `stone, abbeyPaving, grass, street, roof` | `tools.surfaces.paving, .abbeyPaving, .grass, .street, .roof` |
| `slat, ball, cone, leafGeo, cube` | `tools.shapes.cylinder, .ball, .cone, .leaf, .cube` |
| `plaster, stoneWall, churchWall, whiteWall, painted` | `tools.kit.materials.` + same name |
| `paneMat, flatColor, shopGlasses` | `tools.kit.materials.pane, .plain, .shopWindows` |
| `plasterTex(grain,joints)` | `tools.kit.plasters.get(grain,hasJoints)` |
| `signMat(text,color,textColor)` | `tools.kit.signs.get(…)` |
| `motif(…)` / `motif[key] = m` | `tools.kit.motifs.get(…)` / `.add(name,ground,ink,m)` |
| `KIT` | `tools.kit.parts` |
| `partGeo, roofGeo` | `createBoxes, createOrielRoof` (`part-shapes`) |
| `archShape(w,h)` / `archShape(w,h,path)` | `createArch(w,h)` / `createArchHole(w,h)` (`part-shapes`) |
| `churchWindow(x,y,z,turn,w,h)` | `drawChurchWindow(batch,[x,y,z],turn,[w,h])` |
| `wandRahmen(x,z,u,v,b,e)` | `new WallFrame(batch,{from:{x,z},to:{x:u,z:v},base:b,eave:e})` |
| `f.l, f.H, f.rot, f.b` | `frame.length, .height, .turn, .base` |
| `f.pt(m,y,d)` | `frame.at(m,y,d)` |
| `f.add(kind,m,y,d,w,h,t,color,tilt)` | `frame.part(kind,[m,y,d],[w,h,t],color,tilt)` |
| `f.flaeche(m,L,R,y0,y1,d,w,h)` | `frame.face(m,[L,R],[y0,y1],d,[w,h])` |
| awning as four points | `frame.slope(m,[L,R],[bottom,out],[top,out])` |
| `addBox(frame,along,y,out,w,h,d,color)` | `frame.block([along,y,out],[w,h,d],color)` |
| `f.schild(t,c,m,y,h,d,font,bg,max)` in `market.js` | `new LetterSheet()`, then `sheet.draw(frame,{text,color,font,board},[m,y,d],h,max)` |
| `tafel.add(key,w,draw)` + `zeichen(f,s,m,y,w,h,d)` | `sheet.add(key,w,paint).area` + `drawWallPicture(frame,{material:sheet.material,area},[m,y,d],[w,h])` |
| `createSignSheet(w,h)` / `sheet.add(key,w,h,draw)` | `new SignSheet(w,h)` / `sheet.add(key,[w,h],paint)`; `addText({…})` is unchanged |
| `texturedQuad(m,corners,area)` | `drawPicture(batch,{material,area},corners)` |
| `wallPicture(frame,m,area,along,y,w,h,out)` | `drawWallPicture(frame,{material,area},[along,y,out],[w,h])` |
| `shopFronts.build(frame,front,sheet,isMain)` | `tools.shopFronts.draw(frame,front,sheet,isMain)` |
| `facade(x,z,u,v,eave,dir,style,side,key,may)` | `drawFacade(tools.kit,batch,wall: FacadeWall,style: HouseStyle)` |
| `houseStyle(id,plain)` | `createHouseStyle(id,isPlain,tools.kit.materials)` |
| `HOUSES` entry in code | JSON with the schema `streetHouses`, read by `readHouseLook(house)` |
| `new Werk(x,y,z,turn)` | `new BodyCollector(createBodyShapes(),[x,y,z],turn)`; create the shapes once |
| `w.at` / `w.put(shape,color,x,y,z,w,h,d,ry,rx,rz)` | `.moveTo([x,y,z],turn,scale)` / `.add(shape,color,[x,y,z],{size,turn,pitch,roll})` |
| `w.form(g,c,m)` / `w.glied` / `w.dreh` | `.addWith` / `.limb` / `.lathe(profile,sides,color,at,{size,turn})` |
| saving and restoring `w.M` | `.within(at,pose,() => …)` |
| `w.ring(ro,ri,y,h,c,n)` / `w.fertig(parent,m)` | `.ring(ro,ri,[y,h],c,n)` / `.addTo(parent,tools.kit.materials.painted)` |
| `kugel, stab, rund, acht, kegel, wuerfel` | `'ball','post','column','octagon','cone','cube'` |
| `w.figur(x,y,z,h,c,{kleid,arme,dreh})` | `addStoneFigure(w,[x,y,z],{height,color,hasRobe,hands,turn})` |
| `collisions.push([x,z,r])` | `tools.addObstacle({x,z},r)` |
| `DETAIL.big` / `game.ground` | `tools.hasLargePictures` / `tools.groundAt` |

**Changed names in house styles:** `w,h` → `windowWidth,windowHeight`; `hood,shop,band,mural,spire,attic` → `hasHoods,hasShop,hasBands,hasMural,hasSpire,hasAttic`; `own` → `isOwn`. Oriels: `W,wins` → `width,windows`; roofs `walm,glocke,balkon,flach` → `hip,bell,balcony,flat`. `formerHouses(streetFile)` in `houses.js` turns a new street file back into the old format, for streets converted step by step.

**Important:** keep the order of all calls to `tools.random`, and of everything that paints with it (`plasters.get`, `mural`, `addGrain`). Otherwise the whole city changes.

## Complete small example
It is a real, passing test that can be copied: `tests/unit/example-place.test.ts`. It has three parts.

```ts
// src/content/schemas/kiosk.ts, then register it in schemas/index.ts
const metres = z.number().positive('must be a length in metres above 0');
export const kiosk = z.strictObject({
  source: text, at: z.strictObject({ x: z.number(), z: z.number() }),
  width: metres, height: metres, color, awning: color,
});
export type KioskContent = z.infer<typeof kiosk>;

// src/content/2027/kiosk.json, then register it in years/2027/index.ts and years/city-year.ts
{ "source": "Invented", "at": { "x": 10, "z": 20 }, "width": 4, "height": 2.6, "color": "#3c5a48", "awning": "#b04030" }

// src/world/places/kiosk.ts
const DEPTH_M = 2;
export function drawKiosk(tools: PlaceTools, batch: CityBatch, { at, width, height, ...look }: KioskContent): void {
  // Boxes are lifted onto the ground later, parts and faces need the real height
  const ground = tools.groundAt(at.x, at.z);
  batch.box([at.x, height / 2, at.z], [width, height, DEPTH_M], colorNumber(look.color));
  const front = new WallFrame(batch, {
    from: { x: at.x - width / 2, z: at.z + DEPTH_M / 2 },
    to: { x: at.x + width / 2, z: at.z + DEPTH_M / 2 },
    base: ground, eave: ground + height,
  });
  front.part('pane', [0, 1.5, 0.02], [width - 0.6, 1.1, 1]);
  front.block([0, 0.9, 0.3], [width, 0.06, 0.3], '#d8d0c0');
  front.slope(tools.kit.awning(colorNumber(look.awning)), [-width / 2, width / 2], [2.1, 1], [2.5, 0]);
  tools.addObstacle(at, width / 2);
}

// Former file, now only an adapter
landmark('1,3', (tile, group, batch) => drawKiosk(placeTools(), batch, content.kiosk));
```

**Content for a small model:** there is one file per kind. `old-town-shops.json` holds signs by `building:wall` and the invented trades; `spisergasse.json` holds the houses of one street. A mistake is reported with its path and a plain sentence, for example `houses.123.axis: must be a length in metres above 0`.
