// SANGAL ONE · Echte Altstadt: Häuser mit vermessener Form (swisstopo), Fassaden aus dem Baukasten, Strassen aus OSM
const TILE_TINTS=[0xdf9c7a,0xc98a6a,0xb77c62,0xd2a184].map(c=>{let m=mat(roof.map,c);m.userData.placed=true;return m})
const flatRoof=placed(plasterTex(30),0x8f8d86),copperRoof=placed(plasterTex(18),0x6f9a8b)
function shapeTris(from,count,each){let s=measured.shapes;for(let i=from;i<from+count;i++){let q=i*9,p=[0,3,6].map(k=>[s[q+k]/50,s[q+k+1]/50,s[q+k+2]/50]),[a,b,c]=p
let e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=hypot(...n);if(l>1e-4)each(p,n.map(v=>v/l))}}
{let kebap=null,near=9
for(let h of measured.houses)for(let w of h[6]){let d=hypot((w[0]+w[2])/2+144.55,(w[1]+w[3])/2+128.14);if(w[7]&&!w[9]&&hypot(w[0]-w[2],w[1]-w[3])>3.5&&d<near){near=d;kebap=w}}
if(kebap)kebap[9]='kebap'}
let roofAt=0,wallAt=measured.roofs
for(let [id,church,X,Z,nr,nw,parts] of measured.houses){
let abbeyArea=X>-75&&X<125&&Z>40&&Z<215,scale=id=='99877754',st=houseStyle(id,abbeyArea||scale),tile=TILE_TINTS[Math.floor(dice(+id+5)()*4)]
if(scale)st.shutter=0x8c2b2b
let wallMat=church?churchWall:st.wall
shapeTris(roofAt,nr,(p,n)=>{
let slope=hypot(n[0],n[2]),m=church&&p[0][1]-ground(X,Z)>34?copperRoof:slope<.2?flatRoof:tile,ux=slope>.02?-n[2]/slope:1,uz=slope>.02?n[0]/slope:0,k=m==tile?2.2:3
tri(m,...p,p.flatMap(([x,y,z])=>[(x*ux+z*uz)/k,slope<.2?(x*uz-z*ux)/k:y/Math.max(slope,.3)/k]))})
shapeTris(wallAt,nw,(p,n)=>{let l=hypot(n[0],n[2])||1;tri(wallMat,...p,p.flatMap(([x,y,z])=>[(x*n[2]-z*n[0])/l/3,y/3]))})
roofAt+=nr;wallAt+=nw
for(let [x,z,u,v,base,eave,ridge,street,raised,key] of parts){
if(church)churchPart(x,z,u,v,base,eave,raised)
else facade(x,z,u,v,eave,1,st,{base,ridge,street,raised,bare:true},key,!abbeyArea&&!scale)}}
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
// Strassen und Wiesen
for(let [id,p,b,h,n] of data){
if(p.every(([x,z])=>x< -340||x>220||z< -410||z>250)||b)continue
if(!h){fill(p,.012,grass);continue}
if(n)roads.push([p,n]);if(['pedestrian','footway','steps','path','cycleway','corridor','platform'].includes(h)||h=='service'&&p.some(([x,z])=>x>-78&&x<96&&z>65&&z<151))continue
let w=h=='service'?2.1:h=='residential'?3:4
for(let j=1;j<p.length;j++){let [x,z]=p[j-1],[u,v]=p[j],a=atan2(v-z,u-x),dx=sin(a)*w,dz=-cos(a)*w;quad(street,[x+dx,0,z+dz],[u+dx,0,v+dz],[u-dx,0,v-dz],[x-dx,0,z-dz],hypot(x-u,z-v)/4,1)}}
quad(abbeyPaving,[-80,0,154],[118,0,154],[118,0,70],[-80,0,70],1,1)
// Laternen und Brunnen an ihren Standorten
function cityFurniture(){
for(let [X,Z] of measured.lights){
box(X,2.3,Z,.11,4.6,.11,0x3a3f42,0,slat);box(X,.3,Z,.2,.6,.2,0x3a3f42,0,slat);box(X,4.72,Z,.62,.12,.62,0x2c3033,0,slat);box(X,4.6,Z,.42,.14,.42,0xfff1cf,0,slat);collisions.push([X,Z,.14])}
for(let [X,Z] of measured.hanging){let best=null
for(let i=0;i<12;i++){let a=i*PI/12,e=[1,-1].map(s=>{let d=0;while(d<16&&!footprint(X+s*cos(a)*d,Z-s*sin(a)*d))d+=.25;return d});if(Math.max(...e)<16&&(!best||e[0]+e[1]<best[1]+best[2]))best=[a,...e]}
if(!best)continue
let [a,p,q]=best,m=(p-q)/2;box(X+m*cos(a),6.4,Z-m*sin(a),p+q,.025,.025,0x24282a,a);box(X,6.15,Z,.5,.34,.5,0x2c3033,0,cone);box(X,5.98,Z,.3,.08,.3,0xfff1cf,0,slat)}
for(let [X,Z] of measured.fountains)if(hypot(X-46.81,Z-75.71)>9&&hypot(X+14.42,Z-94)>7){fountain(X,Z,.42);collisions.push([X,Z,1.3])}}
