// Lädt die Stadtdaten und danach die Spielskripte in fester Reihenfolge.
// Die Skripte sind klassische Skripte und teilen sich den globalen Gültigkeitsbereich.
const SCRIPTS=[
 "js/world/renderer.js",
 "js/world/terrain.js",
 "js/world/parts.js",
 "js/world/facades.js",
 "js/world/trees.js",
 "js/world/city.js",
 "js/world/landmarks.js",
 "js/world/street.js",
 "js/world/people.js",
 "js/game/player.js",
 "js/game/pedestrians.js",
 "js/game/vehicles.js",
 "js/game/traffic.js",
 "js/game/bus-data.js",
 "js/game/bus-rides.js",
 "js/game/reactions.js",
 "js/game/sound.js",
 "js/game/radio.js",
 "js/game/camera.js",
 "js/game/travel.js",
 "js/game/citymap.js",
 "js/game/guide.js",
 "js/game/info.js",
 "js/game/input.js",
 "js/game/quality.js",
 "js/game/loop.js"
]
// Echte Stadt aus vermessenen Daten: Vorschau mit ?stadt=echt
let data,trees,measured=null
const REAL=/[?&]stadt=echt\b/.test(location.search)
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/world/city.js"),2,"js/world/houses.js","js/world/houses-east.js","js/world/houses-west.js","js/world/market-houses.js","js/world/measured.js","js/world/abbey.js","js/world/market.js","js/world/oldtown-details.js")
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/world/people.js"),0,"js/world/merge.js","js/world/districts.js","js/world/district-build.js","js/world/deck-data.js","js/world/decks.js","js/world/water.js","js/districts/south.js","js/districts/muehlegg.js","js/districts/station.js","js/districts/centre.js","js/districts/stadium.js","js/districts/places.js","js/districts/churches.js","js/districts/lounge.js","js/districts/espenmoos.js")
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/game/reactions.js")+1,0,"js/game/district-life.js")
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/game/info.js")+1,0,"js/game/place-info.js")
const load=(u,as)=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status+' '+u);return r[as]()})
async function footprintGrid(blob){let i=await createImageBitmap(blob),c=document.createElement('canvas');c.width=i.width;c.height=i.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0)
let d=g.getImageData(0,0,i.width,i.height).data,grid=new Uint8Array(i.width*i.height);for(let k=0;k<grid.length;k++)grid[k]=d[k*4]>127;return {grid,w:i.width,h:i.height}}
Promise.all([load('data/city.json','json'),...REAL?[load('data/2027/city.json','json'),load('data/2027/houses.json','json'),load('data/2027/terrain.bin','arrayBuffer'),load('data/2027/buildings.bin','arrayBuffer'),load('data/2027/footprints.png','blob').then(footprintGrid),load('data/2027/tiles/index.json','json'),load('data/2027/tiles/far.bin','arrayBuffer'),load('data/2027/shop-kinds.json','json')]:[]]).then(([j,city,names,terrain,shapes,foot,index,far,kinds])=>{
data=j.buildings_roads;trees=j.trees
if(REAL){names.kinds={...kinds,...names.kinds};measured={...city,names,terrain:new Float32Array(terrain),shapes:new Int16Array(shapes),foot,index,far:new Int16Array(far)};for(let k of ['geoSource','geoCredit'])document.getElementById(k).hidden=false}
for(const src of SCRIPTS){const s=document.createElement('script');s.src=src;s.async=false;document.body.append(s)}
}).catch(e=>{document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:40% 0 auto;text-align:center">Stadtdaten konnten nicht geladen werden ('+e.message+'). Bitte über einen Webserver öffnen, nicht als Datei.</p>')})
