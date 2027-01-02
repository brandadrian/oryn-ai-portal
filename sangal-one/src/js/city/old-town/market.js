// SANGAL ONE · Marktplatz, Bohl, Waaghaus und Karlstor von Hand in der vermessenen Stadt
let marketFurniture
{
const cyl=new T.CylinderGeometry(.5,.5,1,12),thin=new T.CylinderGeometry(.5,.5,1,6),torus=new T.TorusGeometry(.4,.1,6,14),G=ground
const flat=g=>{g=g.toNonIndexed();g.computeVertexNormals();return g}
// Pyramidenstumpf mit Grundseite 1 und oberer Seite k
const stump=k=>stump[k]||=flat(new T.CylinderGeometry(.7071*k,.7071,1,4).rotateY(PI/4))
// Kleinteile in echter Höhe, je Ort und Form zu Instanzen gebündelt
const lumps=new Map,O=new T.Object3D,V=(...a)=>new T.Vector3(...a)
function keep(site,geo,c){O.updateMatrix();if(!lumps.has(site))lumps.set(site,new Map);let s=lumps.get(site);if(!s.has(geo))s.set(geo,[]);s.get(geo).push([O.matrix.clone(),c])}
function lump(site,geo,x,y,z,w,h,d,c,rot=0,tilt=0,nod=0){O.position.set(x,y,z);O.rotation.set(nod,rot,tilt,'YXZ');O.scale.set(w,h,d);keep(site,geo,c)}
function rod(site,a,b,r,c,geo=thin){let p=V(...a),q=V(...b),d=q.clone().sub(p),l=d.length();O.position.copy(p.add(q).multiplyScalar(.5));O.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());O.scale.set(r*2,l,r*2);keep(site,geo,c)}
function flushLumps(){for(let s of lumps.values())for(let [geo,list] of s){let o=new T.InstancedMesh(geo,flatColor,list.length),c=new T.Color;list.forEach(([m,k],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c.set(k))});o.computeBoundingSphere();o.castShadow=o.receiveShadow=true;S.add(o)}}
// Wandebene: m nach rechts, y über dem Mauerfuss, d nach aussen
function face(x,z,u,v,y0,site){let l=hypot(u-x,v-z),rot=atan2(z-v,u-x),pt=(m,y,d=0)=>[(x+u)/2+m*cos(rot)+d*sin(rot),y0+y,(z+v)/2-m*sin(rot)+d*cos(rot)]
return {l,rot,pt,part:(m,y,d,w,h,t,c,tilt,kind='part')=>put(kind,...pt(m,y,d),rot,w,h,t,c,tilt),
lump:(geo,m,y,d,w,h,t,c,tilt,nod)=>lump(site,geo,...pt(m,y,d),w,h,t,c,rot,tilt,nod),rod:(a,b,r,c,geo)=>rod(site,pt(...a),pt(...b),r,c,geo),
// Ebene Form direkt in die Sammelgeometrie, spart Zeichenaufrufe
sheet:(geo,mt,m,y,d)=>{let p=geo.attributes.position,t=geo.attributes.uv,ix=geo.index.array;for(let i=0;i<ix.length;i+=3){let k=[ix[i],ix[i+1],ix[i+2]];tri(mt,...k.map(j=>pt(m+p.getX(j),y+p.getY(j),d)),k.flatMap(j=>[t.getX(j),t.getY(j)]))}},
mesh:(geo,mt,m,y,d)=>{let o=mesh(geo,mt,...pt(m,y,d));o.rotation.y=rot;return o},
quad:(mt,L,R,b,t,d,w=1,h=1)=>quad(mt,pt(L,b,d),pt(R,b,d),pt(R,t,d),pt(L,t,d),w,h)}}
// Bogen: halbe Breite a, Kämpfer s, Scheitel h (h-s>a gibt einen Spitzbogen)
function curve(a,s,h,n=8){let r=h-s,R=(a*a+r*r)/(2*a),e=Math.asin(Math.min(1,r/R)),p=[];for(let i=0;i<=n;i++){let w=e*i/n;p.push([-a+R-R*cos(w),s+R*sin(w)])}
return [...p,...p.slice(0,-1).reverse().map(([x,y])=>[-x,y])]}
const shapeOf=p=>{let s=new T.Shape;p.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return s},arches={}
function archRing(a,s,h,t,d){return arches['r'+[a,s,h,t,d]]||=new T.ExtrudeGeometry(shapeOf([[-a,0],...curve(a,s,h),[a,0],[a+t,0],...curve(a+t,s,h+t).reverse(),[-a-t,0]]),{depth:d,bevelEnabled:false})}
function archPane(a,s,h){return arches['p'+[a,s,h]]||=(()=>{let g=new T.ShapeGeometry(shapeOf([[-a,0],...curve(a,s,h),[a,0]])),p=g.attributes.position;for(let i=0;i<p.count;i++)g.attributes.uv.setXY(i,p.getX(i)/a/2+.5,p.getY(i)/h);return g})()}
const archGlass=paneMat.clone(),gloom=placed(null,0x3a3632);archGlass.userData.placed=true
const letters=(text,c,font='bold 88px Georgia',w=512)=>{let m=placed(tex(w,128,g=>{g.clearRect(0,0,w,128);g.fillStyle=c;g.font=font;g.textAlign='center';g.fillText(text,w/2,92,w-10)}));m.alphaTest=.45;return m}
// Dreiecke der Vermessung entfernen, wo ein gebautes Teil sie ersetzt
function carve(m,test){let q=groups.get(m);if(!q)return;let [v,t]=q,V2=[],U=[];for(let i=0,k=0;i<v.length;i+=9,k+=6)if(!test([0,3,6].map(j=>v.slice(i+j,i+j+3)))){for(let j=0;j<9;j++)V2.push(v[i+j]);for(let j=0;j<6;j++)U.push(t[k+j])}q[0]=V2;q[1]=U}
// Fensterpaar mit hölzernen Läden
function shutters(f,m,y,w,h,c){for(let s of [-1,1])for(let k of ['shutter','shutterFar'])f.part(m+s*(w*.77+.12),y,.05,w*.5,h*1.04,1,c,0,k)}
function pane(f,m,y,w,h,c,bars=2,d=.03){f.part(m,y,d,w,h,1,0xdfe6ea,0,'pane');for(let [k,e] of [['frame',c],['sash',0xffffff]])f.part(m,y,d-.01,w,h,1,e,0,k);f.part(m,y,d,w,h,1,c,0,'frameFar');for(let i=1;i<bars;i++)f.part(m+(i/bars-.5)*w,y,d+.03,.09,h,.08,0xf2f0ea)}
function archWindow(f,m,y,a,s,h,c,wood){f.sheet(archPane(a,s,h),archGlass,m,y,.34);f.lump(archRing(a,s,h,.16,.12),m,y,.32,1,1,1,c);f.part(m,y-.07,.4,a*2+.5,.14,.3,c)
for(let i=-1;i<2;i++)f.part(m+i*a*.5,y+h*.46,.37,.05,h*.88,.05,0xf4f2ec);for(let i=1;i<5;i++)f.part(m,y+i*h*.19,.37,a*1.95,.045,.05,0xf4f2ec)
if(wood)for(let e of [-1,1]){let L=e*(a+.2),R=e*(a*1.95+.2),q=[[L,0],[L,h*.98],[(L+R)/2,h*.93],[R,s*.95],[R,0]];f.lump(arches['s'+[e,a,s,h]]||=new T.ExtrudeGeometry(shapeOf(q),{depth:.07,bevelEnabled:false}),m,y,.32,1,1,1,wood);for(let k of [.2,.75])f.part(m+(L+R)/2,y+h*k,.42,a*.9,.1,.05,0x565b5c)}}
function roundDoor(f,m,y,a,s,h,c,t,d){f.sheet(archPane(a,s,h),archGlass,m,y,d);f.lump(archRing(a,s,h,t,d?.22:.14),m,y,d?d+.05:.02,1,1,1,c)
for(let k of [-.34,.34])f.part(m+k*a*2,y+h*.45,d+.05,.1,h*.9,.08,0x8f8a80);f.part(m,y+s,d+.05,a*2,.14,.1,0x8f8a80);f.part(m,y+s*.5,d+.05,.08,s,.08,0xb9b4a8)}

// ---- Waaghaus: Treppengiebel, Uhr, Bogentore, Laternentürmchen ----
{const grey=0x8d8a83,wood=0x74797a,dark=0x45403a
// Vereinfachte Turmspitze der Vermessung durch das gebaute Türmchen ersetzen
for(let m of [whiteWall,...TILE_TINTS,flatRoof])carve(m,p=>p.every(q=>hypot(q[0]-40.6,q[2]+197.7)<2)&&p.some(q=>q[1]>15))
const clockFace=placed(tex(512,512,(g,f)=>{f(0,0,512,512,'#17493c');f(20,20,472,472,'#a8302e');g.lineWidth=7;g.strokeStyle='#ecd6b4'
for(let [X,Y] of [[70,70],[442,70],[70,442],[442,442]])for(let i=0;i<4;i++){g.beginPath();g.arc(X+(i%2?18:-18),Y+(i>1?18:-18),15,i,i+5);g.stroke()}
let disc=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(256,256,r,0,7);g.fill()};disc(232,'#d9c58a');disc(224,'#163f36');disc(150,'#d9c58a');disc(144,'#163f36')
g.fillStyle='#e6d49a';g.font='bold 50px Georgia';g.textAlign='center';g.translate(256,256);'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach(n=>{g.fillText(n,0,-170,54);g.rotate(PI/6)})
for(let i=0;i<16;i++){g.rotate(PI/8);g.beginPath();g.moveTo(-12,-40);g.lineTo(0,i%2?-72:-98);g.lineTo(12,-40);g.fill()}
for(let [a,l,w] of [[.95,196,13],[2.45,140,18]]){g.save();g.rotate(a);f(-w/2,-l,w,l+46,'#f0dfa6');g.restore()}}))
function gable(x,z,u,v,y0,back,ground2){let f=face(x,z,u,v,y0,'waag'),l=f.l/2+.06,n=10,up=.7,w=(l-.95)/n,e0=9.55,p=[[-l,0],[l,0]]
for(let k=0;k<=n;k++)p.push([l-k*w,e0+k*up],[l-(k<n?k+1:k)*w,e0+k*up]);p.pop();let left=p.slice(2).map(([a,b])=>[-a,b]).reverse();let s=shapeOf([...p,...left])
for(let [m,y,a,h,t] of ground2)s.holes.push(shapeOf([[m-a,y],...curve(a,h,t).map(([a,b])=>[m+a,y+b]),[m+a,y]]))
let g=new T.ExtrudeGeometry(s,{depth:.3+back,bevelEnabled:false}),q=g.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)/3,q.getY(i)/3);f.mesh(g,whiteWall,0,0,-back)
for(let k=0;k<n;k++)for(let e of [-1,1])f.part(e*(l-(k+.5)*w+.03),e0+k*up+.05,(.3-back)/2,w+.14,.1,.46+back,dark);f.part(0,e0+n*up+.05,(.3-back)/2,2.1,.12,.5+back,dark)
return [f,e0+n*up]}
// Westgiebel am Bohl
{let hole=[[-3.85,0,1.55,1.9,3.45],[3.85,0,1.75,1.95,3.7]],[f,top]=gable(24.48,-210.18,19.99,-195.66,-2.95,.45,hole)
for(let [m,y,a,s,h] of hole)roundDoor(f,m,y,a,s,h,grey,.34,.03)
for(let [m,a,s,h] of hole.map(h=>[h[0],h[2],h[3],h[4]]))f.lump(archRing(a,s,h,.42,.1),m,0,.26,1,1,1,grey)
archWindow(f,0,4.75,.82,1.1,1.95,grey,wood);archWindow(f,0,8.35,.78,1.05,1.85,grey,wood)
let g=(m,y,w,h,b,c)=>{for(let [k,d] of [['pane',.33],['frame',.3],['frameFar',.33],['sash',.33]])f.part(m,y,d,w,h,1,k=='pane'?0xdfe6ea:k=='sash'?0xffffff:grey,0,k);if(b)f.part(m,y,.37,.12,h,.06,0xf2f0ea);if(c)for(let e of [-1,1])for(let k of ['shutter','shutterFar'])f.part(m+e*(w/2+.42),y,.32,.7,h*1.12,1,wood,0,k)}
for(let e of [-1,1]){g(e*3.85,5.5,1.5,1.35,1,1);g(e*3.75,9,.85,.9,0,0)}
// Uhr, Mondkugel und Bärenaufsatz
f.part(0,13.05,.36,2.65,2.65,.14,0x17493c);f.quad(clockFace,-1.28,1.28,11.77,14.33,.44);f.part(0,15.35,.36,.72,.72,.1,0x17493c);f.lump(ball,0,15.35,.46,.34,.34,.34,0xe4b85e)
let b=0x4c443b;f.lump(cube,0,top+.2,-.05,1.5,.2,.7,b);f.lump(cube,0,top+.68,-.05,.95,.8,.5,b);f.lump(cube,0,top+.68,.18,.55,.6,.1,0x2f2a25);f.lump(ball,0,top+.62,.24,.24,.46,.12,0x6b6053);f.lump(cube,0,top+1.14,-.05,1.3,.13,.66,b)
f.lump(stump(.05),0,top+1.36,-.05,1.3,.32,.66,b);for(let e of [-1,1])f.lump(ball,e*.62,top+.44,-.05,.3,.5,.4,b)}
// Ostgiebel, gleich gebaut
{let hole=[[-3.9,0,1.5,1.7,3.2],[3.9,0,1.5,1.7,3.2]],[f]=gable(56.95,-184.47,58.18,-200.24,-2.2-.75,.9,hole)
for(let [m,y,a,s,h] of hole){roundDoor(f,m,y,a,s,h,grey,.3,.03);f.lump(archRing(a,s,h,.36,.1),m,0,.26,1,1,1,grey)}
archWindow(f,0,5,.8,1.05,1.85,grey,wood);archWindow(f,0,8.5,.75,1,1.75,grey,wood)
for(let m of [-3.9,3.9])for(let [k,d] of [['pane',.33],['frame',.3],['frameFar',.33],['sash',.33]])f.part(m,5.7,d,1.4,1.3,1,k=='pane'?0xdfe6ea:k=='sash'?0xffffff:grey,0,k)}
// Längsseiten: Fensterreihe mit grauen Läden, Bogentore, Dachgauben
for(let [x,z,u,v,y,doors] of [[19.99,-195.55,56.93,-184.55,-2.6,[1,6]],[58.17,-200.16,24.43,-210.2,-2.8,[2,6]]]){let f=face(x,z,u,v,y,'waag'),n=9,s=(f.l-2)/n
for(let j=0;j<n;j++){let m=(j+.5)*s-f.l/2+1;pane(f,m,6.05,1.35,1.35,grey);shutters(f,m,6.05,1.25,1.35,wood)}
for(let j of doors){let m=(j+.05)*s-f.l/2+1;f.part(m,1.7,-.1,2.3,3.4,.2,0xf4f0e6);roundDoor(f,m,0,1.1,1.85,2.95,grey,.34,.05)}
f.part(0,8.2,.12,f.l-.6,.28,.34,0x6b5b4a);f.part(0,.18,.06,f.l,.4,.12,0xa9a59b)
for(let [k,c,y2] of [[6,.5,9.9],[3,1,12.6]])for(let i=0;i<k;i++){let m=(i+c*.5+.25)*f.l/k-f.l/2;if(c==1&&i==1)m+=3;let d=-(y2-8.4)/1.02;f.part(m,y2,d-.1,1.15,1,1.5,0x6a4b3c);f.part(m,y2+.02,d+.66,.72,.68,1,0xdfe6ea,0,'pane');f.part(m,y2+.02,d+.64,.72,.68,1,0xe9e4d8,0,'frameFar');f.part(m,y2+.68,d-.25,1.5,.1,2.1,0x8d4a35);f.part(m,y2+.6,d+.78,1.5,.1,.14,0x5a4034)}}
// Dachreiter: achteckige Laterne mit Kupferzwiebel, Kugel und Fahne
{let X=40.6,Z=-197.7,R=-.29,cu=0x6fa890,st=0xc9c0ab,L=(g,y,w,h,c)=>lump('waag',g,X,y,Z,w,h,w,c,R),oct=new T.CylinderGeometry(.5,.5,1,8),skirt=new T.CylinderGeometry(.42,.5,1,8)
L(skirt,13.25,3,1.3,0x4f4a45);L(oct,13.98,2.7,.18,st);for(let i=0;i<8;i++){let a=R+i*PI/4+PI/8,x=X+1.06*sin(a),z=Z+1.06*cos(a);lump('waag',cyl,x,15,z,.24,1.9,.24,st);lump('waag',cube,x,14.28,z,.34,.4,.34,st,a);lump('waag',cube,X+1.02*sin(a+PI/8),14.3,Z+1.02*cos(a+PI/8),.72,.34,.1,st,a+PI/8);lump('waag',cube,X+1.02*sin(a+PI/8),15.72,Z+1.02*cos(a+PI/8),.72,.3,.14,st,a+PI/8)}
L(oct,16,2.75,.22,st);L(ball,15.2,.6,.7,0x6b5a35)
let on=new T.LatheGeometry([[1.5,0],[1.42,.12],[.86,.42],[.84,.55],[1.1,.8],[1.2,1.12],[1.08,1.45],[.72,1.78],[.4,2.05],[.24,2.4],[.3,2.62],[.16,2.85],[.1,3.6],[.03,4.3]].map(p=>V(...p)),16),o=mesh(on,placed(plasterTex(16),cu),X,16.1,Z);o.rotation.y=R
L(ball,20.3,.26,.26,0xe4b85e);rod('waag',[X,20.3,Z],[X,21.6,Z],.025,0xd9b25a);lump('waag',cube,X+.3*cos(R),21.3,Z-.3*sin(R),.6,.3,.03,0xd9b25a,R)}}

// ---- Karlstor: Bruchstein, Spitzbogen, Relief, Treppe zur Moosbruggstrasse ----
{const light=0xd8d2bf,lat=0x23282b
let slot=(f,m,y,w,h,b)=>{f.part(m,y,.06,w+b*2,h+b*2,.14,light);f.part(m,y,.135,w,h,1,0x6c757b,0,'pane');for(let i=1;i<5;i++)f.part(m+(i/5-.5)*w,y,.15,.04,h,.03,lat,0,'trim');for(let i=1;i<(h>.8?4:2);i++)f.part(m,y+(i/(h>.8?4:2)-.5)*h,.15,w,.04,.03,lat,0,'trim')}
// Innere Seite zum Klosterhof
{let f=face(143.82,94.28,136.92,105.95,2.1,'karl')
for(let y of [11.2,8.1])for(let m of [-4.9,-1.3,2.1,5.2])slot(f,m,y,1.15,1.25,.3);for(let m of [-3.1,.55,3.7])slot(f,m,5.45,1.15,1.25,.3);for(let m of [-4,4.4])slot(f,m,.95,1,.35,.28)
f.lump(archRing(1.68,2.5,4.15,.5,.16),.08,0,.02,1,1,1,0xb9b9a8);f.part(0,12.75,.16,f.l,.42,.4,0xcbc4ae);for(let y=.3;y<12.4;y+=.62)for(let e of [-1,1])f.part(e*(f.l/2-(y/.62&1?.3:.42)),y,.03,y/.62&1?.6:.84,.56,.1,0xa6a294,0,'trim')}
// Äussere Seite zur Moosbruggstrasse
{let f=face(148.77,113.35,155.95,101.57,0,'karl'),m0=-.15,s=0xcfc8ad,s2=0xb5af96
for(let m of [-4.2,3.9]){slot(f,m,13.6,1.15,.36,.42);slot(f,m,11.3,1.15,.36,.42)}for(let m of [-4.6,-1.75,1.25,4.1])slot(f,m,8.75,1.15,.36,.42);slot(f,4.3,3.4,1.15,.4,.42)
f.lump(archRing(1.68,4.5,6.25,.62,.2),.02,-.5,.02,1,1,1,0xa9ac9c)
for(let i=-5;i<6;i++){let w=i*.27,r=2.4;f.part(.02+r*sin(w),4.1+r*cos(w)*1.05,.06,.5,.5,.12,i%2?0xb4b7a8:0x9a9d8e,-w,'trim')}
f.part(0,14.45,.16,f.l,.5,.44,0xcfc59f);for(let y=.4;y<14.1;y+=.66)for(let e of [-1,1])f.part(e*(f.l/2-(y/.66&1?.34:.5)),y,.03,y/.66&1?.68:1,.6,.1,0xa6a294,0,'trim')
for(let m of [-4.7,4.1]){f.lump(torus,m,6.3,.1,.95,.95,.9,light);f.lump(ball,m,6.3,.08,.5,.55,.3,s2)}
// Relief von 1570: Kreuzigung, Wappen zwischen zwei Heiligen, Löwenköpfe
let P=(x,y,d,w,h,t,c=s)=>f.lump(cube,m0+x,y,d,w,h,t,c),B=(x,y,w,h,t=.3,c=s,d=.18)=>f.lump(ball,m0+x,y,d,w,h,t,c)
P(0,11.72,.1,3.85,2,.2,s2);P(0,13.55,.08,3.9,1.9,.16,s2);P(0,10.12,.08,3.8,.62,.16,s2)
P(0,10.68,.3,4.3,.16,.6);P(0,10.5,.22,4,.24,.44);P(0,12.7,.26,4,.18,.52);P(0,12.52,.2,3.8,.2,.4)
for(let x of [-1.78,-.82,.78,1.75]){f.lump(cyl,m0+x,11.6,.3,.2,1.5,.2,s);P(x,10.84,.3,.3,.16,.3);P(x,12.38,.3,.3,.16,.3)}
for(let e of [-1,1]){P(e*1.96,13.6,.22,.2,1.15,.44);P(e*1.55,14.1,.22,.95,.2,.44);P(e*1.13,14.3,.22,.22,.55,.44);B(e*1.32,13.3,.78,.72,.24);B(e*1.32,13.8,.3,.3,.24)
// Gallus und Otmar in ihren Nischen
B(e*1.28,12.1,.72,.5,.14,s2);f.lump(cone,m0+e*1.28,11.4,.26,.62,1.25,.42,s);B(e*1.28,11.72,.56,.6,.36);B(e*1.28,12.12,.24,.3,.26,s,.3);f.lump(torus,m0+e*.55,11.3,.24,.5,.55,.8,s);f.lump(torus,m0+e*.5,11.95,.24,.42,.42,.8,s)
// Maria und Johannes
f.lump(cone,m0+e*.58,13.25,.24,.5,1,.36,s);B(e*.58,13.55,.4,.5,.3);B(e*.58,13.86,.2,.24,.22,s,.28)
f.lump(torus,m0+e*1.55,10.1,.16,.5,.5,1,s);f.lump(torus,m0+e*1.05,10.05,.16,.44,.4,1,s);B(e*.34,10.1,.52,.52,.34);B(e*.34,10.1,.3,.34,.44,s2,.24)}
B(0,11.35,.8,.95,.3);B(0,11.35,.56,.72,.36,s2);B(0,12,.42,.5,.34);P(0,14.16,.22,1.5,.1,.1,s2);P(0,13.7,.2,.12,1.5,.1,s2)
f.rod([m0-.66,14.24,.3],[m0,14.02,.34],.055,s);f.rod([m0+.66,14.24,.3],[m0,14.02,.34],.055,s);B(0,13.78,.3,.62,.22,s,.32);f.rod([m0,13.5,.34],[m0,12.95,.34],.085,s);B(0,14.2,.2,.24,.22,s,.36);f.lump(cone,m0,9.65,.16,.6,.5,.3,s,PI)}
// Gewölbe und Boden des Durchgangs, Weg frei machen
{let A=[140.35,100.17],E=[152.36,107.4],l=hypot(E[0]-A[0],E[1]-A[1]),dx=(E[0]-A[0])/l,dz=(E[1]-A[1])/l,{foot,area}=measured
for(let s=-1.2;s<l+1;s+=.1)for(let q=-1.3;q<1.31;q+=.1){let i=Math.floor((A[0]+dx*s-dz*q-area[0])*4),j=Math.floor((A[1]+dz*s+dx*q-area[2])*4);foot.grid[j*foot.w+i]=0}
// Gewölbe statt der flachen Decke
for(let m of [flatRoof,rubble,slateRoof])carve(m,p=>p.every(([X,Y,Z])=>{let s=(X-A[0])*dx+(Z-A[1])*dz,q=(Z-A[1])*dx-(X-A[0])*dz;return Y>4.1&&Y<4.3&&s>-1&&s<l+1&&Math.abs(q)<2.2}))
{let c=curve(1.74,4.16,6.3,7),p=(s,[q,y])=>[A[0]+dx*s-dz*q,y,A[1]+dz*s+dx*q];for(let i=1;i<c.length;i++)for(let k=0;k<4;k++)quad(stoneWall,p(k*l/4,c[i-1]),p((k+1)*l/4,c[i-1]),p((k+1)*l/4,c[i]),p(k*l/4,c[i]),1.2,.2)}
// Stufen hinab zur Strasse, seitlich Mauern mit Hecke
let R=atan2(-dz,dx),at=(s,q)=>[E[0]+dx*s-dz*q,E[1]+dz*s+dx*q]
for(let i=0;i<27;i++){let s=1+i*.55,[x,z]=at(s,0),[u,v]=at(s-.27,0);put('part',x,Math.max(G(u,v),G(x,z))-.08,z,R,.6,.34,3.5,i%2?0xa9a69c:0x9d9a91)}
for(let e of [-1,1])for(let i=0;i<7;i++){let [x,z]=at(1.9+i*2.1,e*2.05),y=G(x,z);put('part',x,y+.15,z,R,2.16,1.5,.3,0xbdb9ae);let [u,v]=at(1.9+i*2.1,e*2.7);put('part',u,y+.5,v,R,2.16,1.2,.8,0x3c662c);for(let k=0;k<7;k++)lump('karl',leafGeo,u+(k-3)*.31*dx-dz*.25*(k%3-1),y+1.02+.06*(k%2),v+(k-3)*.31*dz+dx*.25*(k%3-1),.62,.42,.62,[0x3f6b2e,0x4d7a35,0x35592a][(i+k)%3],k);if(x<159)collisions.push([x,z,.5],[...at(.9+i*2.1,e*2.05),.5])}
for(let e of [-1,1]){let p=(s,q)=>{let [X,Z]=at(s,e*q);return [X,.1,Z]};quad(grass,p(.4,3),p(15.5,3),p(13.5,e<0?11:10),p(.4,e<0?11:6),4,2)}
for(let e of [-1,1])rod('karl',(p=>[p[0],G(...p)+1.05,p[1]])(at(1,e*1.75)),(p=>[p[0],G(...p)+1.05,p[1]])(at(15,e*1.75)),.025,0x3a3f42)}}

// ---- Bank am Marktplatz: Sandstein, Pfeilerhalle, flacher Dachüberstand ----
for(let [x,z,u,v,n,piers,text] of [[-83.6,-161.71,-106.36,-148.75,12,5,1],[-75.22,-146.93,-83.6,-161.72,8,4,0]]){let f=face(x,z,u,v,-1.9,'bank'),c=0xd6c6a4,c2=0xc9b288,l=f.l
for(let i=0;i<3;i++){let y=[8.3,11.4,14.7][i];for(let j=0;j<n;j++){let m=(j-(n-1)/2)*(l-2.4)/n;f.part(m,y,.03,1.15,2,1,0xe8e6de,0,j%3?'curtain':'pane');f.part(m,y,.02,1.15,2,1,c2,0,'frameFar');f.part(m,y,.06,1.15,.07,.05,0x6b4a3a);for(let e of [-1,1])f.part(m+e*.58,y,.06,.08,2,.08,0x6b4a3a)}f.part(0,y-1.1,.08,l-2,.14,.18,c)}
f.part(0,20.25,.5,l+1.6,.24,2,0x8a7a62);f.part(0,20.43,.5,l+1.8,.1,2.2,0x4d4740);for(let j=0;j<n;j++)f.part((j+.5)*l/n-l/2,20,.5,.16,.28,1.1,c2)
for(let j=0;j<=piers;j++){let m=j*(l-.9)/piers-(l-.9)/2;f.part(m,2.7,.95,.9,5.4,.8,c);let [X,,Z]=f.pt(m,0,.95);collisions.push([X,Z,.5])}
f.part(0,6.05,.7,l+.9,1.5,1.5,c);f.part(0,6.86,.7,l+1,.12,1.62,0xb9a884);f.part(0,2.7,.04,l,5.4,.08,0xb9a57c)
for(let j=0;j<piers;j++){let m=(j+.5)*(l-.9)/piers-(l-.9)/2;for(let e of [-1,1]){f.part(m+e*1.05,2.45,.1,1.5,3.5,.06,0x7a4a2c);f.quad(shopGlass,m+e*1.05-.65,m+e*1.05+.65,.85,4.1,.15,.5,1)}}
f.quad(letters('acrevis Bank','#c2322e','bold 84px Arial'),-2.6,2.6,5.45,6.75,1.47);f.quad(letters('ST. GALLISCHE   CREDITANSTALT','#8c7650','bold 54px Georgia',1024),-Math.min(7,l*.4),Math.min(7,l*.4),16.9,18.65,.05)
f.lump(cyl,0,17.75,.06,1.5,.14,1.5,0xc4ad82,0,PI/2)}

{let f=face(-98.12,-134.12,-75.22,-146.93,-2,'bank'),n=11
for(let y of [2.4,5,8.3,11.4,14.7])for(let j=0;j<n;j++){let m=(j-(n-1)/2)*(f.l-2)/n;f.part(m,y,.15,1.15,y<6?1.7:2,1,0xe8e6de,0,j%3?'curtain':'pane');f.part(m,y,.14,1.15,y<6?1.7:2,1,0xc9b288,0,'frameFar');f.part(m,y,.18,1.15,.07,.05,0x6b4a3a);for(let e of [-1,1])f.part(m+e*.58,y,.18,.08,y<6?1.7:2,.08,0x6b4a3a)}
f.part(0,20.25,.5,f.l+1.6,.24,2,0x8a7a62);f.part(0,20.43,.5,f.l+1.8,.1,2.2,0x4d4740);f.part(0,6.6,.12,f.l,.3,.24,0xd6c6a4);f.part(0,.3,.1,f.l,.7,.2,0xa99c84)}
// ---- Haus am Bohl 17: Mansarddach, Dreieckgiebel, graue Läden ----
{let f=face(51.07,-229.73,54.37,-209.19,-2.5,'bohl17'),l=f.l,st=0xb5a992,sh=0x565656,s=(l-1.6)/7
f.part(0,1.95,.05,l,3.9,.1,0xc3b6a2);for(let i=1;i<6;i++)f.part(0,i*.64,.11,l,.05,.02,0xa69a87,0,'trim');f.part(0,3.95,.12,l+.1,.22,.26,st)
for(let j=0;j<7;j++){let m=(j-3)*s;for(let y of [5.55,8.45]){pane(f,m,y,1.05,1.6,st);shutters(f,m,y,1.2,1.6,sh);f.part(m,y+1,.14,1.5,.1,.3,st)}
f.part(m,4.72,.26,1,.16,.22,0x7a4a34);for(let k=-2;k<3;k++)f.lump(leafGeo,m+k*.2,4.88,.3,.26,.26,.26,k%2?0xc8402f:0x4d7a35)
if(j==3){f.part(m,1.35,.12,1.5,2.7,.1,0x2f2620);f.part(m,3.15,.5,2.6,.14,1,st);for(let k=-6;k<7;k++)f.part(m+k*.2,3.68,.96,.03,.9,.03,0xe9e4d4,0,'trim');f.part(m,4.12,.96,2.6,.05,.05,0xe9e4d4)}
else if(j<6){pane(f,m,1.85,1,1.45,st,2,.13);for(let k=-2;k<3;k++)f.part(m+k*.18,1.85,.2,.03,1.4,.03,0x2a2c2e,0,'trim')}
else f.sheet(archPane(1.25,1.3,2.5),gloom,m,.02,.13),f.lump(archRing(1.25,1.3,2.5,.28,.14),m,0,.06,1,1,1,st)}
// Mansardgeschoss mit Ziegeln, Gauben und Giebelfeld
let tile=TILE_TINTS[1];quad(tile,f.pt(-l/2,10.15,.3),f.pt(l/2,10.15,.3),f.pt(l/2-.2,12.75,.02),f.pt(-l/2+.2,12.75,.02),l/2.2,1.3);f.part(0,10,.2,l+.5,.3,.6,st);f.part(0,12.78,.16,l+.3,.16,.5,0x6a6258)
for(let j of [-3,-2,2,3]){let m=j*s;f.part(m,11.35,.2,1.3,1.9,.5,0x6a5548);pane(f,m,11.3,.8,1.35,0xd9d2c2,1);f.part(m,11.3,.46,.84,1.4,.02,0xd9d2c2);f.part(m,11.3,.48,.7,1.25,1,0xdfe6ea,0,'pane');f.part(m,11.3,.49,.7,1.25,1,0xffffff,0,'sash')}
f.part(0,11.4,.25,3*s+.5,2.5,.5,0xf1ebdc);for(let j of [-1,0,1]){let m=j*s;for(let [k,c] of [['pane',0xdfe6ea],['frame',st],['frameFar',st],['sash',0xffffff]])f.part(m,11.35,k=='pane'||k=='frameFar'?.53:.5,1,1.55,1,c,0,k);for(let e of [-1,1])for(let k of ['shutter','shutterFar'])f.part(m+e*.84,11.35,.52,.5,1.6,1,sh,0,k)}
let w=1.5*s+.55,t=(a,b)=>tri(HAND['309961305'].wall,f.pt(-w,12.8,a),f.pt(w,12.8,a),f.pt(0,14.75,a),[0,0,3,0,1.5,1]);t(.45);f.part(0,12.78,.4,w*2+.3,.2,.5,st)
for(let e of [-1,1]){f.part(e*w/2,13.85,.42,hypot(w,1.95)+.2,.18,.4,st,-e*atan2(1.95,w));let a=f.pt(0,14.75,.4),b=f.pt(e*w,12.85,.4),c=f.pt(0,14.75,-4.5);quad(tile,b,a,c,f.pt(e*w,12.85,-1.2),2,2)}f.lump(ball,0,13.5,.48,.6,.72,.1,0x4d5a62)
f.quad(letters('Vontobel','#3a4046','bold 80px Arial'),-1.9,1.9,6.55,7.5,.06)
// Schmalseite am Platz und Rückseite zum Brühltor
for(let [x,z,u,v,n] of [[54.37,-209.18,65.67,-210.69,4],[65.7,-210.69,64.5,-218.8,3]]){let f=face(x,z,u,v,-2.4,'bohl17'),s=(f.l-1)/n;f.part(0,1.95,.05,f.l,3.9,.1,0xc3b6a2);f.part(0,3.95,.12,f.l,.22,.26,st);f.part(0,10,.2,f.l+.3,.3,.5,st)
quad(tile,f.pt(-f.l/2,10.15,.3),f.pt(f.l/2,10.15,.3),f.pt(f.l/2,12.5,.03),f.pt(-f.l/2,12.5,.03),f.l/2.2,1.3)
for(let j=0;j<n;j++){let m=(j-(n-1)/2)*s;for(let y of [5.55,8.45]){pane(f,m,y,1.05,1.6,st);shutters(f,m,y,1.2,1.6,sh)}pane(f,m,1.85,1,1.45,st,2,.13)}}}

// ---- Hecht: runder Eckturm mit Kuppel, grauer Vorbau ----
{let X=-56.45,Z=-226.75,R=2,b=-2.95,w=HOUSES['311107335'].wall
for(let i=0;i<5;i++)for(let a of [-1.5,-.75,0,.55]){let y=i<4?b+4.45+2.99*(i+.5):14.95;for(let k of ['pane','frame','frameFar','sash'])put(k,X+(R+.03)*sin(a),y,Z+(R+.03)*cos(a),a,.85,i<4?1.75:1.5,1,k=='frame'||k=='frameFar'?0xc9c3b4:k=='pane'?0xdfe6ea:0xffffff)}
for(let a of [-1.5,-.75,0,.55])put('pane',X+(R+.05)*sin(a),b+2.1,Z+(R+.05)*cos(a),a,1.15,2.5,1,0xe8dcc4),put('frameFar',X+(R+.05)*sin(a),b+2.1,Z+(R+.05)*cos(a),a,1.15,2.5,1,0x54595c)
for(let [y,r,h,c] of [[16.25,R+.25,.24,0x55575a],[13.55,R+.16,.22,0xc9c3b4],[1.5,R+.14,.24,0xc9c3b4]])lump('hecht',cyl,X,y,Z,r*2,h,r*2,c)
let o=mesh(new T.LatheGeometry([[R+.2,0],[R+.1,.5],[R-.3,1.25],[R-1,1.85],[.35,2.15],[.12,2.3],[.1,2.9],[.01,3]].map(p=>V(...p)),20),mat(null,0x4a4e52),X,16.3,Z)
let f=face(-54.69,-225.19,-24.72,-226.67,-3,'hecht');f.quad(letters('H E C H T','#6c8490','bold 92px Georgia'),-5.2,1,12.75,14,.06)
// Vorbau mit grossen Metallfenstern
let g=face(-48.34,-222.52,-30.16,-223.47,-3.05,'hecht');for(let j=0;j<7;j++){let m=(j-3)*2.55;g.part(m,4.95,.05,2.3,2.1,.08,0x8d9498);g.part(m,4.95,.1,2,1.8,1,0xe6dcc4,0,'pane');g.part(m,5.4,.12,2,.07,.06,0xa9b0b3);g.part(m,4.95,.12,.07,1.8,.06,0xa9b0b3)}g.part(0,6.5,.1,g.l+.3,.24,.4,0x9a9690);g.part(0,3.6,.1,g.l+.2,.5,.3,0xb5ada0)}
// Gemalter Hotelschriftzug auf dem Giebel über dem Marktplatz
{let f=face(-135.02,-187.7,-139.9,-195.2,-.8,'markt');for(let [t,y,h] of [['HOTEL',15.1,1.1],['RESTAURANT',14.1,.8]])f.quad(letters(t,'#6b5f52','bold 92px Georgia'),-2.6,2.6,y-h/2,y+h/2,.06)}

// ---- Gleise, Perrons, Randsteine ----
const clip=(p,a,b)=>p.filter(q=>q[0]>=a&&q[0]<=b),between=(p,a,b)=>{let o=[];for(let i=1;i<p.length;i++){let [x,z]=p[i-1],[u,v]=p[i],l=Math.ceil(hypot(u-x,v-z)/1.6);for(let k=0;k<l;k++){let X=x+(u-x)*k/l;if(X>=a&&X<=b)o.push([X,z+(v-z)*k/l])}}return o}
const shift=(p,d)=>p.map(([x,z],i)=>{let [a,b]=p[Math.max(0,i-1)],[c,e]=p[Math.min(p.length-1,i+1)],l=hypot(c-a,e-b)||1;return [x-(e-b)/l*d,z+(c-a)/l*d]})
// Gleismitten der Appenzeller Bahnen von West nach Ost (OSM 100053220, 996351915, 225000504)
const south=[[-337.6,-109],[-324.9,-116.4],[-290.8,-135.1],[-268,-145.5],[-246.5,-153.8],[-230.1,-157.5],[-207.8,-160],[-178.6,-162.5],[-161.7,-163.4],[-152.5,-164.8],[-145.1,-167],[-136.4,-171.6],[-131.1,-175],[-120.9,-182.5],[-93.9,-199.8],[-88.1,-202.6],[-81.2,-206.1],[-75.3,-208],[-65.9,-209.5],[-55.5,-210.2],[-4.6,-212.9],[14.2,-213.5],[18.8,-213.3],[25.3,-212.7],[38.4,-208.8],[57.3,-203.5],[67.8,-199.6],[72.6,-197.4],[78.1,-194],[82.5,-190.5],[86.5,-186.5],[121.7,-145.8],[137.6,-127.1],[155.6,-104.5],[168.9,-84.4],[178.2,-67.4],[184.3,-53.2],[190.6,-33.5],[198.2,-3.1],[202.7,9.9]],
north=[[-339.3,-111.3],[-326.3,-118.9],[-292.2,-137.8],[-269.2,-148.2],[-247.4,-156.7],[-230.5,-160.3],[-207.4,-162.8],[-176.7,-165.3],[-158,-166.7],[-149.1,-168.8],[-142.6,-171.6],[-132,-177.9],[-122.5,-185],[-95.5,-202.3],[-82.7,-208.8],[-74.8,-211.4],[-66.3,-213],[-55.7,-213.8],[-36.4,-215.1],[7.9,-216.9],[20,-217.1],[31.1,-215.9],[37.8,-213.7],[48.1,-209.6],[58.2,-206.4],[74.1,-200.9],[81.1,-197.9],[86.7,-194],[91.7,-188.8],[96.4,-182.7],[115.7,-157.2],[150.4,-116.2],[167.7,-95.4],[180.5,-78],[188.8,-62.5],[195.4,-47.1],[204.1,-21.8],[209,-6.7]]
const onGround=(m,o)=>{m.userData={ground:true};m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=o;return m}
const track=onGround(mat(tex(256,64,(g,f)=>{f(0,0,256,64,'#63625e');grain(g,26);for(let X of [44,202]){f(X-7,0,24,64,'#4b4a47');f(X,0,10,64,'#b9bcbd');f(X+2,0,4,64,'#dfe2e2');f(X+10,0,5,64,'#1f1f1f')}})),-6)
const slabs=onGround(mat(tex(512,512,(g,f)=>{f(0,0,512,512,'#8f8c86');for(let y=0;y<8;y++)for(let x=-1;x<5;x++){let r=dice(y*9+x+50),l=164+r()*20;f(x*128+(y%2)*64+1,y*64+1,126,62,`rgb(${l|0},${l-4|0},${l-11|0})`)}grain(g,20)})),-5),yellow=onGround(mat(null,0xd6a92c),-7)
function ribbon(m,p,w,y,k){let a=shift(p,-w/2),b=shift(p,w/2),s=0;for(let i=1;i<p.length;i++){let e=s+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/k,A=[a[i-1][0],y,a[i-1][1]],B=[b[i-1][0],y,b[i-1][1]],C=[b[i][0],y,b[i][1]],D=[a[i][0],y,a[i][1]];tri(m,A,B,C,[0,s,1,s,1,e]);tri(m,A,C,D,[0,s,1,e,0,e]);s=e}}
function kerb(p,h=.26,c=0xb5b1a8){for(let i=1;i<p.length;i++){let [x,z]=p[i-1],[u,v]=p[i],X=(x+u)/2,Z=(z+v)/2;put('part',X,G(X,Z)+.05,Z,atan2(z-v,u-x),hypot(u-x,v-z)+.04,h,.32,c)}}
ribbon(track,south,1.62,.02,1.6);ribbon(track,north,1.62,.02,1.6)
// Fahrbahn zwischen den Perrons
{let sample=(p,n)=>{let L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return Array.from({length:n+1},(_,k)=>{let t=L.at(-1)*k/n,i=1;while(i<L.length-1&&L[i]<t)i++;let q=(t-L[i-1])/(L[i]-L[i-1]);return [0,1].map(j=>p[i-1][j]+(p[i][j]-p[i-1][j])*q)})}
let a=sample(shift(clip(south,-210,80),1.7),70),b=sample(shift(clip(north,-210,80),-1.7),70);for(let i=1;i<a.length;i++)quad(street,[a[i-1][0],0,a[i-1][1]],[a[i][0],0,a[i][1]],[b[i][0],0,b[i][1]],[b[i-1][0],0,b[i-1][1]],1,2)}
// Perron am Bohl, Mittelperron, Trottoirkanten
{let edge=shift(between(south,-54,9),1.5);for(let i=1;i<edge.length;i++){let [x,z]=edge[i-1],[u,v]=edge[i];quad(slabs,[x,.012,-200.4],[u,.012,-200.4],[u,.012,v],[x,.012,z],(u-x)/4,2.4)}kerb(edge);kerb([[-54,-200.4],[-54.2,edge[0][1]]]);kerb(between([[-54,-200.3],[9,-200.3]],-60,20),.14)
let a=shift(between(north,-52,10),-1.5),b=shift(between(north,-52,10),-2.7);for(let i=1;i<a.length;i++)quad(slabs,[a[i-1][0],.012,a[i-1][1]],[a[i][0],.012,a[i][1]],[b[i][0],.012,b[i][1]],[b[i-1][0],.012,b[i-1][1]],.4,.3);kerb(a);kerb(b);kerb([a[0],b[0]]);kerb([a.at(-1),b.at(-1)])
kerb(between([[-76,-217.3],[-67,-218.9],[-49,-219.9],[-23,-221.9],[4,-222.9],[12,-222.9]],-80,20));kerb(shift(between(north,-138,-90),-2.6));kerb(shift(between(south,-132,-88),2.6))}
// Gelbe Fussgängerstreifen
for(let [x,z,u,v,n] of [[-77.5,-215.6,-75.2,-204.8,9],[-145,-175.6,-139.6,-164.6,10],[14.4,-219.6,14.4,-210.6,8]])for(let i=0;i<n;i++){let X=x+(u-x)*(i+.5)/n,Z=z+(v-z)*(i+.5)/n,a=atan2(-(u-x),v-z),dx=cos(a)*1.9,dz=sin(a)*1.9,ex=(u-x)/n*.24,ez=(v-z)/n*.24;quad(yellow,[X-dx-ex,.03,Z-dz-ez],[X-dx+ex,.03,Z-dz+ez],[X+dx+ex,.03,Z+dz+ez],[X+dx-ex,.03,Z+dz-ez],1,1)}
// Fahrdrähte über beiden Gleisen mit Querseilen
{let wire=(a,b,r=.015)=>rod('draht',a,b,r,0x26292b);for(let p of [south,north]){let q=clip(p,-215,125);for(let o of [0,.62])for(let i=1,s=shift(q,o);i<s.length;i++)wire([s[i-1][0],G(...s[i-1])+5.75,s[i-1][1]],[s[i][0],G(...s[i])+5.75,s[i][1]])}
for(let [x,z,u,v] of [[-60,-191,-58,-226.5],[-35,-190.5,-35,-225.8],[-8,-192,-8,-225.6],[12,-192.6,20.9,-224.6],[38,-205.8,42,-233],[-148,-180.2,-142,-160],[-122,-196.6,-113,-181.5],[-99,-211.6,-91,-193.5]])wire([x,G(x,z)+8.2,z],[u,G(u,v)+8.2,v],.013)
for(let [x,z] of [[-142,-160],[-113,-181.5],[-91,-193.5]]){lump('draht',cyl,x,G(x,z)+4.2,z,.2,8.6,.2,0x59605f);collisions.push([x,z,.16])}}

// ---- Geschwungenes Dach der Haltestelle Bohl: Bogen, Rippen, Glas, Windschutz mit Bank ----
{const N=34,W=0xf1f3ee,glass=new T.MeshStandardMaterial({color:0xbfd8cf,transparent:true,opacity:.42,roughness:.2,side:T.DoubleSide,depthWrite:false});glass.userData.placed=true
let sn=t=>sin(PI*t),X=t=>-37.3+32.2*t,zs=t=>-204-1.5*t+2.95*sn(t),zn=t=>-208.8-1.4*t,y=t=>G(X(t),-206),
beam=t=>[X(t),y(t)+2.35+.6*sn(t),zs(t)],arch=t=>[X(t),y(t)+2.35+3.1*sn(t),zs(t)+.25*sn(t)],free=t=>[X(t)-1.1*(1-t)+.9*t,y(t)+2.75+1.75*sn(t),zn(t)]
let tube=(fn,r)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:17},(_,i)=>V(...fn(i/16)))),40,r,7),mat(null,W))
tube(beam,.14);tube(arch,.19);tube(free,.06)
for(let i=0;i<=N;i++){let t=i/N;rod('bohl',beam(t),free(t),.05,W);if(i&&i<N&&i%2==0)rod('bohl',beam(t),arch(t),.05,W)
if(i<N){let q=(i+1)/N;quad(glass,beam(t),beam(q),free(q),free(t),1,1)}}
for(let t of [0,1]){let [a,b,c]=beam(t);rod('bohl',[a,y(t)-.1,c],[a,b+.1,c],.16,W,cyl);lump('bohl',cyl,a,y(t)+.06,c,.8,.14,.8,0xb9bbb6);collisions.push([a,c,.32])}
// Windschutz, in der Mitte offen
for(let i=1;i<N;i++){let t=i/N,q=(i+1)/N,[a,b,c]=beam(t),open=i>15&&i<19;if(i<16||i>18){rod('bohl',[a,y(t),c-.35],[a,y(t)+1.2,c+.12],.06,W);rod('bohl',[a,y(t)+1.2,c+.12],[a,b,c],.06,W);collisions.push([a,c-.1,.34])}
if(!open&&i<N-1&&i!=15){let [d,e,f]=beam(q);quad(glass,[a,y(t)+.3,c-.2],[d,y(q)+.3,f-.2],[d,y(q)+1.25,f+.1],[a,y(t)+1.25,c+.1],1,1);quad(glass,[a,y(t)+1.25,c+.1],[d,y(q)+1.25,f+.1],[d,e,f],[a,b,c],1,1);lump('bohl',cube,(a+d)/2,y(t)+.46,(c+f)/2-.62,hypot(d-a,f-c)+.02,.07,.42,0xe8e9e3,atan2(c-f,d-a));lump('bohl',cube,(a+d)/2,y(t)+.2,(c+f)/2-.6,.08,.44,.3,W,atan2(c-f,d-a))}}}
// Anzeigen, Automaten, Abfalleimer
const board=placed(tex(512,384,(g,f)=>{f(0,0,512,384,'#141b2b');f(0,318,512,66,'#b0213c');g.fillStyle='#fff';g.font='bold 44px Arial';g.fillText('Marktplatz Bohl',20,366);g.font='30px Arial';[['1','Stephanshorn',"2'"],['2','Guggeilen',"4'"],['3','Heiligkreuz',"5'"],['4','Wolfganghof',"7'"],['5','Rotmonten',"8'"],['21','Trogen',"9'"],['21','Appenzell',"12'"]].forEach(([a,b,c],i)=>{g.fillStyle='#ffd36a';g.fillText(a,20,42+i*41);g.fillText(b,90,42+i*41);g.fillText(c,440,42+i*41)})}))
function stopSign(x,z,a){let y=G(x,z);lump('bohl',cyl,x,y+2,z,.16,4,.16,0x4b5156);lump('bohl',cube,x+.75*cos(a),y+3.25,z-.75*sin(a),1.6,1.24,.14,0x22283a,a);for(let e of [1,-1]){let p=(m,h)=>[x+(.75+m*e)*cos(a)+.085*e*sin(a),y+3.25+h,z-(.75+m*e)*sin(a)+.085*e*cos(a)];quad(board,p(-.77,-.58),p(.77,-.58),p(.77,.58),p(-.77,.58),1,1)}collisions.push([x,z,.18])}
stopSign(4.6,-209.3,PI/2);stopSign(-43.5,-208.2,PI/2);stopSign(-19,-208.9,PI/2);stopSign(-45.4,-221.6,-PI/2);stopSign(-2,-223.6,-PI/2)
for(let [x,z] of [[-40.6,-205.4],[-2.6,-206.6]]){let y=G(x,z);lump('bohl',cube,x,y+1,z,.9,1.9,.7,0xb3202c,.05);lump('bohl',cube,x,y+1.35,z-.37,.6,.6,.04,0x23303a,.05);lump('bohl',cube,x+1.5,y+1.25,z,1.25,2.1,.16,0x3a4044,1.3);lump('bohl',cube,x+1.5,y+1.3,z,1.05,1.8,.2,0xdfe3da,1.3);collisions.push([x,z,.55],[x+1.5,z,.35])}
for(let [x,z] of [[6.6,-208.6],[-46,-206.5],[-48.5,-221.4],[12.8,-224.6],[-62.7,-225.4],[-83.5,-219],[-71,-124.1],[-61,-142.5]]){let y=G(x,z);lump('bohl',cyl,x,y+.5,z,.44,1,.44,0xa9aeb0);lump('bohl',cyl,x,y+1.02,z,.48,.06,.48,0x6d7375);collisions.push([x,z,.26])}

// ---- Vadian-Denkmal, Blick gegen Süden ----
{const X=-65,Z=-138.1,R=.446,y=G(X,Z)-.05,gr=0x8f7668,gl=0x9a8c7e,br=0x527a68,bd=0x3b5a4d,at=(m,h,d)=>[X+m*cos(R)+d*sin(R),y+h,Z-m*sin(R)+d*cos(R)],L=(g,m,h,d,w,t,e,c,tilt,nod)=>lump('vadian',g,...at(m,h,d),w,t,e,c,R,tilt,nod),J=(a,b,r,c=br)=>rod('vadian',at(...a),at(...b),r,c,cyl)
for(let [k,h,w,t,c] of [[.94,.3,4.3,.62,gr],[1,.86,2.95,.5,gr],[.74,1.36,2.9,.5,gr],[1,1.66,2.2,.12,gl],[.93,2.6,2.05,1.8,gr],[1,3.56,2.15,.14,gl],[1,3.74,2.5,.22,gr],[.78,4.05,2.3,.42,gl],[1,4.33,1.75,.16,bd]])L(stump(k),0,h,0,w,t,w,c)
let f=at(0,2.95,1.03);{let o=mesh(new T.PlaneGeometry(1.6,.75),letters('VADIAN 1484–1551','#d9b25a','bold 58px Georgia'),...f);o.rotation.order='YXZ';o.rotation.y=R;o.rotation.x=-.04;o.castShadow=false}
// Mantel mit Falten, Wams, Ärmel, Barett, Buch
let pr=[[.5,.5],[.64,.52],[.6,1],[.55,1.5],[.5,1.85],[.55,2.2],[.5,2.45],[.24,2.6],[.13,2.7]],rows=pr.length,n=40,P=[],I=[]
for(let i=0;i<rows;i++)for(let j=0;j<=n;j++){let a=j/n*2*PI,k=1+(i<5?.07:.02)*cos(a*13),r=pr[i][0]*k;P.push(r*sin(a)*1.02,pr[i][1],r*cos(a)*.76)}
for(let i=1;i<rows;i++)for(let j=0;j<n;j++){let a=(i-1)*(n+1)+j,b=i*(n+1)+j;I.push(a,a+1,b+1,a,b+1,b)}
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();let o=mesh(g,mat(null,br),X,y+4.4,Z);o.rotation.y=R;o.material.roughness=.6
for(let e of [-1,1]){J([e*.2,4.4,.12],[e*.2,5.05,.05],.11,bd);L(ball,e*.2,4.47,.24,.22,.16,.46,bd);L(ball,e*.5,6.65,0,.5,.6,.55,br)}
L(ball,0,5.75,-.2,1.25,2.3,.6,bd)
J([-.58,6.6,.05],[-.98,6.3,.38],.15);J([-.95,6.32,.36],[-1.35,6.42,.72],.11);L(ball,-1.42,6.45,.78,.2,.12,.26,br);J([.58,6.6,.02],[.74,6.02,.1],.16);J([.74,6,.1],[.6,5.72,.45],.11);L(cube,.7,5.66,.5,.16,.46,.36,bd,.25)
L(ball,0,7.3,.04,.34,.44,.36,br);L(cone,0,7.05,.17,.26,.36,.2,bd,PI);L(cyl,0,7.5,.02,.86,.07,.86,bd,.05);L(ball,0,7.55,0,.56,.26,.56,bd)
for(let a of [-1.1,1.1])for(let b of [-1.1,1.1]){let [u,,v]=at(a,0,b);collisions.push([u,v,1.05])}collisions.push([X,Z,1.7])}

// ---- Marktstände, Bänke, Schirme, Veloständer (nach den Grundformen aus street.js) ----
marketFurniture=()=>{let c=[0x3f8a4a,0xb64967,0xd9ad2e,0xaa3337,0x375375]
;[[-138.6,-158.5],[-133.1,-161.4],[-122.2,-167.2],[-116.7,-170.1],[-105.8,-176],[-100.3,-178.9],[-129.9,-155.2],[-124.4,-158.1],[-108,-166.9],[-102.5,-169.8],[-97,-172.7]].forEach(([x,z],i)=>stall(x,z,.49,i%4,c[i%5]))
// Sitzbänke: an den Brunnen nach OSM, unter den Bäumen frei gesetzt
for(let [x,z,a] of [[33.3,-154.6,2.3],[33.2,-149.7,.5],[28,-150.1,-1],[28.2,-154.9,-2.6],[-51.9,-117.6,2.2],[-54.8,-118.1,-2.7],[-56.9,-114.3,-1.2],[-53.3,-112.8,.2],[-69.3,-140.2,1.2],[-65.3,-146.6,1.3],[-75,-136.3,-.6],[-67,-158.8,1.3],[-93.4,-129.2,.5]]){let y=G(x,z),q=(m,h,d,w,t,e,k)=>lump('bank2',cube,x+m*cos(a)+d*sin(a),y+h,z-m*sin(a)+d*cos(a),w,t,e,k,a)
for(let i=0;i<4;i++)q(0,.47,-.18+i*.13,1.8,.05,.1,0x8a6242);for(let i=0;i<3;i++)q(0,.62+i*.13,-.27-i*.03,1.8,.09,.05,0x8a6242);for(let e of [-1,1]){q(e*.7,.23,0,.07,.46,.42,0x33383a);q(e*.7,.7,-.25,.06,.5,.05,0x33383a)}collisions.push([x,z,.5])}
for(let [x,z] of [[-46,-194],[-41.5,-194.3],[-37,-194.6],[-32.5,-194.9]])terrasse(x,z,true,0xf3f1ea,true)
// Gedeckter Veloständer neben dem Warenhaus
{let a=face(15,-186.4,18.8,-169.2,G(17,-178),'velo');for(let j=0;j<=4;j++){let m=(j/4-.5)*16.4;a.part(m,1.25,-.95,.08,2.5,.08,0x2b2e30);a.part(m,1.25,.95,.08,2.5,.08,0x2b2e30)}a.part(0,2.55,0,17.2,.12,2.3,0x2b2e30);a.part(0,.5,0,16.4,.06,.06,0x8f9496)
for(let j=0;j<8;j++){let [x,,z]=a.pt((j-3.5)*1.9,0,0);cycle(x,z,a.rot+PI/2+.1*(j%3-1));collisions.push([x,z,.6])}}
flushLumps()}
}
