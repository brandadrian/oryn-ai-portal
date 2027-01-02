// SANGAL ONE · Sprung an einen Ort per Klick oder Tippen auf die grosse Karte
const CELL=.5,WEST=-283,NORTH=-354,COLS=882,ROWS=1090
let reachable=null
// Raster aller Stellen, die man zu Fuss erreicht (geschlossene Innenhöfe zählen nicht)
function findReachable(){
let c=document.createElement('canvas');c.width=COLS;c.height=ROWS
let g=c.getContext('2d',{willReadFrequently:true});g.scale(1/CELL,1/CELL);g.translate(-WEST,-NORTH);g.lineWidth=.9;g.lineJoin='round'
for(let p of blocks){g.beginPath();for(let q of p)g.lineTo(q[0],q[1]);g.closePath();g.fill();g.stroke()}
for(let [u,v,k] of [...collisions,...MONUMENTS]){g.beginPath();g.arc(u,v,k+.3,0,7);g.fill()}
if(measured)for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){let X=i*CELL+WEST,Z=j*CELL+NORTH;if([-.35,.35].some(r=>footprint(X+r,Z-.35)||footprint(X+r,Z+.35)))g.fillRect(X-.05,Z-.05,.1,.1)}
let px=g.getImageData(0,0,COLS,ROWS).data,seen=new Uint8Array(COLS*ROWS),queue=[]
let add=(i,j)=>{let n=j*COLS+i;if(i>0&&j>0&&i<COLS-1&&j<ROWS-1&&!seen[n]&&!px[n*4+3]){seen[n]=1;queue.push(n)}}
for(let [X,Z] of targets)add(Math.round((X-WEST)/CELL),Math.round((Z-NORTH)/CELL))
while(queue.length){let n=queue.pop(),i=n%COLS,j=(n-i)/COLS;add(i+1,j);add(i-1,j);add(i,j+1);add(i,j-1)}
return seen}
function nearestWalkable(X,Z){
if(wide&&!(X>-283&&X<158&&Z>-354&&Z<191))return nearestOutside(X,Z)||nearestWalkable(Math.max(-280,Math.min(155,X)),Math.max(-350,Math.min(188,Z)))
reachable||=findReachable()
let I=(X-WEST)/CELL,J=(Z-NORTH)/CELL
for(;;){
let best=0,min=Infinity
for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++)if(reachable[j*COLS+i]){let l=(i-I)**2+(j-J)**2;if(l<min){min=l;best=j*COLS+i}}
let u=best%COLS*CELL+WEST,v=Math.floor(best/COLS)*CELL+NORTH
if([-.3,.3].every(r=>!hit(u+r,v-.3)&&!hit(u+r,v+.3)))return [u,v]
reachable[best]=0
}}
function jumpTo(X,Z,then){
if(wide&&!(X>-283&&X<158&&Z>-354&&Z<191)){travelFar(X,Z,then);return}
[x,z]=nearestWalkable(X,Z)
land();then?.()}
function land(){if(wide)levelReset()
drive=false;v=0;keys={};big.hidden=true;lastUI=-999;pitch=.065;sx=999
// Nicht vor einer Wand landen: sonst dorthin schauen, wo vorne und hinten am meisten Platz ist
let room=yaw=>{let d=0;while(d<16&&!solid(x+sin(yaw)*d,z-cos(yaw)*d))d+=.5;return d+5*freeDistance(yaw,3.8)}
if(room(a)<27){let from=a,best=room(a);for(let i=1;i<16;i++){let yaw=from+i*PI/8,r=room(yaw);if(r>best){best=r;a=yaw}}}
}
// Die Minikarte öffnet die grosse Karte
map.onclick=()=>{if(!archive.open){sources.open=false;big.hidden=false;keys={};lastUI=-999}}
if(!wide){
// Nur Klicks, die auf der Karte begonnen haben (nicht der Tipp, der sie öffnet)
let pressedOnMap=false
big.onpointerdown=()=>pressedOnMap=true
big.onclick=e=>{
if(!pressedOnMap)return
pressedOnMap=false
let r=big.getBoundingClientRect()
jumpTo(((e.clientX-r.left)*big.width/r.width-BIGMAP.u)/BIGMAP.k,((e.clientY-r.top)*big.height/r.height-BIGMAP.w)/BIGMAP.k)}}
