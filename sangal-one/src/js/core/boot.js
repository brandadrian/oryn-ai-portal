// Lädt die Stadtdaten und danach die Spielskripte in fester Reihenfolge.
// Die Skripte sind klassische Skripte und teilen sich den globalen Gültigkeitsbereich.
const SCRIPTS=[
 "js/core/quality/levels.js",
 "js/core/renderer.js",
 "js/city/terrain.js",
 "js/core/parts.js",
 "js/city/facades.js",
 "js/city/trees.js",
 "js/city/city.js",
 "js/city/old-town/landmarks.js",
 "js/city/street.js",
 "js/people/people.js",
 "js/people/player.js",
 "js/people/pedestrians.js",
 "js/traffic/vehicles.js",
 "js/traffic/traffic.js",
 "js/traffic/bus-data.js",
 "js/traffic/bus-rides.js",
 "js/people/reactions.js",
 "js/audio/sound.js",
 "js/audio/radio.js",
 "js/ui/camera.js",
 "js/ui/travel.js",
 "js/ui/citymap.js",
 "js/ui/guide.js",
 "js/ui/info.js",
 "js/ui/input.js",
 "js/core/quality/quality.js",
 "js/core/loop.js"
]
// Echte Stadt aus vermessenen Daten: Vorschau mit ?stadt=echt
let data,trees,measured=null
const REAL=/[?&]stadt=echt\b/.test(location.search)
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/city/city.js"),2,"js/city/old-town/houses.js","js/city/old-town/houses-east.js","js/city/old-town/houses-west.js","js/city/old-town/market-houses.js","js/city/measured.js","js/city/old-town/abbey.js","js/city/old-town/market.js","js/city/old-town/oldtown-details.js")
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/people/people.js"),0,"js/core/merge.js","js/city/districts.js","js/city/district-build.js","js/city/deck-data.js","js/city/decks.js","js/city/water.js","js/city/places/south.js","js/city/places/muehlegg.js","js/city/places/station.js","js/city/places/centre.js","js/city/places/stadium.js","js/city/places/places.js","js/city/places/churches.js","js/city/places/lounge.js","js/city/places/espenmoos.js")
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/people/reactions.js")+1,0,"js/traffic/district-life.js")
if(REAL)SCRIPTS.splice(SCRIPTS.indexOf("js/ui/info.js")+1,0,"js/ui/place-info.js")
const load=(u,as)=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status+' '+u);return r[as]()})
async function footprintGrid(blob){let i=await createImageBitmap(blob),c=document.createElement('canvas');c.width=i.width;c.height=i.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0)
let d=g.getImageData(0,0,i.width,i.height).data,grid=new Uint8Array(i.width*i.height);for(let k=0;k<grid.length;k++)grid[k]=d[k*4]>127;return {grid,w:i.width,h:i.height}}
Promise.all([load('data/city.json','json'),...REAL?[load('data/2027/city.json','json'),load('data/2027/houses.json','json'),load('data/2027/terrain.bin','arrayBuffer'),load('data/2027/buildings.bin','arrayBuffer'),load('data/2027/footprints.png','blob').then(footprintGrid),load('data/2027/tiles/index.json','json'),load('data/2027/tiles/far.bin','arrayBuffer'),load('data/2027/shop-kinds.json','json')]:[]]).then(([j,city,names,terrain,shapes,foot,index,far,kinds])=>{
data=j.buildings_roads;trees=j.trees
if(REAL){names.kinds={...kinds,...names.kinds};measured={...city,names,terrain:new Float32Array(terrain),shapes:new Int16Array(shapes),foot,index,far:new Int16Array(far)};for(let k of ['geoSource','geoCredit'])document.getElementById(k).hidden=false}
for(const src of SCRIPTS){const s=document.createElement('script');s.src=src;s.async=false;document.body.append(s)}
}).catch(e=>{document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:40% 0 auto;text-align:center">Stadtdaten konnten nicht geladen werden ('+e.message+'). Bitte über einen Webserver öffnen, nicht als Datei.</p>')})
