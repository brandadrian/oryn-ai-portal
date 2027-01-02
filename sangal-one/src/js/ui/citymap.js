// SANGAL ONE · Karte der ganzen Stadt: verschieben, zoomen, hinspringen; und der Sprung in ein noch nicht geladenes Quartier
const mapView={x:0,z:0,k:1.1},mapPics={},MAP_MIN=.075,MAP_MAX=2.4
function mapPic(n){if(!mapPics[n]){let i=new Image;i.src='data/2027/tiles/'+n+'.webp';i.onload=()=>lastUI=-999;mapPics[n]=i}return mapPics[n]}
// Kartenbilder im Ausschnitt zeichnen: eines fürs Ganze, aus der Nähe Blätter von 1000 m
function mapPieces(g,x0,x1,z0,z1,k){let [a,b,c,d]=districts.area,all=mapPic('map_all');if(all.naturalWidth)g.drawImage(all,a,c,b-a,d-c)
if(k<.3)return
for(let i=Math.max(0,Math.floor((x0-a)/1000));i<=Math.floor((Math.min(x1,b-1)-a)/1000);i++)for(let j=Math.max(0,Math.floor((z0-c)/1000));j<=Math.floor((Math.min(z1,d-1)-c)/1000);j++){let p=mapPic('map_'+i+'_'+j);if(p.naturalWidth)g.drawImage(p,a+i*1000,c+j*1000,1000,1000)}}
function drawCityMap(c){
let g=c.getContext('2d'),{width:W,height:H}=c,{x:X,z:Z,k}=mapView,sx=q=>W/2+(q-X)*k,sz=q=>H/2+(q-Z)*k,big=SMALL_SCREEN?1.35:1
g.fillStyle='#293940';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H/2);g.scale(k,k);g.translate(-X,-Z);mapPieces(g,X-W/2/k,X+W/2/k,Z-H/2/k,Z+H/2/k,k);g.restore()
g.textAlign='center';g.shadowColor='#000';g.shadowBlur=4;let used=[]
let text=(t,px,pz,size,col='#fff')=>{g.font='bold '+size*big+'px Arial';let w=g.measureText(t).width/2+4,h=size*big;if(px<-20||pz<0||px>W+20||pz>H||used.some(([a,b,c,d])=>Math.abs(a-px)<c+w&&Math.abs(b-pz)<(d+h)*.6))return;used.push([px,pz,w,h]);g.fillStyle=col;g.fillText(t,px,pz)}
if(k>.45)for(let [name,,X,Z] of Object.values(HOTSPOTS).flat()){let px=sx(X),pz=sz(Z);g.fillStyle='#cafa76';g.beginPath();g.arc(px,pz,3.5*big,0,7);g.fill();text(name,px,pz-8,12,'#e9f6d2')}
for(let [n,kind,U,V] of districts.places)if(kind=='suburb'||k>.35)text(n,sx(U),sz(V),kind=='suburb'?14:11)
g.shadowBlur=0
if(!drive){g.fillStyle='#6bd8ff';g.beginPath();g.arc(sx(cx),sz(cz),4.5,0,7);g.fill()}
g.save();g.translate(sx(x),sz(z));g.rotate(a);g.scale(1.4*big,1.4*big);g.fillStyle='#fff';g.strokeStyle='#102022';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(0,5);g.lineTo(-7,8);g.closePath();g.stroke();g.fill();g.restore()
g.textAlign='left';g.fillStyle='#0f1c20c0';g.fillRect(0,H-26*big,W,26*big);g.fillStyle='#fff';g.font='bold '+12*big+'px Arial';g.fillText(SMALL_SCREEN?'Tippen: hinspringen   ·   Ziehen und zwei Finger: Karte bewegen':'Klick: hinspringen   ·   Ziehen: verschieben   ·   Mausrad: zoomen   ·   M: zurück',10,H-9*big)}
// Kürzester Weg zu Fuss: von den Strassen aus alle Stellen im Umkreis finden und die nächste nehmen
function nearestOutside(X,Z){return onGround(()=>{
let R=70,n=R*2+1,seen=new Uint8Array(n*n),queue=[],free=(i,j)=>{let U=X+i-R,V=Z+j-R;return ![-.3,.3].some(r=>hit(U+r,V-.3)||hit(U+r,V+.3))&&!collisions.some(([u,w,k])=>hypot(u-U,w-V)<k+.35)}
let add=(i,j)=>{if(i<0||j<0||i>=n||j>=n||seen[j*n+i])return;seen[j*n+i]=1;if(free(i,j)){seen[j*n+i]=2;queue.push([i,j])}}
for(let key of tilesAround(X,Z,R)){let t=districts.tiles.get(key);if(t?.ground)for(let [,kind,bridge,,p] of t.roads)if(!bridge)for(let i=2;i<p.length;i+=2){let A=t.cx+p[i-2]/100,B=t.cz+p[i-1]/100,C=t.cx+p[i]/100,D=t.cz+p[i+1]/100,m=Math.max(1,Math.ceil(hypot(C-A,D-B)/4));for(let q=0;q<=m;q++)add(Math.round(A+(C-A)*q/m-X+R),Math.round(B+(D-B)*q/m-Z+R))}}
// Im Wald oder auf der Wiese ohne Weg: irgendein freier Punkt genügt
if(!queue.length)for(let j=0;j<n;j+=5)for(let i=0;i<n;i+=5)add(i,j)
for(let q=0;q<queue.length;q++){let [i,j]=queue[q];add(i+1,j);add(i-1,j);add(i,j+1);add(i,j-1)}
let best=null,min=1e9;for(let [i,j] of queue){let l=hypot(i-R,j-R);if(l<min){min=l;best=[X+i-R,Z+j-R]}}return best})}
let travelTurn=0
async function travelFar(X,Z,then){
let turn=++travelTurn,[a0,b0,c0,d0]=districts.area;X=Math.max(a0+240,Math.min(b0-240,X));Z=Math.max(c0+240,Math.min(d0-240,Z))
big.hidden=true;say('Lade das Quartier …');let p=null
// Kacheln am Ziel können weggeräumt werden, solange man noch am alten Ort steht: dann nochmals laden
for(let i=0;i<4&&!p;i++){await loadAround(X,Z,100);if(turn!=travelTurn)return;p=nearestOutside(X,Z)}
if(!p){say('Hier geht es gerade nicht. Bitte nochmals versuchen.');return}
[x,z]=p;districtNext=0;districts.near='';districtStep(performance.now());land();then?.()}

{
// Start mit #x,z in der Adresse (zum Teilen und Testen)
let spot=savedSpot||/^#(-?\d+),(-?\d+)(?:,(-?[\d.]+))?$/.exec(location.hash);if(spot)travelFar(+spot[1],+spot[2],()=>{if(spot[3])a=+spot[3]})
loadAround(x,z,VIEW.load)
big.style.touchAction='none'
let open=map.onclick;map.onclick=()=>{mapView.x=x;mapView.z=z;open()}
let fingers=new Map,moved=0,gap=0,ready=false
let at=e=>{let r=big.getBoundingClientRect(),q=Math.min(r.width/big.width,r.height/big.height);return [(e.clientX-r.left-(r.width-big.width*q)/2)/q-big.width/2,(e.clientY-r.top-(r.height-big.height*q)/2)/q-big.height/2]}
let zoom=(f,[px,pz])=>{let k=Math.max(MAP_MIN,Math.min(MAP_MAX,mapView.k*f));mapView.x+=px/mapView.k-px/k;mapView.z+=pz/mapView.k-pz/k;mapView.k=k;lastUI=-999}
big.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),at(e))}
big.onpointerdown=e=>{e.preventDefault();try{big.setPointerCapture(e.pointerId)}catch{}fingers.set(e.pointerId,at(e));if(fingers.size==1){moved=0;ready=true}else{moved=99;gap=0}}
big.onpointermove=e=>{let o=fingers.get(e.pointerId);if(!o)return;let p=at(e);fingers.set(e.pointerId,p)
if(fingers.size==1){moved+=hypot(p[0]-o[0],p[1]-o[1]);if(moved>7){mapView.x-=(p[0]-o[0])/mapView.k;mapView.z-=(p[1]-o[1])/mapView.k;lastUI=-999}}
else{let [p,q]=[...fingers.values()],l=hypot(p[0]-q[0],p[1]-q[1]);if(gap)zoom(l/gap,[(p[0]+q[0])/2,(p[1]+q[1])/2]);gap=l}}
big.onpointerup=e=>{let had=fingers.delete(e.pointerId);if(!had||fingers.size||!ready)return;ready=false;if(moved<=7){let [px,pz]=at(e);jumpTo(mapView.x+px/mapView.k,mapView.z+pz/mapView.k)}}
big.onpointercancel=e=>{fingers.delete(e.pointerId);ready=false}}
