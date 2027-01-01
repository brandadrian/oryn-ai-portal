// SANGAL ONE · Echte Altstadt: Häuser mit vermessener Form (swisstopo), Fassaden aus dem Baukasten, Strassen aus OSM
const TILE_TINTS=[0xdf9c7a,0xc98a6a,0xb77c62,0xd2a184].map(c=>{let m=mat(roof.map,c);m.userData.placed=true;return m})
const flatRoof=placed(plasterTex(30),0x8f8d86),copperRoof=placed(plasterTex(18),0x6f9a8b)
function shapeTris(from,count,each){let s=measured.shapes;for(let i=from;i<from+count;i++){let q=i*9,p=[0,3,6].map(k=>[s[q+k]/50,s[q+k+1]/50,s[q+k+2]/50]),[a,b,c]=p
let e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=hypot(...n);if(l>1e-4)each(p,n.map(v=>v/l))}}
for(let spec of Object.values(HOUSES)){spec.own=true;spec.wall=placed(plasterTex(16),spec.color);spec.base=placed(plasterTex(20,true),spec.baseColor||0xaaa79f)}
const SPINE=data.filter(b=>b[4]=='Spisergasse').flatMap(b=>b[1].slice(1).map((q,i)=>[...b[1][i],...q]))
function spineDistance(X,Z){return Math.min(...SPINE.map(([a,b,c,d])=>{let L=(c-a)**2+(d-b)**2||1,t=Math.max(0,Math.min(1,((X-a)*(c-a)+(Z-b)*(d-b))/L));return hypot(a+(c-a)*t-X,b+(d-b)*t-Z)}))}
// Hauptseite je Haus: Wand nächst `face`, an der Spisergasse die breiteste dort, sonst die längste an einer Strasse
let mainSide={}
for(let h of measured.houses)for(let w of h[6]){let id=w[10]||h[0],e=HOUSES[id],l=hypot(w[0]-w[2],w[1]-w[3]),X=(w[0]+w[2])/2,Z=(w[1]+w[3])/2,k=e?.face?(l>2.5?-hypot(X-e.face[0],Z-e.face[1]):-1e3):l+(e&&spineDistance(X,Z)<11?1e3:0)
if(w[7]&&!w[8]&&(!mainSide[id]||k>mainSide[id][1]))mainSide[id]=[w,k]}
// Runde Ecken: schmale Stücke zusammenfassen, mit gemeinsamer Höhe und gleichmässig verteilten Fenstern
const corner=new Map
for(let h of measured.houses){let left=h[6].filter(w=>!w[8]&&hypot(w[0]-w[2],w[1]-w[3])<1.5)
while(left.length){let g=[left.pop()];for(let w of g)left=left.filter(o=>{let near=[0,2].some(i=>[0,2].some(j=>hypot(w[i]-o[j],w[i+1]-o[j+1])<.75));if(near)g.push(o);return !near})
let far=g.reduce((a,w)=>hypot(w[0]-g[0][0],w[1]-g[0][1])>hypot(a[0]-g[0][0],a[1]-g[0][1])?w:a,g[0]);g.sort((a,b)=>hypot(a[0]-far[0],a[1]-far[1])-hypot(b[0]-far[0],b[1]-far[1]))
let eave=Math.min(...g.map(w=>w[5])),base=g[0][4],L=g.map(w=>hypot(w[0]-w[2],w[1]-w[3])),sum=L.reduce((a,b)=>a+b),n=Math.floor(sum/1.35),at=0
g.forEach((w,i)=>{let k=Math.floor(at/sum*n+.5);at+=L[i];corner.set(w,{eave,base,window:n>0&&(g.length==1?L[i]>.62:Math.floor(at/sum*n+.5)>k)})})}}
// Übrige Häuser: echte Ladennamen, sonst stabiler Zufall je Haus
const SIGNS=['#34383a','#2f3f46','#4a463c','#3a3f4a','#4b2f2a','#2f4a3f','#55493a','#3f3a4f','#5a3038','#26323d'],AWNINGS=[0xe6e0d2,0xd8d2c4,0xcfd2cf,0x4a4d4c,0x7a3a34,0x3f5b4c,0xb99a5a]
const ORIELS=[[0x76858c,0x85929a,['wappen','#dcb36a','#2f6a4a'],0xd9a95a],[0x6e3a2c,0x7a4434,['girlande','#8f3b2c','#d9ac45'],0xb08a4a],[0xb9b3a2,0xc6c0af,['blumen','#efeade','#4f7a44'],0x9a4a3a],[0x8a5a30,0x966638,['schnitzwerk','#6e431c','#9a6230'],0xb0803a],[0xa9adab,0xb5b9b6,['ranken','#466a78','#7aa08a'],0xc9b070],[0x5d6b62,0x6a786e,['feld','#5d6b62','#b9b08c'],0xc2b88f]]
function styleOf(id,plain){let s=houseStyle(id,plain);if(HOUSES[id])return Object.assign(s,{kind:'plain',shutter:null,hood:false,shop:true},HOUSES[id])
if(plain)return s
let n=measured.names[id]||[],r=dice(+id+77),of=a=>a[Math.floor(r()*a.length)]
if(n.length>1){s.shop=true;s.shops=n.slice(1,4);s.signColor=of(SIGNS);if(r()<.45)s.awning=of(AWNINGS);if(r()<.35)s.plate=n[1]}else s.shop=r()<.08
if(r()<.5)s.group=2,s.axis=3+r()*.5
if(s.kind!='city'&&r()<.3){let [body,trim,panel,accent]=of(ORIELS);s.oriel={at:(r()-.5)*.3,W:2+r()*.7,floors:r()<.4?2:1,wins:r()<.4?2:3,body,trim,accent,panel,roof:of(['walm','glocke','glocke','balkon','flach']),roofColor:of([SLATE,COPPER,SLATE])};s.band=r()<.4}
if(r()<.16)s.lamp=r()<.5?-.44:.44
s.attic=s.kind=='city'?r()<.7:r()<.35
return s}
let roofAt=0,wallAt=measured.roofs
for(let [id,church,X,Z,nr,nw,parts] of measured.houses){
if(id=='131605938'||id=='131609342'){roofAt+=nr;wallAt+=nw;continue}// Kathedrale und St. Laurenzen: abbey.js
let abbeyArea=X>-75&&X<125&&Z>40&&Z<215&&!HOUSES[id],scale=id=='99877754',st=styleOf(id,abbeyArea||scale),tile=TILE_TINTS[Math.floor(dice(+id+5)()*4)]
if(scale)st.shutter=0x8c2b2b
let wallMat=church?churchWall:st.wall
let hand=HAND[id+':'+Math.round(X)]||HAND[id];if(hand){wallMat=hand.wall||wallMat;tile=hand.roof||tile}
let sloped=0,level=0
shapeTris(roofAt,nr,(p,n)=>{
let slope=hypot(n[0],n[2]),m=church&&p[0][1]-ground(X,Z)>(hand?.helm?27:34)?hand?.helm||copperRoof:slope<.2?flatRoof:tile,ux=slope>.02?-n[2]/slope:1,uz=slope>.02?n[0]/slope:0,k=m==tile?2.2:3;if(slope>.35)sloped++;else level++
tri(m,...p,p.flatMap(([x,y,z])=>[(x*ux+z*uz)/k,slope<.2?(x*uz-z*ux)/k:y/Math.max(slope,.3)/k]))})
shapeTris(wallAt,nw,(p,n)=>{let l=hypot(n[0],n[2])||1;tri(wallMat,...p,p.flatMap(([x,y,z])=>[(x*n[2]-z*n[0])/l/3,y/3]))})
roofAt+=nr;wallAt+=nw
for(let w of parts){let [x,z,u,v,base,eave,ridge,street,raised,key,other]=w,id2=other||id
if(church&&hand?.helm)continue// St. Mangen: oldtown-details.js
if(church)churchPart(x,z,u,v,base,eave,raised)
else if(!hand?.own)facade(x,z,u,v,eave,1,other&&!abbeyArea?styleOf(other):st,{base,ridge,street,raised,bare:!other||abbeyArea,main:mainSide[id2]?.[0]===w,corner:corner.get(w),tiled:sloped>level*1.5},HOUSES[id2]||measured.names[id2]?.length>1?'':key,!abbeyArea&&!scale)}}
// Kirchen: hohe Fenster je Wandfeld, an Türmen in Stockwerken, oben eine Uhr
function churchPart(x,z,u,v,base,eave,raised){
let l=hypot(u-x,v-z),H=eave-base,rot=atan2(z-v,u-x),at=(m,y,d=.03)=>[(x+u)/2+m*cos(rot)+d*sin(rot),base+y,(z+v)/2-m*sin(rot)+d*cos(rot)]
if(l<2.6||H<4)return
if(H>30&&l<13){for(let f of [.16,.38,.84])churchWindow(...at(0,H*f),rot,Math.min(2,l*.3),Math.min(7,H*.13))
if(l>5){let o=mesh(new T.CircleGeometry(Math.min(1.7,l*.25),40),clock,...at(0,H*.64,.12));o.rotation.y=rot}
for(let f of [.27,.55,.74])put('part',...at(0,H*f,.1),rot,l+.2,.45,.4,0xd9ccae);return}
let n=Math.max(1,Math.round(l/5.6)),s=l/n
for(let j=0;j<n;j++)if(s>2.4)churchWindow(...at((j+.5)*s-l/2,H*.52),rot,Math.min(2.1,s*.4),Math.min(9,H*.5))
if(l>5)for(let j=0;j<=n;j++)put('part',...at(Math.max(-l/2+.3,Math.min(l/2-.3,j*s-l/2)),H/2-.3,.1),rot,.6,H+.6,.3,0xcdbf9f)
put('part',...at(0,H-.3,.16),rot,l+.1,.6,.5,0xd9ccae);if(!raised)put('part',...at(0,.2,.1),rot,l,1.2,.34,0xb5a688)}
// Strassen und Wiesen; was über die Altstadt hinausragt, malen die Kacheln der Quartiere
const clipAt=(p,q,axis,l)=>{let t=(l-p[axis])/(q[axis]-p[axis]);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]}
function clipCore(p,ring){for(let [axis,l,s] of [[0,-345,1],[0,225,-1],[1,-415,1],[1,254,-1]]){let out=[],n=p.length
for(let i=0;i<n;i++){let a=p[i],b=p[(i+1)%n],A=(a[axis]-l)*s>=0,B=(b[axis]-l)*s>=0;if(A)out.push(a);if(A!=B&&(ring||i<n-1))out.push(clipAt(a,b,axis,l))}p=out}return p}
for(let [id,p,b,h,n] of data){
if(p.every(([x,z])=>x< -340||x>220||z< -410||z>250)||b)continue
if(!h){p=clipCore(p,true);if(p.length>2)fill(p,.012,grass);continue}
if(n)roads.push([p,n]);if(['pedestrian','footway','steps','path','cycleway','corridor','platform'].includes(h)||h=='service'&&p.some(([x,z])=>x>-78&&x<96&&z>65&&z<151))continue
p=clipCore(p);let w=h=='service'?2.1:h=='residential'?3:4
for(let j=1;j<p.length;j++){let [x,z]=p[j-1],[u,v]=p[j],a=atan2(v-z,u-x),dx=sin(a)*w,dz=-cos(a)*w;quad(street,[x+dx,0,z+dz],[u+dx,0,v+dz],[u-dx,0,v-dz],[x-dx,0,z-dz],hypot(x-u,z-v)/4,1)}}
quad(abbeyPaving,[-80,0,154],[118,0,154],[118,0,70],[-80,0,70],1,1)
// Laternen und Brunnen an ihren Standorten
function cityFurniture(){
spisergasseFurniture()
for(let [X,Z] of measured.lights){
box(X,2.3,Z,.11,4.6,.11,0x3a3f42,0,slat);box(X,.3,Z,.2,.6,.2,0x3a3f42,0,slat);box(X,4.72,Z,.62,.12,.62,0x2c3033,0,slat);box(X,4.6,Z,.42,.14,.42,0xfff1cf,0,slat);collisions.push([X,Z,.14])}
for(let [X,Z] of measured.hanging){let best=null
for(let i=0;i<12;i++){let a=i*PI/12,e=[1,-1].map(s=>{let d=0;while(d<16&&!footprint(X+s*cos(a)*d,Z-s*sin(a)*d))d+=.25;return d});if(Math.max(...e)<16&&(!best||e[0]+e[1]<best[1]+best[2]))best=[a,...e]}
if(!best)continue
let [a,p,q]=best,m=(p-q)/2;box(X+m*cos(a),6.4,Z-m*sin(a),p+q,.025,.025,0x24282a,a);box(X,6.15,Z,.5,.34,.5,0x2c3033,0,cone);box(X,5.98,Z,.3,.08,.3,0xfff1cf,0,slat)}
for(let [X,Z] of measured.fountains)if(hypot(X-46.81,Z-75.71)>9&&hypot(X+14.42,Z-94)>7){fountain(X,Z,.42);collisions.push([X,Z,1.3])}}
// Spisergasse: Pflaster in Reihen mit hellem Plattenband in der Mitte
const setts=placed(tex(1024,512,(g,f)=>{f(0,0,1024,512,'#6d6963');let N=42,W=1024/N
for(let i=0;i<N;i++)for(let y=-(i%2)*9;y<512;){let h=14+rand()*12,c=118+rand()*44;f(i*W+1.5,y+1.5,W-3,h-3,`rgb(${c|0},${c*.965|0},${c*.9|0})`);f(i*W+3,y+3,W-7,2,'#ffffff1c');y+=h}
for(let y=0;y<512;y+=64){f(492,y+1,40,62,'#a9a59c');f(492,y,40,2,'#5d5953')}grain(g,14)}),0xd6d2cb)
setts.userData={};setts.userData.ground=true;setts.polygonOffset=true;setts.polygonOffsetFactor=setts.polygonOffsetUnits=-4
{let P=[[-27,-40.4],[-15.75,-41.43],[23.93,-42.4],[65.65,-32.71],[79,-26.4],[94,-22.2],[116.84,-5.2],[130.33,-1.2],[145.04,1],[169.31,5.4]],w=6.4,at=P.map(([x,z],i)=>{let [a,b]=P[Math.max(0,i-1)],[c,d]=P[Math.min(P.length-1,i+1)],l=hypot(c-a,d-b);return [x-(d-b)/l*w,z+(c-a)/l*w,x+(d-b)/l*w,z-(c-a)/l*w]}),s=0
for(let i=1;i<P.length;i++){let l=hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]),n=Math.ceil(l/4)
for(let k=0;k<n;k++){let f=at[i-1].map((v,j)=>v+(at[i][j]-v)*k/n),e=at[i-1].map((v,j)=>v+(at[i][j]-v)*(k+1)/n),a=(s+l*k/n)/6.4,b=(s+l*(k+1)/n)/6.4,p=(x,z)=>[x,.01,z]
tri(setts,p(f[0],f[1]),p(e[0],e[1]),p(e[2],e[3]),[0,a,0,b,1,b]);tri(setts,p(f[0],f[1]),p(e[2],e[3]),p(f[2],f[3]),[0,a,1,b,1,a])}
s+=l}}
// Runder Eckerker am Bierfalken
{let w=mainSide['404547804'][0],X=w[2],Z=w[3],b=w[4]+4,t=w[5]-.2,R=1.15,m=HOUSES['404547804'].wall
for(let [r1,r2,y,h,c] of [[R,R,(b+t)/2,t-b,0],[R,.35,b-.4,.8,0],[R+.14,R+.14,t,.25,0x9a9a92],[.1,R+.2,t+.65,1.1,0x6f8a80]]){let o=mesh(new T.CylinderGeometry(r1,r2,h,20),c?mat(null,c):m,X,y,Z);o.receiveShadow=true}
for(let i=0;i<4;i++)for(let a of [-.75,0,.75]){let y=b+.9+i*3.1;if(y<t-1)for(let k of ['pane','frame','sash'])put(k,X+(R+.02)*sin(a),y+.5,Z+(R+.02)*cos(a),a,.62,1.5,1,k=='frame'?0x9a9a92:0xffffff)}}
// Tische, Kleiderständer, Kartenständer und Tafeln vor den Läden der Spisergasse
function spisergasseFurniture(){
for(let [x,z,c] of [[15.5,-44.4,0x4f9a3c],[18.2,-44.3,0x4f9a3c],[20.9,-44.1,0x4f9a3c]])terrasse(x,z,c&&x>17&&x<19,c,true)
for(let [x,z] of [[30.5,-41],[33.6,-40.4],[103.6,-15.6],[105.6,-13.4]])terrasse(x,z,false,0xffffff,true)
let at=(x,z,a)=>(m,y,d,w,h,t,c,geo)=>box(x+m*cos(a)+d*sin(a),y,z-m*sin(a)+d*cos(a),w,h,t,c,a,geo),cloth=[0x2f3f57,0xe3ddd0,0x8a3f3f,0x6f7f6a,0x1f2226,0xc9a56a,0x9fb2c4]
for(let [x,z,a] of [[82.3,-24.6,.22],[85.2,-23.9,.22],[-9,-43.7,.09]]){let p=at(x,z,a);for(let s of [-1,1]){p(s*.75,.75,0,.04,1.5,.04,0x8f9496);p(s*.75,.04,0,.05,.05,.5,0x8f9496)}p(0,1.5,0,1.55,.04,.04,0x8f9496)
for(let i=0;i<14;i++)p(-.66+i*.1,1.05+.03*(i%3),0,.07,.82,.42,cloth[(i*5+(x|0)&63)%7]);collisions.push([x-.4,z,.4],[x+.4,z,.4])}
for(let [x,z] of [[72.6,-25],[73.9,-25.1],[75.2,-25.2]]){let p=at(x,z,x);p(0,.85,0,.05,1.7,.05,0x6f7678);for(let j=0;j<5;j++)for(let k=0;k<4;k++){let b=k*PI/2;at(x,z,x+b)(0,.45+j*.28,.2,.34,.2,.02,pick([0xd8c27a,0x6fa3c4,0xc46f5f,0x7fae78,0xe9e4d6]))}collisions.push([x,z,.3])}
for(let [x,z,a,c] of [[-4.2,-43.6,1.5,0xd9a7b5],[47.5,-41.6,1.8,0xf1efe8],[59,-37.2,1.9,0x2f6f8a],[96.5,-22.6,2.3,0xf1efe8],[110,-5.4,2.2,0x2f6a4a]]){let p=at(x,z,a);p(0,.6,0,.62,1.05,.07,0x2a2c2e);for(let d of [-.045,.045])p(0,.64,d,.53,.86,.015,c);p(0,.04,0,.66,.08,.42,0x2a2c2e);collisions.push([x,z,.3])}}
