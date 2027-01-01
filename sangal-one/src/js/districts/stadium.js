// SANGAL ONE · Fussballstadion in Winkeln (grün-weiss) mit Einkaufsarena im Sockel, begehbar bis aufs Spielfeld
// Das vermessene Haus wird ausgeblendet, das Stadion hier auf demselben Grundriss neu gebaut.
{
const Y0=-11.65,CX=-5387.22,CZ=1796.02,ANG=23*PI/180,CO=cos(ANG),SI=sin(ANG)
const HOUSE='9094091',KEYS=['-26,11','-26,10','-25,10','-25,11']
QUARTER_HOUSES[HOUSE]={hide:true}
// Längsachse u des Spielfelds, Querachse v; Höhe y absolut
const WP=(u,v)=>[CX+u*CO+v*SI,CZ-u*SI+v*CO],LOC=(X,Z)=>[(X-CX)*CO-(Z-CZ)*SI,(X-CX)*SI+(Z-CZ)*CO]
const PT=(u,v,y)=>{let [X,Z]=WP(u,v);return [X,y,Z]}
// Aussenumriss [u,v,Höhe des Bodens davor]: Tor im Osten zuerst
const OUT=[[83.2,-3,-11.4],[83.2,3,-11.4],[83.1,31.8,-11.4],[81,38,-11.4],[76,41.5,-11.4],[73.4,45,-11.4],[70.6,49,-11.4],[66,53,-11.4],[62,55.3,-11.4],[50,59,-11.4],[43,60.5,-11.4],[35,61.6,-11.4],[25.3,62.8,-11.5],[-3.3,62.8,-11.5],[-11.5,62.7,-13.8],[-18.7,62.6,-15],[-25.5,61.6,-16],[-32.4,60.3,-16.8],[-40,58.5,-16.4],[-47.5,56.4,-15.5],[-58,52.5,-13],[-68.4,48.7,-11.7],[-75,45.6,-11.6],[-81.3,42.3,-11.6],[-83.2,32.6,-11.65],[-82.8,-32.9,-11.65],[-81,-42,-11.65],[-76.7,-50.8,-11.9],[-69.8,-57.2,-11.3],[-63.9,-60.1,-14.2],[-52,-62.8,-18.3],[52.5,-62.8,-16.9],[62,-60.5,-13.5],[70,-56.3,-12],[77.5,-50.5,-11.4],[81.6,-40.5,-11.3]]
const N=OUT.length,HA=59.2,HB=39.4,HC=9
// Innere Kante (Spielfeldrand) entlang des Strahls vom Mittelpunkt
const IN=OUT.map(([u,v],i)=>{if(i<2)return [HA,v];let s=Math.min(HA/Math.abs(u||1e-6),HB/Math.abs(v||1e-6),(HA+HB-HC)/(Math.abs(u)+Math.abs(v)));return [u*s,v*s]})
// Höhenprofil der Tribüne über dem Spielfeld: [t von innen 0 bis aussen 1, Höhe, Art]
const PROF=[[0,1.1],[.36,8.2],[.43,8.2],[.43,10.8],[.47,10.8],[1,19]],ROOF_O=22.15,ROOF_I=22.8,TOP_O=22.85,TOP_I=23.6,TUN=4.6,GATE_V=3
const RAKE=t=>{for(let k=1;k<PROF.length;k++)if(t<=PROF[k][0]+1e-9&&PROF[k][0]>PROF[k-1][0]){let [a,h]=PROF[k-1],[b,H]=PROF[k];return h+(H-h)*(t-a)/(b-a)}return 19}
const gold=0x0b7a3e,weiss=0xf4f4ef,stahl=0x2a2f33
let mt=null
function materials(){if(mt)return mt
const shaped=(map,o={})=>new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.9,...o})
// Sitze: grün mit weissem Muster, Reihen mit dunklen Stufenkanten
const seatCell=(g,f,x,y,w,h,c)=>{f(x,y,16,16,'#0b2b1a');f(x+1,y+1,14,9,c);f(x+1,y+10,14,3,c=='#f2f2ec'?'#c5c7c0':'#075c2d')}
const seats=shaped(tex(128,128,(g,f)=>{for(let r=0;r<8;r++)for(let c=0;c<8;c++)seatCell(g,f,c*16,r*16,0,0,((c+r*3)%8==0||(c*5+r*2)%11==0)?'#f2f2ec':(rand()<.04?'#ecece6':'#0b8a44'));grain(g,14)}),{roughness:.7})
const lettered=shaped(tex(1024,256,(g,f)=>{for(let r=0;r<32;r++)for(let c=0;c<200;c++){let x=c*5.12,y=r*8;f(x,y,5.2,8,'#0b2b1a');f(x+.6,y+.8,4,5,rand()<.05?'#f2f2ec':'#0b8a44')}
g.fillStyle='#f4f4ef';g.font='bold 104px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('ST. GALLEN',512,256*(1-.73),760)
g.globalCompositeOperation='multiply';for(let y=0;y<256;y+=8)f(0,y,1024,1,'#999');g.globalCompositeOperation='source-over';grain(g,10)}),{roughness:.7})
lettered.map.wrapS=lettered.map.wrapT=T.ClampToEdgeWrapping
const concrete=shaped(plasterTex(12)),clad=shaped(tex(128,128,(g,f)=>{f(0,0,128,128,'#c4c9cb');for(let y=0;y<128;y+=8){f(0,y,128,2,'#7d8487');f(0,y+2,128,1,'#e6eaeb')}for(let x=0;x<128;x+=32)f(x,0,2,128,'#9aa1a4');grain(g,9)}),{roughness:.45,metalness:.25}),roofM=shaped(tex(128,128,(g,f)=>{f(0,0,128,128,'#f0f1ee');for(let x=0;x<128;x+=32)f(x,0,2,128,'#c3c7c4');for(let y=0;y<128;y+=32)f(0,y,128,1,'#d4d7d4');grain(g,8)}),{roughness:.55})
const glass=shaped(tex(64,64,(g,f)=>{let l=g.createLinearGradient(0,0,0,64);l.addColorStop(0,'#7a98a8');l.addColorStop(1,'#33454f');f(0,0,64,64,l);f(0,0,2,64,'#dfe6e8');f(0,30,64,2,'#dfe6e8')}),{roughness:.25,metalness:.2})
const boards=shaped(tex(512,32,(g,f)=>{f(0,0,512,32,'#0b7a3e');g.fillStyle='#f4f4ef';g.font='bold 20px Arial';g.textAlign='center';g.fillText('ST. GALLEN',128,23);f(256,0,256,32,'#f4f4ef');g.fillStyle='#0b7a3e';g.fillText('ST. GALLEN',384,23);f(0,0,512,2,'#ffffff')}),{roughness:.6})
// Spielfeld samt Umlauf: 10,8 Pixel je Meter, Mähstreifen, Linien
const K=10.8,pitch=new T.MeshStandardMaterial({roughness:.95,side:T.DoubleSide,map:(()=>{let t=tex(1280,852,(g,f,w,h)=>{f(0,0,w,h,'#3f7a30');let px=(w-105*K)/2,py=(h-68*K)/2
for(let i=0;i<14;i++)f(px+i*7.5*K,py,7.5*K,68*K,i%2?'#5c9d40':'#67aa48')
f(px-3*K,py-3*K,111*K,3*K,'#467f33');f(px-3*K,py+68*K,111*K,3*K,'#467f33');f(px-3*K,py,3*K,68*K,'#467f33');f(px+105*K,py,3*K,68*K,'#467f33');grain(g,14)
g.strokeStyle='#f6f6f0';g.lineWidth=.16*K;let X=px,Y=py,R=(a,b,c,d)=>g.strokeRect(X+a*K,Y+b*K,c*K,d*K)
R(0,0,105,68);R(52.5,0,0,68);R(0,13.84,16.5,40.32);R(88.5,13.84,16.5,40.32);R(0,24.84,5.5,18.32);R(99.5,24.84,5.5,18.32)
g.beginPath();g.arc(X+52.5*K,Y+34*K,9.15*K,0,7);g.stroke();g.beginPath();g.arc(X+11*K,Y+34*K,9.15*K,-.93,.93);g.stroke();g.beginPath();g.arc(X+94*K,Y+34*K,9.15*K,PI-.93,PI+.93);g.stroke()
g.fillStyle='#f6f6f0';for(let [a,b] of [[52.5,34],[11,34],[94,34]]){g.beginPath();g.arc(X+a*K,Y+b*K,.28*K,0,7);g.fill()}
});t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=8;return t})()})
const net=new T.MeshBasicMaterial({transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false})
const screen=new T.MeshBasicMaterial({map:tex(512,192,(g,f)=>{f(0,0,512,192,'#10161a');f(8,8,496,176,'#0d2a1a');g.fillStyle='#f4f4ef';g.font='bold 52px Arial';g.textAlign='center';g.fillText('ST. GALLEN',256,72);g.fillStyle='#ffd24a';g.font='bold 74px Arial';g.fillText('0 : 0',256,158)}),side:T.DoubleSide})
const signGreen=new T.MeshBasicMaterial({map:tex(1024,128,(g,f)=>{f(0,0,1024,128,'#0b7a3e');f(0,0,1024,6,'#f4f4ef');f(0,122,1024,6,'#f4f4ef');g.fillStyle='#f4f4ef';g.font='bold 86px Arial';g.textAlign='center';g.fillText('ST. GALLEN',512,98)}),side:T.DoubleSide})
const signArena=new T.MeshBasicMaterial({map:tex(1024,96,(g,f)=>{f(0,0,1024,96,'#23292c');g.fillStyle='#f4f4ef';g.font='bold 60px Arial';g.textAlign='center';g.fillText('SHOPPING ARENA',512,70)}),side:T.DoubleSide})
const roofLetters=new T.MeshBasicMaterial({transparent:true,alphaTest:.4,side:T.DoubleSide,map:tex(1024,64,(g,f)=>{g.fillStyle='#f4f4ef';g.font='bold 58px Arial';g.textAlign='center';g.fillText('S T .   G A L L E N',512,52)})})
return mt={roofLetters,seats,lettered,concrete,clad,roofM,glass,boards,pitch,net,screen,signGreen,signArena}}
// Flächen je Material sammeln
function builder(){let lots=new Map,C=new Map,col=c=>C.get(c)||(C.set(c,new T.Color(c)),C.get(c))
let tri=(M,c,A,B,D,a,b,d)=>{let L=lots.get(M);if(!L)lots.set(M,L={p:[],u:[],c:[]});let k=col(c);for(let [q,w] of [[A,a],[B,b],[D,d]]){L.p.push(...q);L.u.push(...w);L.c.push(k.r,k.g,k.b)}}
return {quad(M,c,A,B,C2,D,a,b,c2,d){tri(M,c,A,B,C2,a,b,c2);tri(M,c,A,C2,D,a,c2,d)},flush(group){for(let [M,L] of lots){let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(L.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(L.u,2));g.setAttribute('color',new T.Float32BufferAttribute(L.c,3));g.computeVertexNormals();mesh(g,M,0,0,0,group)}}}}
// Boden im Spielfeld und im Spielertunnel eben legen, damit man dort laufen kann
function flatten(t){let {step,n}=districts,ch=false,g=t.floor?.geometry,pos=g?.attributes.position
for(let j=0;j<n;j++)for(let i=0;i<n;i++){let X=t.x0+i*step,Z=t.z0+j*step,[u,v]=LOC(X,Z);if(Math.abs(u)>150||Math.abs(v)>80)continue
let w=0;if(Math.abs(u)<=HA+5&&Math.abs(v)<=HB+5)w=1
else if(u>HA-6&&Math.abs(v)<=GATE_V+3.5){w=u<=92?1:Math.max(0,1-(u-92)/20)}
if(!w)continue
let k=j*n+i,h=t.ground[k]/100;t.ground[k]=Math.round((Y0+(h-Y0)*(1-w))*100);ch=true;pos?.setY(k,t.ground[k]/100)}
if(ch&&pos){pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()}}
// Vermessene Umrisse des Hauses entfernen und eigene Hindernisse einsetzen
function solids(t){
// Eigene Umrisse des Hauses nach Kennung, fremde Kacheln reichen es als Umriss herein (nach Lage)
let idx=0,own=[];for(let h of t.houses){if(h.id==HOUSE)own.push([idx,idx+h.f.length]);idx+=h.f.length}
let inBox=b=>{let r=b[4],X=0,Z=0,m=r.length/2;for(let i=0;i<r.length;i+=2){X+=r[i];Z+=r[i+1]}let [u,v]=LOC(X/m,Z/m);return Math.abs(u)<=100&&Math.abs(v)<=70||u>=-142&&u<=-82&&v>=-63&&v<=16}
// Schmale Dreiecke eines Nachbarhauses vor dem Tor weg
let edge=b=>{let r=b[4],X=0,Z=0,m=r.length/2;for(let i=0;i<r.length;i+=2){X+=r[i];Z+=r[i+1]}let [u,v]=LOC(X/m,Z/m);return u>82&&u<135&&Math.abs(v)<=22}
t.solids=t.solids.filter((b,k)=>!(own.some(([a,c])=>k>=a&&k<c)||k>=idx&&inBox(b)||edge(b)))
let add=r=>{let xs=r.filter((_,i)=>!(i&1)),zs=r.filter((_,i)=>i&1);t.solids.push([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),r])}
for(let i=1;i<N;i++){let k=(i+1)%N;add([...WP(...OUT[i]),...WP(...OUT[k]),...WP(...IN[k]),...WP(...IN[i])])}
add([...WP(-140,-61),...WP(-83,-61),...WP(-83,14),...WP(-140,14)])
// Bäume und Pfosten im Stadion weg
t.trunks=t.trunks.filter(([X,Z])=>{let [u,v]=LOC(X,Z);return !(Math.abs(u)<=90&&Math.abs(v)<=68||u>=-145&&u<=-80&&v>=-65&&v<=18)})
if(t.leaves){let z=new T.Matrix4().makeScale(0,0,0);t.trees.forEach(([a,b],i)=>{let [u,v]=LOC(t.cx+a/100,t.cz+b/100);if(Math.abs(u)<=90&&Math.abs(v)<=68||u>=-145&&u<=-80&&v>=-65&&v<=18){for(let o of Object.values(t.leaves)){o.setMatrixAt(i,z);o.instanceMatrix.needsUpdate=true}}})}}
for(let key of KEYS)landmark(key,(t,group)=>{flatten(t);solids(t);if(key=='-26,11')build(t,group)})

function build(t,group){
let M=materials(),B=builder(),conc=0xb9b9b3,cc=0xcfcfc8,cum=[0],cumI=[0]
for(let i=1;i<=N;i++){let a=OUT[i-1],b=OUT[i%N],c=IN[i-1],d=IN[i%N];cum.push(cum[i-1]+hypot(a[0]-b[0],a[1]-b[1]));cumI.push(cumI[i-1]+hypot(c[0]-d[0],c[1]-d[1]))}
const pt=(i,t,y)=>{let q=IN[i],p=OUT[i];return PT(q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t,y)}
const sx=(i,t)=>cumI[i]*(1-t)+cum[i]*t
// Länge entlang der Rampe bis t, für die Reihen der Sitztextur
const SL=t=>{let s=0;for(let k=1;k<PROF.length;k++){let [a,h]=PROF[k-1],[b,H]=PROF[k];if(t<=a)break;let e=Math.min(t,b);s+=hypot((e-a)*24,(H-h)*(e-a)/(b-a||1))}return s}
const Q=(M0,c,A,Bq,C2,D,a,b,c2,d)=>B.quad(M0,c,A,Bq,C2,D,a,b,c2,d)
for(let i=0;i<N;i++){let k=(i+1)%N,gate=i==0,kk=i+1
const letter=OUT[i][1]<-55&&OUT[k][1]<-55&&Math.abs(OUT[i][0])<=53&&Math.abs(OUT[k][0])<=53
const band=(M0,c,t0,t1,y0,y1,seat)=>{let uv=seat&&letter?[[i,t0],[i,t1],[k,t1],[k,t0]].map(([j,t])=>[(IN[j][0]+(OUT[j][0]-IN[j][0])*t)/100+.5,t]):seat?[[sx(i,t0)/4,SL(t0)/6.4],[sx(i,t1)/4,SL(t1)/6.4],[sx(kk,t1)/4,SL(t1)/6.4],[sx(kk,t0)/4,SL(t0)/6.4]]:[[sx(i,t0)/4,t0*6],[sx(i,t1)/4,t1*6],[sx(kk,t1)/4,t1*6],[sx(kk,t0)/4,t0*6]]
Q(M0,c,pt(i,t0,Y0+y0),pt(i,t1,Y0+y1),pt(k,t1,Y0+y1),pt(k,t0,Y0+y0),...uv)}
if(!gate){
band(letter?M.lettered:M.seats,0xffffff,0,.36,1.1,8.2,1);band(M.concrete,conc,.36,.43,8.2,8.2)
Q(M.glass,0xffffff,pt(i,.43,Y0+8.2),pt(i,.43,Y0+10.8),pt(k,.43,Y0+10.8),pt(k,.43,Y0+8.2),[sx(i,.43)/3,0],[sx(i,.43)/3,1],[sx(kk,.43)/3,1],[sx(kk,.43)/3,0])
band(M.concrete,conc,.43,.47,10.8,10.8);band(letter?M.lettered:M.seats,0xffffff,.47,1,10.8,19,1)
// Brüstung am Spielfeldrand und Rückwand der Ränge
Q(M.boards,0xffffff,pt(i,0,Y0),pt(i,0,Y0+1.1),pt(k,0,Y0+1.1),pt(k,0,Y0),[cumI[i]/6,0],[cumI[i]/6,1],[cumI[kk]/6,1],[cumI[kk]/6,0])
Q(M.concrete,0xa9aaa4,pt(i,1,Y0+19),pt(i,1,Y0+ROOF_O),pt(k,1,Y0+ROOF_O),pt(k,1,Y0+19),[cum[i]/4,0],[cum[i]/4,1],[cum[kk]/4,1],[cum[kk]/4,0])}
else{
// Spielertunnel: Boden, Wände und Decke
let top=t=>Math.max(TUN,RAKE(t)),ts=[0,.15,.3,.45,.6,.75,1],ux=a=>HA+(83.2-HA)*a
Q(M.concrete,0x9b9b96,PT(HA,-GATE_V,Y0+.03),PT(83.2,-GATE_V,Y0+.03),PT(83.2,GATE_V,Y0+.03),PT(HA,GATE_V,Y0+.03),[0,0],[6,0],[6,1],[0,1])
for(let q=1;q<ts.length;q++){let a=ts[q-1],b=ts[q]
for(let s of [-1,1])Q(M.concrete,cc,PT(ux(a),s*GATE_V,Y0),PT(ux(b),s*GATE_V,Y0),PT(ux(b),s*GATE_V,Y0+top(b)),PT(ux(a),s*GATE_V,Y0+top(a)),[a*5,0],[b*5,0],[b*5,top(b)/4],[a*5,top(a)/4])
Q(M.concrete,conc,PT(ux(a),-GATE_V,Y0+top(a)),PT(ux(b),-GATE_V,Y0+top(b)),PT(ux(b),GATE_V,Y0+top(b)),PT(ux(a),GATE_V,Y0+top(a)),[a*5,0],[b*5,0],[b*5,1],[a*5,1])}}
// Dach: Oberseite, Unterseite und innere Randblende
Q(M.roofM,0xa9aeb1,pt(i,1,Y0+TOP_O),pt(k,1,Y0+TOP_O),pt(k,0,Y0+TOP_I),pt(i,0,Y0+TOP_I),[cum[i]/6,1],[cum[kk]/6,1],[cumI[kk]/6,0],[cumI[i]/6,0])
Q(M.roofM,0x474d51,pt(i,1,Y0+ROOF_O),pt(k,1,Y0+ROOF_O),pt(k,0,Y0+ROOF_I),pt(i,0,Y0+ROOF_I),[cum[i]/6,1],[cum[kk]/6,1],[cumI[kk]/6,0],[cumI[i]/6,0])
Q(M.roofM,0x6a7074,pt(i,0,Y0+ROOF_I),pt(k,0,Y0+ROOF_I),pt(k,0,Y0+TOP_I),pt(i,0,Y0+TOP_I),[0,0],[1,0],[1,1],[0,1])}
// Aussenwand: Sockel, Ladenband, Verkleidung, grünes Band, Randblende
const out=(p,f=1.001)=>[p[0]*f,p[1]*f]
for(let i=0;i<N;i++){let k=(i+1)%N,kk=i+1,[u0,v0,b0]=OUT[i],[u1,v1,b1]=OUT[k],L=cum[kk]-cum[i],gate=i==0,shop=b0>-12.3&&b1>-12.3,glassTop=Y0+5.2
const seg=(M0,c,ya,yb,s=4,f=1)=>Q(M0,c,PT(u0*f,v0*f,ya),PT(u1*f,v1*f,ya),PT(u1*f,v1*f,yb),PT(u0*f,v0*f,yb),[cum[i]/s,ya/s],[cum[kk]/s,ya/s],[cum[kk]/s,yb/s],[cum[i]/s,yb/s])
if(gate)seg(M.clad,0xffffff,Y0+TUN,10.5)
else{seg(M.concrete,0x9a9a94,-22,shop?Y0+.3:glassTop)
if(shop){let n=Math.max(1,Math.round(L/5));Q(shopGlasses[i%6],0xffffff,PT(u0,v0,Y0+.3),PT(u1,v1,Y0+.3),PT(u1,v1,glassTop),PT(u0,v0,glassTop),[0,0],[n,0],[n,1],[0,1])}
seg(v0>50&&v1>50&&u0<52&&u1>-5?M.glass:M.clad,0xffffff,glassTop,10.5)
seg(M.concrete,gold,Y0+14.9,Y0+15.9,4,1.0008)}
seg(M.roofM,0x5b6166,10.5,Y0+TOP_O)}
// Schriftzug auf dem Dachrand der Südseite
Q(M.roofLetters,0xffffff,PT(-14,63,Y0+TOP_O+.2),PT(38,63,Y0+TOP_O+.2),PT(38,63,Y0+TOP_O+3.4),PT(-14,63,Y0+TOP_O+3.4),[0,0],[1,0],[1,1],[0,1])
// Aufschriften: über dem Tor im Osten, Laden-Schild an der Südseite
Q(M.signGreen,0xffffff,PT(83.5,9,Y0+8.2),PT(83.5,-9,Y0+8.2),PT(83.5,-9,Y0+10.3),PT(83.5,9,Y0+10.3),[0,0],[1,0],[1,1],[0,1])
Q(M.signArena,0xffffff,PT(-2,62.95,Y0+5.4),PT(24,62.95,Y0+5.4),PT(24,62.95,Y0+7),PT(-2,62.95,Y0+7),[0,0],[1,0],[1,1],[0,1])
// Anbau im Westen (Kassen, Fanshop): Ladenband, Verkleidung, Dachrand
const annex=(ua,ub,va,vb,top)=>{for(let [a,b,c,d] of [[ua,va,ub,va],[ub,va,ub,vb],[ub,vb,ua,vb],[ua,vb,ua,va]]){let L=hypot(c-a,d-b),n=Math.max(1,Math.round(L/5)),h=(top-Y0-5.2)/4
Q(M.concrete,0x9a9a94,PT(a,b,-22),PT(c,d,-22),PT(c,d,Y0+.3),PT(a,b,Y0+.3),[0,0],[1,0],[1,1],[0,1])
Q(shopGlasses[(n+3)%6],0xffffff,PT(a,b,Y0+.3),PT(c,d,Y0+.3),PT(c,d,Y0+5.2),PT(a,b,Y0+5.2),[0,0],[n,0],[n,1],[0,1])
Q(M.clad,0xffffff,PT(a,b,Y0+5.2),PT(c,d,Y0+5.2),PT(c,d,top),PT(a,b,top),[0,0],[L/4,0],[L/4,h],[0,h])
Q(M.roofM,0x5b6166,PT(a,b,top),PT(c,d,top),PT(c,d,top+.7),PT(a,b,top+.7),[0,0],[1,0],[1,1],[0,1])}
Q(M.roofM,0x9a9fa2,PT(ua,va,top),PT(ub,va,top),PT(ub,vb,top),PT(ua,vb,top),[0,0],[4,0],[4,4],[0,4])}
annex(-140,-99,-61,14,7.02);annex(-99,-83,-58,14,7.02)
B.flush(group)
// Spielfeld mit Umlauf
let P2=builder(),q=(u,v)=>PT(u,v,Y0+.05);P2.quad(M.pitch,0xffffff,q(-HA,-HB),q(HA,-HB),q(HA,HB),q(-HA,HB),[0,1],[1,1],[1,0],[0,0]);P2.flush(group)
// Tore mit Netz
let B3=builder()
for(let s of [-1,1]){let u=52.5*s,d=2.3*s,h=2.44
for(let v of [-3.66,3.66])put('part',...PT(u,v,Y0+h/2),ANG,.12,h,.12,0xf6f6f0)
put('part',...PT(u,0,Y0+h),ANG,.12,.12,7.44,0xf6f6f0)
B3.quad(M.net,0xffffff,PT(u+d,-3.66,Y0),PT(u+d,3.66,Y0),PT(u+d,3.66,Y0+h-.3),PT(u+d,-3.66,Y0+h-.3),[0,0],[6,0],[6,2],[0,2])
for(let v of [-3.66,3.66])B3.quad(M.net,0xffffff,PT(u,v,Y0),PT(u+d,v,Y0),PT(u+d,v,Y0+h-.3),PT(u,v,Y0+h),[0,0],[2,0],[2,2],[0,2])
B3.quad(M.net,0xffffff,PT(u,-3.66,Y0+h),PT(u,3.66,Y0+h),PT(u+d,3.66,Y0+h-.3),PT(u+d,-3.66,Y0+h-.3),[0,0],[6,0],[6,2],[0,2])}
B3.flush(group)
// Trainerbänke
for(let u of [-9,9]){put('part',...PT(u,38.55,Y0+1.1),ANG,9,2.2,.12,0x2c3236);put('part',...PT(u,37.2,Y0+2.25),ANG,9.4,.14,2.2,0x9fb4bd);for(let s of [-1,1])put('part',...PT(u+s*4.4,37.6,Y0+1.1),ANG,.12,2.2,1.9,0x2c3236);put('part',...PT(u,37.8,Y0+.45),ANG,8,.14,.5,gold);put('part',...PT(u,38.1,Y0+.8),ANG,8,.5,.14,gold)}
// Eckfahnen
for(let [u,v] of [[-52.5,-34],[52.5,-34],[52.5,34],[-52.5,34]]){put('part',...PT(u,v,Y0+.75),0,.05,1.5,.05,0xf6f6f0);put('part',...PT(u,v,Y0+1.3),ANG,.4,.3,.02,0xf2c232)}
// Dachträger unter dem Dach und Lampen am inneren Dachrand
for(let i=1;i<N;i++){let a=pt(i,1,Y0+ROOF_O-.35),b=pt(i,0,Y0+ROOF_I-.4),dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz),rot=atan2(-dz,dx)
put('part',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,rot,l,.55,.4,stahl,atan2(b[1]-a[1],l))
put('part',b[0],b[1]-.3,b[2],rot,.8,.5,.9,0xfff4cc)}
// Pfeiler aussen
for(let i=2;i<N;i++){let [u,v,b]=OUT[i];put('part',...PT(u*1.004,v*1.004,(b+Y0+TOP_O)/2),ANG,.7,Y0+TOP_O-b,.9,0xe9e9e4)}
// Anzeigetafeln an den Schmalseiten
for(let s of [-1,1]){let u=(HA-3)*s,y0=Y0+15.6,y1=Y0+20.8,w=7,S=builder();S.quad(M.screen,0xffffff,PT(u,-w*s,y0),PT(u,w*s,y0),PT(u,w*s,y1),PT(u,-w*s,y1),[0,0],[1,0],[1,1],[0,1]);S.flush(group)
put('part',...PT(u+.35*s,0,(y0+y1)/2),ANG,.5,y1-y0+.6,w*2+.6,0x2c3236);for(let v of [-w+1,w-1])put('part',...PT(u+.35*s,v,(y1+Y0+22.6)/2),ANG,.15,Y0+22.6-y1,.15,stahl)}
// Tor: Rahmen, Drehkreuze
for(let s of [-1,1])put('part',...PT(83.5,s*3.3,Y0+TUN/2+.4),ANG,.7,TUN+.8,.6,gold)
put('part',...PT(83.5,0,Y0+TUN+.6),ANG,.7,.9,7.2,gold)
for(let v of [-2,0,2])put('part',...PT(86,v,Y0+.5),ANG,.08,1,.7,0x555b5e)
// Eingänge in der Aussenwand: dunkle Türen mit grünem Rahmen
for(let i of [3,5,7,9,11,12]){let a=OUT[i],b=OUT[i+1],u=(a[0]+b[0])/2*1.002,v=(a[1]+b[1])/2*1.002,dx=(b[0]-a[0])*CO+(b[1]-a[1])*SI,dz=-(b[0]-a[0])*SI+(b[1]-a[1])*CO,rot=atan2(-dz,dx)
put('part',...PT(u,v,Y0+1.8),rot,3.4,3.4,.3,gold);put('part',...PT(u,v,Y0+1.6),rot,2.6,2.8,.5,0x20272b)}
}
}
