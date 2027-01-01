// SANGAL ONE · Der Süden: Drei Weieren (Holzbäder, Stege, Flosse, Liegewiesen), St. Georgen, Bergstation der Mühleggbahn
{
// ---- Materialien, einmal gebaut
const boardTex=tex(128,128,(g,f)=>{f(0,0,128,128,'#d8d8d8');for(let i=0;i<16;i++){f(i*8,0,1.5,128,'#0000004a');f(i*8+3+rand()*3,rand()*128,1,10+rand()*40,'#0002')}grain(g,22)})
const M={
 roof:mat(shingleTex,0x5d6e62),roofBrown:mat(shingleTex,0x7a5a46),wall:mat(shingleTex,0xa08a6a),
 wood:mat(boardTex,0x7b5b3d),teal:mat(boardTex,0x4c8580),cream:mat(boardTex,0xe9dfc4),red:mat(boardTex,0x8d3a30),
 deck:mat(boardTex,0xb5956a)}
const fr=(x,z,r)=>(u,w)=>[x+u*cos(r)+w*sin(r),z-u*sin(r)+w*cos(r)]
const P3=(F,u,y,w)=>{let [X,Z]=F(u,w);return [X,y,Z]}
// Kasten in Rahmen F: Mitte (u,w), Höhe y, Länge lu, Höhe h, Tiefe lw
const part=(F,r,u,y,w,lu,h,lw,col,dr=0,tilt=0)=>{let [X,Z]=F(u,w);put('part',X,y,Z,r+dr,lu,h,lw,col,tilt)}
const ground0=(x,z)=>ground(x,z)
// Giebeldach: Rahmen F, Länge L, Breite W, Traufhöhe ye, Firsthöhe yr, Überstand o
function gable(F,L,W,ye,yr,m,gm,o=.5,at=0,k=3){
for(let s of [-1,1])quad(m,P3(F,-L/2-o,ye-.0,s*(W/2+o)),P3(F,L/2+o,ye,s*(W/2+o)),P3(F,L/2+o,yr,at),P3(F,-L/2-o,yr,at),(L+2*o)/k,(W/2+o)/k)
for(let e of [-1,1])tri(gm,P3(F,e*L/2,ye,-W/2),P3(F,e*L/2,ye,W/2),P3(F,e*L/2,yr,at),[0,0,1,0,.5,1])}
// Pultdach: Wand bei w0 (Höhe y0) bis w1 (Höhe y1)
function pent(F,u0,u1,w0,y0,w1,y1,m,k=1.6){quad(m,P3(F,u0,y0,w0),P3(F,u1,y0,w0),P3(F,u1,y1,w1),P3(F,u0,y1,w1),(u1-u0)/k,hypot(w1-w0,y1-y0)/k)}

// ---- Stege, Flosse, Liegewiese, Bänke, Schilf
const SPOTS={'4,4':[[590,492,'Mannen'],[540,470,'Mannen'],[585,440,'Mannen']],'5,3':[[790,381,'Buben'],[770,295,'Buben']],'5,4':[[700,420]],'6,3':[[935,345],[1000,222],[1040,290,'Frauen']],'7,3':[[1110,232],[1070,206,'Frauen']]}
const TOWEL=[0xc8443a,0x3a6fb5,0xe0b43c,0x3f9a6e,0xd9d2c0,0x8a4a9c,0xe37a3a]
function jetty(t,x,z,r,len,wid,yd,T=true){
// x,z: Landende; r: Richtung; yd: Höhe der Bretter
let F=fr(x,z,r),hl=len/2
part(F,r,hl,yd,0,len,.14,wid,0xa8a194)
for(let u=.5;u<len;u+=.7)part(F,r,u,yd+.08,0,.05,.03,wid+.02,0x7d776b)
for(let u=0;u<=len;u+=2.4)for(let s of [-1,1]){part(F,r,u,yd-.9,s*(wid/2-.12),.16,2.2,.16,0x5e4630);if(u>0)part(F,r,u,yd+.5,s*(wid/2-.05),.1,.9,.1,0x6d5238)}
for(let s of [-1,1])part(F,r,hl,yd+.95,s*(wid/2-.05),len,.07,.07,0x6d5238)
if(T){part(F,r,len,yd,0,wid+3.5,.14,2.6,0xa8a194,PI/2);part(F,r,len+.3,yd,0,.16,.1,4,0x8a6d49)}
let [cx,cz]=F(hl,0);waterDeck(t,cx,cz,hl,wid/2,r,yd+.07)
if(T){let [tx,tz]=F(len,0);waterDeck(t,tx,tz,wid/2+1.75,1.3,r+PI/2,yd+.07)}}
function raft(x,z,level,r){
let F=fr(x,z,r)
part(F,r,0,level+.22,0,3.6,.12,3.6,0xa8a194)
for(let a of [-1,1])for(let b of [-1,1])part(F,r,a*1.3,level,b*1.3,.9,.45,.9,0x2f5f8f)
for(let a of [-1,1])part(F,r,a*1.75,level+.6,1.75,.07,.9,.07,0xe9dfc4)
part(F,r,0,level+.85,-1.4,.5,.5,2,0x8d3a30) // Sprungbrett
part(F,r,0,level+.4,-.2,.3,.5,.3,0x6d5238)}
function towel(x,z,r,c){let y=ground0(x,z);part(fr(x,z,r),r,0,y+.025,0,1.7,.04,.85,c)}
function bench(x,z,r){let F=fr(x,z,r),y=ground0(x,z)
part(F,r,0,y+.46,0,1.7,.07,.42,0x7b5b3d);part(F,r,0,y+.75,-.2,1.7,.3,.05,0x7b5b3d)
for(let s of [-1,1])part(F,r,s*.7,y+.23,0,.07,.46,.4,0x3a3d3f)}
function reeds(t,w,k,skip){
let p=w.outer,total=0,segs=[];for(let i=0,j=p.length-1;i<p.length;j=i++){let l=hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);segs.push([j,i,l]);total+=l}
let n=Math.round(total/k),cols=[0x8a8f4a,0xa59a52,0x6f8340,0x9aa35a]
for(let c=0;c<n;c++){let d=(c+rand())*total/n,s=0;for(let [j,i,l] of segs){if(d<=s+l){let f=(d-s)/l,X=p[j][0]+(p[i][0]-p[j][0])*f,Z=p[j][1]+(p[i][1]-p[j][1])*f
if(skip.some(([a,b])=>hypot(a-X,b-Z)<9))break
for(let q=0;q<5;q++){let x=X+(rand()-.5)*1.8,z=Z+(rand()-.5)*1.8,h=1.1+rand()*1.1,lean=(rand()-.5)*.3
put('part',x,w.level+h/2-.2,z,rand()*3,.05,h,.05,cols[q%4],lean)}
break}s+=l}}}
// Badestelle: Steg, Flosse, Tücher, Bänke (x,z ungefähr am Ufer)
function bathing(t,x,z,o={}){
let S=waterShore(t,x,z,60);if(!S)return null
let r=atan2(-S.nz,S.nx),L=o.len||9,yd=S.level+.42,nx=S.nx,nz=S.nz,tx=S.tx,tz=S.tz
jetty(t,S.x-nx*1.2,S.z-nz*1.2,r,L+1.2,1.9,yd)
// Flosse in der Wassermitte, wenn Platz
for(let d of [30,24,18]){let X=S.x+nx*d,Z=S.z+nz*d;if(waterInside(S.w,X,Z,6)){raft(X,Z,S.level,r);break}}
// Liegewiese hinter dem Ufer
for(let i=0;i<(o.towels||6);i++){let back=4+rand()*9,side=(rand()-.5)*16,X=S.x-nx*back+tx*side,Z=S.z-nz*back+tz*side;towel(X,Z,r+(rand()-.5)*1.2,TOWEL[i%TOWEL.length])}
for(let s of [-9,9]){let X=S.x-nx*3.2+tx*s,Z=S.z-nz*3.2+tz*s;bench(X,Z,atan2(nx,nz))}
return {S,r}}

// ---- Badhäuser (Umkleidehäuser von 1899): helle Holzwände mit blauem Fachwerk, Ziegeldach, Veranda mit Brüstung zum Weiher, Mittelgiebel mit bemaltem Feld
const MINT=0xc6dbbc,BLUE=0x5b7fa6,CREAM=0xe8e0c6,RED=0xa8443a
const irisTex=tex(256,128,(g,f)=>{f(0,0,256,128,'#e6dcb8');g.strokeStyle='#7fa06a';g.lineWidth=4
for(let k of [0,1]){g.beginPath();g.moveTo(128,112);g.bezierCurveTo(128+k*-100+50,90,30+k*196,70,40+k*176,30);g.stroke()}
for(let [X,Y] of [[40,30],[216,30],[128,18]]){g.fillStyle='#f4eef2';g.beginPath();g.ellipse(X,Y,13,8,.5,0,7);g.fill();g.fillStyle='#8b6fb0';g.beginPath();g.ellipse(X,Y+7,7,9,0,0,7);g.fill()}
f(36,92,184,16,'#cfc7a6');g.fillStyle='#34393c';g.font='bold 15px Georgia';g.textAlign='center';g.fillText('Erbaut 1899',128,105);grain(g,10)})
M.tile=mat(roof.map,0xe29a74);M.tileDark=mat(roof.map,0xb8735a);M.mint=mat(boardTex,MINT);M.blue=mat(boardTex,BLUE);M.paint=mat(irisTex)
function wing(t,h,o){
let base=h.p[0][4]/100,eave=h.p[0][5]/100,F=fr(o.x,o.z,o.r),G=fr(o.x,o.z,o.r+PI/2),r=o.r,L=o.L,W=o.W,wf=W/2+2.2,yv=base+2.9,n=Math.max(2,Math.round(L/3))
// Boden der Veranda aus grauen Brettern (Längsfugen), darunter Pfähle
part(F,r,0,base+.1,W/2+1.2,L+.4,.16,2.4,0xa39d90)
for(let k=1;k<7;k++)part(F,r,0,base+.19,W/2+k*.34,L+.4,.02,.03,0x7d776b)
for(let i=0;i<=n;i++){let u=-L/2+i*L/n
part(F,r,u,base+1.5,wf,.2,2.8,.2,BLUE)
part(F,r,u,base-.7,wf,.2,1.6,.2,0x5e4630)
if(i<n){let v=u+L/n/2;part(F,r,v,base+.7,wf,L/n-.2,.8,.06,CREAM);part(F,r,v,base+1.15,wf,L/n-.2,.1,.1,BLUE)
for(let k=-2;k<=2;k++)part(F,r,v+k*.4,base+1.4,wf,.07,.4,.05,BLUE)}}
part(F,r,0,yv,wf,L+.3,.22,.3,BLUE)
// Vordach in Ziegeln und Stützbalken; Kabinentüren mit blauem Rahmen
pent(F,-L/2-.2,L/2+.2,W/2,yv+.8,wf+.4,yv-.05,M.tile,3)
for(let i=0;i<n;i++){let u=-L/2+(i+.5)*L/n;put('part',...P3(F,u,base+1.15,W/2+.07),r,1.1,2.1,.1,[0xb7cdb0,0xd9cfae,0x9fbf9f][i%3]);put('part',...P3(F,u-.6,base+1.15,W/2+.09),r,.1,2.2,.1,BLUE);put('part',...P3(F,u,base+2.3,W/2+.08),r,1.2,.1,.1,BLUE)}
// Dach auf flaches Bestandsdach
if(!o.keepRoof){gable(F,L,W,eave+.05,eave+.9+W*.2,M.tile,M.paint,.7);part(F,r,0,eave+.05+.9+W*.2,0,L+1.2,.12,.16,RED)}
// Rückseite: Fachwerk mit Streben, Mittelgiebel mit Tür
let wb=-W/2-.08
for(let i=0;i<Math.floor(L/2.6);i++){let u=-L/2+(i+.5)*L/Math.floor(L/2.6),d=L/Math.floor(L/2.6)/2-.05
for(let s of [-1,1])put('part',...P3(F,u,base+1.7,wb),r+PI,Math.hypot(d*2,2.4),.12,.08,BLUE,0,s*atan2(2.4,d*2))
part(F,r,u-d,base+1.8,wb,.12,3,.1,BLUE,PI)}
if(o.gableBack){let rw=-W/2-1.6,gy=eave+.1
part(F,r,0,base+2,-W/2-.8,4.4,4,1.6,MINT)
for(let e of [-1,1])tri(M.paint,P3(F,e*2.2,gy,-W/2+.1),P3(F,e*2.2,gy,rw),P3(F,0,gy+2.2,rw),[0,0,1,0,.5,1])
tri(M.paint,P3(F,-2.2,gy,rw),P3(F,2.2,gy,rw),P3(F,0,gy+2.2,rw),[0,0,1,0,.5,1])
for(let e of [-1,1])quad(M.tile,P3(F,e*2.5,gy-.1,-W/2+.2),P3(F,e*2.5,gy-.1,rw-.3),P3(F,0,gy+2.3,rw-.3),P3(F,0,gy+2.3,-W/2+.2),2,2)
for(let e of [-1,1])part(F,r,e*1.1,gy+1.05,rw-.15,.1,2.4,.14,RED,0,e*-.85)
put('part',...P3(F,0,base+1.3,rw-.05),r+PI,1.3,2.5,.12,0x4f3d2e);put('ring',...P3(F,0,base+1.4,rw-.1),r+PI,1.6,2.7,1,CREAM)}
return {F,G}}
function bathHouse(t,id,wings,o={}){
let h=t.houses.find(q=>q.id==id);if(!h)return
for(let w of wings)wing(t,h,{...w,keepRoof:o.keepRoof})
if(o.spire){let [X,Z]=o.spire,y=(h.p[0][5]/100)+(o.keepRoof?1.5:0.4)-ground0(X,Z);box(X,y+2.5,Z,.7,5,.7,CREAM,0,cube);box(X,y+6.7,Z,1,3.6,1,0x3a3d40,0,cone);box(X,y+9,Z,.08,1.2,.08,0xd4af37)}}
QUARTER_HOUSES['125066740']={wall:MINT,roof:0xd48a66,shutter:BLUE,floors:1,kind:'timber',beam:BLUE}
QUARTER_HOUSES['125682190']={wall:MINT,roof:0xd48a66,shutter:BLUE,floors:1,kind:'timber',beam:BLUE}
QUARTER_HOUSES['100300377']={wall:MINT,roof:0xd48a66,shutter:BLUE,floors:1,kind:'timber',beam:BLUE}

for(let key of Object.keys(SPOTS))landmark(key,(t,g)=>{
let done=[]
for(let [x,z] of SPOTS[key]){let b=bathing(t,x,z,{});if(b)done.push([b.S.x,b.S.z])}
if(key=='4,4')bathHouse(t,'125066740',[{x:615.9,z:476.7,r:.5+PI,L:26.6,W:3.4,gableBack:true}],{spire:[628,468.5]})
if(key=='7,3'){bathHouse(t,'125682190',[{x:1069,z:205,r:.22,L:18,W:6},{x:1093,z:214,r:-.63,L:29,W:6,gableBack:true}])
bathHouse(t,'100300377',[{x:1075,z:225,r:.37,L:19,W:6},{x:1090.5,z:228,r:-.95,L:17,W:6}],{keepRoof:true})}
for(let w of t.water||[])reeds(t,w,5,done)})

// ---- St. Georgen: Häuser um die Kirche eingekleidet (Schindel, Fachwerk, Läden), Kirchplatz mit Brunnen und Haltestelle
const VILLAGE={x:404,z:930,r:95}
const STYLES=[
 {shingle:true,wall:0xa88660,roof:0xb8705a,shutter:0x3f5b49},
 {shingle:true,wall:0x8e8f88,roof:0x9a8a80,shutter:0x9a3b30},
 {kind:'timber',beam:0x5b3a2a,wall:0xf1ece0,roof:0xd08a66,shutter:0x4c6a50},
 {kind:'timber',beam:0x8d3a30,wall:0xeee6d2,roof:0xc97c5c,shutter:0x3f5b49},
 {wall:0xeadfc2,roof:0xd49570,shutter:0x3f5b49},
 {wall:0xe0c79a,roof:0xc08a70,shutter:0x6d2f2a},
 {shingle:true,wall:0xb59a72,roof:0xb8705a,shutter:0x4c6070}]
tileHooks.push((t,phase)=>{if(phase!=0||!['3,6','4,6','3,5','3,7','4,5'].includes(t.key))return
for(let h of t.houses){if(h.s!='town'&&h.s!='villa'&&h.s!='farm')continue;if(QUARTER_HOUSES[h.id])continue
let f=h.f[0],X=t.cx+f[0]/100,Z=t.cz+f[1]/100;if(hypot(X-VILLAGE.x,Z-VILLAGE.z)>VILLAGE.r)continue
let r=dice(+h.id+7),st=STYLES[Math.floor(r()*STYLES.length)];QUARTER_HOUSES[h.id]={...st,floors:h.s=='villa'?2:3}}})
// Pflaster aus kleinen Feldern, folgt dem Gelände
const paver=mat(tex(128,128,(g,f)=>{f(0,0,128,128,'#b4ad9f');for(let y=0;y<8;y++)for(let x=-1;x<9;x++){let v=150+rand()*40|0;f(x*16+(y%2)*8+1,y*16+1,14,14,`rgb(${v},${v-5},${v-14})`)}grain(g,14)}))
function pave(x0,z0,x1,z1,nx=6,nz=4){for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let a=x0+(x1-x0)*i/nx,b=x0+(x1-x0)*(i+1)/nx,c=z0+(z1-z0)*j/nz,d=z0+(z1-z0)*(j+1)/nz,Y=(x,z)=>ground0(x,z)+.05
quad(paver,[a,Y(a,c),c],[b,Y(b,c),c],[b,Y(b,d),d],[a,Y(a,d),d],(b-a)/2,(d-c)/2)}}
function fountain(x,z){let y=ground0(x,z)
box(x,.35,z,4.2,.7,4.2,0xb9b2a2,0,slat);box(x,.75,z,3.7,.2,3.7,0x5d9bb4,0,slat);box(x,1.1,z,.7,1.6,.7,0xcfc7b4,0,slat);box(x,1.9,z,1.7,.22,1.7,0xcfc7b4,0,slat);box(x,2.05,z,1.4,.1,1.4,0x5d9bb4,0,slat);box(x,2.5,z,.2,.9,.2,0x5d9bb4,0,slat);box(x,3.0,z,.5,.5,.5,0xcfc7b4,0,ball)
collisions.push([x,z,2.2])}
function busStop(x,z,r){let F=fr(x,z,r),y=ground0(x,z)
part(F,r,0,y+.08,0,4,.16,1.7,0x8d897f)
for(let s of [-1,1])part(F,r,s*1.9,y+1.3,-.7,.1,2.5,.1,0x3a3d3f)
part(F,r,0,y+2.6,0,4.3,.12,2,0x3a6b5a)
part(F,r,0,y+1.3,-.78,3.9,2.3,.05,0xd7e4e6);part(F,r,0,y+.5,-.4,2.2,.07,.5,0x7b5b3d)
let [X,Z]=F(2.6,.5);box(X,1.5,Z,.08,3,.08,0x555a5c,0,slat);box(X,3.1,Z,.7,.7,.06,0xf2c21b,r,slat)
collisions.push([F(2.6,.5)[0],F(2.6,.5)[1],.2])}
// Herz-Jesu-Kirche: Uhren, Schallöffnungen, Rosenfenster und Vorhalle mit Säulen an der Westfront
function church(t){
let TX=399.2,TZ=926.4,TB=115.7
// Uhren und Schallöffnungen am Turm
for(let [x,z,ry] of [[TX,TZ+3.12,0],[TX-4.08,TZ,-PI/2],[TX,TZ-3.12,PI],[TX+4.08,TZ,PI/2]]){
let o=mesh(new T.CircleGeometry(1.35,32),clock,x,TB-3.5,z);o.rotation.y=ry;o.userData.shared=false
for(let k of [-1,1]){let dx=Math.cos(ry)*k*.95,dz=-Math.sin(ry)*k*.95;put('arch',x+dx,TB-8.2,z+dz,ry,.9,2,1,0x2a2e2f)}}
// Rosenfenster und Vorhalle an der Westfront
let R=mesh(new T.CircleGeometry(2.4,40),mat(null,0x6d8db5),391.9,99.4,913);R.rotation.y=-PI/2
let ring=mesh(new T.RingGeometry(2.4,2.9,40),mat(null,0xcfc7b0),391.85,99.4,913);ring.rotation.y=-PI/2
let Fp=fr(392.2,913,PI/2),yb=91.5 // u nach Norden, w nach Osten (in die Kirche), aussen ist w negativ
part(Fp,0,0,yb+.15,-2.6,11,.3,5.4,0xb9b4a6)
for(let k=0;k<3;k++)part(Fp,0,0,yb+.15-k*.2,-5.6-k*.5,11,.2,.5,0xb9b4a6)
for(let u of [-4.5,-1.7,1.7,4.5])box(387.9,yb+2.1-ground0(387.9,913+u),913+u,.8,4.2,.8,0xd5cdb6,0,slat)
part(Fp,0,0,yb+4.4,-2.6,11.4,.4,5.6,0xcfc7b0)
pent(Fp,-5.7,5.7,-.1,yb+5.9,-5.5,yb+4.55,M.tileDark,3)}
landmark('3,6',(t,g)=>{church(t);pave(388,926,424,946);fountain(404,936)
busStop(393.5,954,-1.35)
for(let [x,z] of [[392,930],[420,948],[389,940]])bench(x,z,atan2(x-404,z-936)+PI)})

// ---- Bergstation der Mühleggbahn: Haus des Bestands ausgeblendet; Halle mit grosser Glasfront, Ziegeldach, Backsteinflügel links, Kiosk rechts, Gleis in den Hang
QUARTER_HOUSES['309832509']={hide:true}
landmark('2,4',(t,g)=>{
let x0=188,z0=552.5,r=-PI/2,F=fr(x0,z0,r),Fw=fr(x0,z0,r+PI/2),y0=ground0(x0,z0)+.2,CON=0x9a9a94,TILE=M.tileDark
// Halle: Betonrahmen, Glasfront nach Süden (u+), Schild
part(F,r,0,y0+.3,0,5.4,.6,10,0x8d887c)
part(F,r,-.1,y0+2.3,0,4.8,3.6,7,0xd9d6cc)
for(let k=-3;k<=3;k++){part(F,r,2.6,y0+2,k*1.15,.3,3.6,.3,CON);}
part(F,r,2.7,y0+3.75,0,.35,.4,7.4,CON);part(F,r,2.7,y0+.35,0,.35,.3,7.4,CON)
for(let k=-3;k<3;k++)put('pane',...P3(F,2.66,y0+2,k*1.15+.575),r+PI/2,1.1,3,1,0xffffff)
quad(signMat('MÜHLEGGBAHN','#33383a','#f2f2ee'),P3(F,2.8,y0+3.0,1.9),P3(F,2.8,y0+3.0,-1.9),P3(F,2.8,y0+3.6,-1.9),P3(F,2.8,y0+3.6,1.9),1,1)
// grosses Ziegeldach, Traufe über der Glasfront
gable(Fw,9.6,6,y0+4.2,y0+6,TILE,M.tileDark,.9,0,3)
// Flügel: links Backstein mit Pultdach, rechts Kiosk mit Glas
for(let e of [-1,1]){let w=e*5.6
part(F,r,0,y0+1.7,w,4.4,3.2,e<0?4:4,e<0?0xb55a3c:0xcfcac0)
quad(TILE,P3(F,-2.9,y0+3.6,w-2.3*e),P3(F,2.9,y0+3.6,w-2.3*e),P3(F,2.9,y0+3.1,w+2.7*e),P3(F,-2.9,y0+3.1,w+2.7*e),2,2)}
put('part',...P3(F,2.2,y0+1.6,5.6),r+PI/2,3,2.2,.1,0x3a4a50)
for(let k=0;k<3;k++)put('pane',...P3(F,2.05,y0+1.6,5.6+(k-1)*1.2),r+PI/2,1.1,2,1,0xffffff)
// Gleis: vom Bahnsteig nach Norden (u-) mit 28 % Gefälle in den Hang, Portal wo das Gelände höher wird
let slope=.28,yr=u=>y0+.1+slope*(u+3),end=-3
for(let u=-3;u>-45;u-=1){let [X,Z]=F(u,0);if(yr(u)<ground0(X,Z)-.2){end=u;break}end=u}
let len=-3-end,ang=Math.atan(slope),mid=-3-len/2
for(let s of [-.75,.75]){let [X,Z]=F(mid,s);put('part',X,yr(mid)+.12,Z,r,len/Math.cos(ang),.1,.09,0x5d5a55,ang)}
for(let u=-3;u>end;u-=1.1){let [X,Z]=F(u,0);put('part',X,yr(u)+.04,Z,r+PI/2,2.2,.09,.22,0x4b3b2e,0)}
{let u=-7,[X,Z]=F(u,0),cy=yr(u)+1.35
put('part',X,cy,Z,r,4.6/Math.cos(ang),2.3,2.5,0x9a2f2a,ang);put('part',X,cy+1.18,Z,r,4.8/Math.cos(ang),.14,2.7,0xe2d9c0,ang)
for(let k=-1;k<=1;k++)for(let e of [-1,1]){let [A,B]=F(u+k*1.4,e*1.27);put('pane',A,yr(u+k*1.4)+1.55,B,e>0?r:r+PI,1.0,.95,1,0xffffff)}}
for(let s of [-1,1])part(F,r,-5.5,y0+.2,s*1.9,5,.3,.4,0xa5a095)
{let [X,Z]=F(end,0),yb=yr(end)
part(F,r,end,yb+1.1,0,.6,3.2,5.2,0x9a9488);put('arch',X,yb+1.3,Z,r+PI/2,2.4,2.6,1,0x17191a)}
collisions.push(...[-4,-2,0,2,4].map(i=>{let [X,Z]=F(0,i*1.4);return [X,Z,1.6]}))
})
}
