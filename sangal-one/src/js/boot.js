// Lädt die Stadtdaten und danach die Spielskripte in fester Reihenfolge.
// Die Skripte sind klassische Skripte und teilen sich den globalen Gültigkeitsbereich.
const SCRIPTS=[
 "js/world/renderer.js",
 "js/world/facades.js",
 "js/world/city.js",
 "js/world/landmarks.js",
 "js/world/people.js",
 "js/game/player.js",
 "js/game/pedestrians.js",
 "js/game/camera.js",
 "js/game/travel.js",
 "js/game/shops.js",
 "js/game/guide.js",
 "js/game/input.js",
 "js/game/loop.js"
]
let data,trees
fetch('data/city.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{
data=j.buildings_roads;trees=j.trees
for(const src of SCRIPTS){const s=document.createElement('script');s.src=src;s.async=false;document.body.append(s)}
}).catch(e=>{document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:40% 0 auto;text-align:center">Stadtdaten konnten nicht geladen werden ('+e.message+'). Bitte über einen Webserver öffnen, nicht als Datei.</p>')})
