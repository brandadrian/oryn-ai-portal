// SANGAL ONE · Gewässer: echte Wasserflächen für alle Flächen der Art "water" in den Kacheln (Weiher, Becken)
// Flacher Wasserspiegel auf Uferhöhe, Ufer leicht vertieft, sanfte Wellen und Glanz im Shader, Wasser sperrt den Weg, stehende Stege (Decks) bleiben begehbar
{
const waterTime={value:0},skyC=[.45,.62,.8]
const waterMat=new T.MeshStandardMaterial({color:0x4d8196,roughness:.1,metalness:0,transparent:true,opacity:.95})
waterMat.onBeforeCompile=s=>{s.uniforms.waterTime=waterTime
s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
s.fragmentShader='uniform float waterTime;varying vec3 vW;\n'+s.fragmentShader
.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec2 q=vW.xz;float tm=waterTime;
vec2 wd=vec2(sin(q.x*.9+tm*.8+sin(q.y*.5+tm*.5)*1.3)+sin(q.y*1.7-tm*1.1+q.x*.3)*.6,cos(q.y*.8-tm*.7+sin(q.x*.6)*1.2)+cos(q.x*1.9+tm*.9)*.6);
normal=normalize(normal+(viewMatrix*vec4(wd.x,0.,wd.y,0.)).xyz*.04);`)
.replace('#include <opaque_fragment>',`#include <opaque_fragment>
float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(${skyC}),fr*.5)+vec3(.9,.95,1.)*.16*smoothstep(.86,1.,sin(q.x*3.1+tm*1.3)*sin(q.y*2.7-tm*1.1+q.x*.4));`)}
// Pegel bekannter Gewässer: gleiche Höhe über Kachelgrenzen hinweg (Ringe sind an der Kachel abgeschnitten)
const known=[]
const ringWorld=(t,r)=>{let o=[];for(let i=0;i<r.length;i+=2)o.push([t.cx+r[i]/100,t.cz+r[i+1]/100]);return o}
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2}
const inside=(p,X,Z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [u,w]=p[i],[r,s]=p[j];if((w>Z)!=(s>Z)&&X<(r-u)*(Z-w)/(s-w)+u)c=!c}return c}
const edgeDist=(p,X,Z)=>{let m=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[j],[c,d]=p[i],dx=c-a,dz=d-b,k=Math.max(0,Math.min(1,((X-a)*dx+(Z-b)*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,hypot(a+dx*k-X,b+dz*k-Z))}return m}
// Wasserflächen einer Kachel: [{outer, holes, level}]
function waterOf(t){
let out=[];for(let [kind,rings] of t.areas){if(kind!='water'||!rings.length)continue
let list=rings.map(r=>ringWorld(t,r)).filter(p=>p.length>2).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a))),outer=list[0];if(!outer)continue
let holes=list.slice(1).filter(h=>inside(outer,...h[0])),level=1e9,hit=null
for(let [X,Z] of outer)level=Math.min(level,tileHeight(t,X,Z))
for(let k of known){if(outer.some(([X,Z])=>k.pts.some(([u,w])=>Math.abs(u-X)<1.5&&Math.abs(w-Z)<1.5))){hit=k;break}}
if(hit)level=hit.level;else known.push({pts:outer,level})
if(hit)hit.pts=hit.pts.concat(outer)
out.push({outer,holes,level})}
return out}
tileHooks.push((t,phase)=>{
if(phase==0){
t.water=waterOf(t);if(!t.water.length)return
// Gelände: im Wasser vertiefen, am Rand mindestens bis knapp unter den Spiegel heben
let {step,n}=districts
for(let w of t.water){let xs=w.outer.map(p=>p[0]),zs=w.outer.map(p=>p[1]),x0=Math.min(...xs)-7,x1=Math.max(...xs)+7,z0=Math.min(...zs)-7,z1=Math.max(...zs)+7
for(let j=0;j<n;j++)for(let i=0;i<n;i++){let X=t.x0+i*step,Z=t.z0+j*step;if(X<x0||X>x1||Z<z0||Z>z1)continue
let k=j*n+i,h=t.ground[k]/100,wet=inside(w.outer,X,Z)&&!w.holes.some(q=>inside(q,X,Z))
if(wet)t.ground[k]=Math.round(Math.min(h,w.level-.8)*100)
else if(h<w.level-.15&&edgeDist(w.outer,X,Z)<6)t.ground[k]=Math.round((w.level-.15)*100)}}}
else if(t.water?.length){
let pos=[];for(let w of t.water){let pts=[...w.outer,...w.holes.flat()],V=p=>p.map(([x,z])=>new T.Vector2(x,z))
for(let tr of T.ShapeUtils.triangulateShape(V(w.outer),w.holes.map(V))){for(let i of tr){let [x,z]=pts[i];pos.push(x,w.level,z)}}
// Wasser sperrt den Weg
let xs=w.outer.map(p=>p[0]),zs=w.outer.map(p=>p[1]);t.solids.push([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),Float32Array.from(w.outer.flat())])}
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3==1?1:0),3))
let o=mesh(g,waterMat,0,0,0,t.group);o.castShadow=o.receiveShadow=false;o.userData.shared=false;o.frustumCulled=true
o.onBeforeRender=()=>{waterTime.value=performance.now()/1000}}})
// Nächstes Ufer: Punkt auf dem Ring, Richtung ins Wasser (nx,nz) und Wasserhöhe; für Stege, Bänke, Schilf
window.waterShore=(t,X,Z,maxD=40)=>{let best=null
for(let w of t.water||[]){let p=w.outer;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[j],[c,d]=p[i],dx=c-a,dz=d-b,l=hypot(dx,dz)||1,k=Math.max(0,Math.min(1,((X-a)*dx+(Z-b)*dz)/(l*l))),qx=a+dx*k,qz=b+dz*k,e=hypot(qx-X,qz-Z)
if(e<maxD&&(!best||e<best.d)){let nx=-dz/l,nz=dx/l;if(!inside(p,qx+nx*1.5,qz+nz*1.5)){nx=-nx;nz=-nz}best={x:qx,z:qz,nx,nz,d:e,level:w.level,w,tx:dx/l,tz:dz/l}}}}
return best}
window.waterInside=(w,X,Z,margin=0)=>inside(w.outer,X,Z)&&!w.holes.some(q=>inside(q,X,Z))&&edgeDist(w.outer,X,Z)>=margin
// Stege und Flosse: begehbare Rechtecke über dem Wasser. waterDeck(t, Mitte x, z, halbe Länge, halbe Breite, Winkel, Höhe)
window.waterDeck=(t,x,z,hl,hw,a,y)=>{(t.decks||(t.decks=[])).push({x,z,hl,hw,c:cos(a),s:sin(a),y})}
const onDeck=(t,X,Z)=>t.decks?.find(d=>{let u=X-d.x,v=Z-d.z;return Math.abs(u*d.c-v*d.s)<d.hl&&Math.abs(u*d.s+v*d.c)<d.hw})
const baseSolid=districtSolid,baseGround=districtGround
districtSolid=function(X,Z){let t=districts.tiles.get(tileKey(X,Z));if(t?.decks&&onDeck(t,X,Z))return false;return baseSolid(X,Z)}
districtGround=function(X,Z){let t=districts.tiles.get(tileKey(X,Z));if(t?.ground&&t.decks){let d=onDeck(t,X,Z);if(d)return d.y}return baseGround(X,Z)}
}
