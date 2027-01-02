// SANGAL ONE · Quartiere rund um die Altstadt: Kacheln laden, Höhe, Hindernisse und Strassennamen
// Dateiformat und Ablauf: docs/architecture/districts.md. Die Altstadt selbst bleibt in measured.js
const districts=measured&&measured.index?{...measured.index,far:measured.far,farGrid:measured.index.far,tiles:new Map,known:new Map(measured.index.tiles.map(([i,j,n])=>[i+','+j,n]))}:null
const SMALL_SCREEN=document.documentElement.classList.contains('touch')
// Abstände in Metern: laden, wieder vergessen, feine Fassaden zeigen und wegräumen, Bäume und Hindernisse
const VIEW=SMALL_SCREEN?{load:330,drop:520,fine:50,rough:100,tree:60,solid:60}:{load:470,drop:700,fine:85,rough:150,tree:130,solid:60}
if(districts)measured.districtsReady=true
// Die Altstadt wird ausgeblendet, sobald sie weit weg ist
const coreParts=districts?S.children.filter(o=>(o.isMesh||o.isGroup)&&o!==sky&&o!==floor):[];let coreShown=true
const coreSolids=collisions.length
function tileKey(X,Z){let [x0,z0]=districts.origin,s=districts.tile;return Math.floor((X-x0)/s)+','+Math.floor((Z-z0)/s)}
function inCore(X,Z){return X>=-345&&X<=225&&Z>=-415&&Z<=254}
// Abstand zum Rand einer Kachel, innen 0
function tileDistance(t,X,Z){let h=districts.tile/2;return hypot(Math.max(0,Math.abs(X-t.cx)-h),Math.max(0,Math.abs(Z-t.cz)-h))}
function tileHeight(t,X,Z){let {step,n}=districts,i=Math.min(Math.max((X-t.x0)/step,0),n-1.001),j=Math.min(Math.max((Z-t.z0)/step,0),n-1.001),a=Math.floor(i),b=Math.floor(j),u=i-a,v=j-b,k=b*n+a,h=t.ground
return (u+v<=1?h[k]+(h[k+1]-h[k])*u+(h[k+n]-h[k])*v:h[k+n+1]+(h[k+n]-h[k+n+1])*(1-u)+(h[k+1]-h[k+n+1])*(1-v))/100}
function districtGround(X,Z){if(!districts||inCore(X,Z))return null;let t=districts.tiles.get(tileKey(X,Z));return t&&t.ground?tileHeight(t,X,Z):null}
// Häuser sind Vielecke; ausserhalb geladener Kacheln ist alles gesperrt
function inRing(r,X,Z){let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){let z=r[i+1],w=r[j+1];if((z>Z)!=(w>Z)&&X<(r[j]-r[i])*(Z-z)/(w-z)+r[i])c=!c}return c}
function districtSolid(X,Z){let t=districts.tiles.get(tileKey(X,Z));if(!t||!t.ground)return true
for(let b of t.solids)if(X>b[0]&&X<b[1]&&Z>b[2]&&Z<b[3]&&inRing(b[4],X,Z))return true;return false}
function outside(X,Z){let [a,b,c,d]=districts.area;return X<a+150||X>b-150||Z<c+150||Z>d-150||!inCore(X,Z)&&!districts.tiles.get(tileKey(X,Z))?.ground}

// Am Rand der Altstadt die Höhen angleichen: ihr Raster ist feiner als das der Kacheln
function fitToCore(t){let {step,n}=districts,add=[];if(t.x0>260||t.x0+200< -380||t.z0>290||t.z0+200< -450)return
for(let j=0;j<n;j++)for(let i=0;i<n;i++){let X=t.x0+i*step,Z=t.z0+j*step,U=Math.max(-345,Math.min(225,X)),W=Math.max(-415,Math.min(254,Z)),d=hypot(X-U,Z-W);if(d<30)add.push([j*n+i,(ground(U,W)-tileHeight(t,U,W))*(1-d/30)*100])}
for(let [k,h] of add)t.ground[k]+=h}
function readTile(t,buf){
let n=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),N=districts.n*districts.n
t.ground=new Int16Array(buf,4+n,N);t.shapes=new Int16Array(buf,4+n+N*2);Object.assign(t,head);fitToCore(t)
let world=r=>{let q=new Float32Array(r.length),b=[1e9,-1e9,1e9,-1e9];for(let i=0;i<r.length;i+=2){let X=q[i]=t.cx+r[i]/100,Z=q[i+1]=t.cz+r[i+1]/100;b=[Math.min(b[0],X),Math.max(b[1],X),Math.min(b[2],Z),Math.max(b[3],Z)]}return [...b,q]}
t.solids=[...t.houses.flatMap(h=>h.f),...t.over].map(world)
t.trunks=t.trees.map(([X,Z,h])=>[t.cx+X/100,t.cz+Z/100,(.16+h*.00017)*.8])}
function loadTile(key){
let t=districts.tiles.get(key);if(t)return t.ready
if(!districts.known.has(key))return Promise.resolve(null)
let [i,j]=key.split(',').map(Number),s=districts.tile;t={key,i,j,x0:districts.origin[0]+i*s,z0:districts.origin[1]+j*s,parts:[]};t.cx=t.x0+s/2;t.cz=t.z0+s/2
districts.tiles.set(key,t)
return t.ready=fetch('data/2027/tiles/t'+i+'_'+j+'.tile').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(b=>{if(districts.tiles.get(key)!==t)return null;readTile(t,b);buildTile(t);districts.changed=true;return t}).catch(e=>{districts.tiles.delete(key);districts.retry=performance.now()+4000;console.warn('Kachel '+key+': '+e.message);return null})}
function tilesAround(X,Z,d){let [x0,z0]=districts.origin,s=districts.tile,out=[];for(let i=Math.floor((X-d-x0)/s);i<=Math.floor((X+d-x0)/s);i++)for(let j=Math.floor((Z-d-z0)/s);j<=Math.floor((Z+d-z0)/s);j++){let cx=x0+(i+.5)*s,cz=z0+(j+.5)*s,l=tileDistance({cx,cz},X,Z);if(l<=d&&districts.known.has(i+','+j))out.push([l,i+','+j])}return out.sort((a,b)=>a[0]-b[0]).map(e=>e[1])}
// Alles im Umkreis laden, damit man dort stehen kann
function loadAround(X,Z,d=90){return Promise.all(tilesAround(X,Z,d).map(loadTile))}
// Fünfmal je Sekunde: nachladen, wegräumen, Genauigkeit anpassen
let districtNext=0
function districtStep(now){
if(!districts||now<districtNext)return;districtNext=now+200
let busy=0;for(let t of districts.tiles.values())if(!t.ground)busy++
// Beim Fahren vorausschauen
let ahead=drive?Math.min(120,Math.abs(v)*6)*Math.sign(v):0,X=x+sin(a)*ahead,Z=z-cos(a)*ahead
if(!(now<districts.retry))for(let k of tilesAround(X,Z,VIEW.load)){if(busy>=4)break;if(!districts.tiles.has(k)){loadTile(k);busy++}}
let far=hypot(Math.max(0,-345-x,x-225),Math.max(0,-415-z,z-254)),show=far<VIEW.load+(coreShown?40:0)
if(show!=coreShown){coreShown=show;for(let o of coreParts)o.visible=show}
let near=''
for(let t of [...districts.tiles.values()]){let d=tileDistance(t,x,z);if(!t.ground)continue
if(d>VIEW.drop){dropTile(t);districts.tiles.delete(t.key);continue}
if(d<VIEW.solid)near+=t.key+' ';detailTile(t,d)}
if(near!==districts.near){districts.near=near;collisions.length=coreSolids;for(let k of near.split(' '))if(k)collisions.push(...districts.tiles.get(k).trunks)}}
// Nächste Strasse mit Namen ausserhalb der Altstadt
function districtStreet(X,Z){if(levelOn?.name&&X===x&&Z===z)return levelOn.name
let best=900,name='';let t=districts.tiles.get(tileKey(X,Z));if(!t?.ground)return ''
let lx=(X-t.cx)*100,lz=(Z-t.cz)*100;for(let [n,,,,p] of t.roads)if(n)for(let i=2;i<p.length;i+=2){let A=p[i-2],B=p[i-1],C=p[i]-A,D=p[i+1]-B,k=Math.max(0,Math.min(1,((lx-A)*C+(lz-B)*D)/(C*C+D*D||1))),l=hypot(A+C*k-lx,B+D*k-lz)/10;if(l<best){best=l;name=n}}
if(name&&best<350)return name
let near=null,m=1e9;for(let [n,,U,V] of districts.places){let l=hypot(U-X,V-Z);if(l<m){m=l;near=n}}return near||'St. Gallen'}
