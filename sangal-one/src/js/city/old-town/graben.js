// SANGAL ONE · Oberer Graben: Seeger, südbar, News im Tagblatt-Haus, Union, Häuserzeilen, Pärkli, Strasse und Möblierung
{
const G=ground,M4=new T.Matrix4,near=(a,b)=>Math.abs(a-b)<1.5
// Schriften auf einer gemeinsamen Tafel, frei vor der Wand oder auf einem Schild
const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1024
const pen=sheet.getContext('2d'),letters=placed(new T.CanvasTexture(sheet));letters.map.colorSpace=T.SRGBColorSpace;letters.map.anisotropy=8;letters.alphaTest=.42
let penX=4,penY=4;const words={}
const word=(t,c,font,track=0)=>{let k=t+c+font;return words[k]||=(()=>{pen.font=font.replace('$','88px');pen.letterSpacing=track+'px';let w=Math.ceil(pen.measureText(t).width)+16;if(penX+w>2044){penX=4;penY+=120}
let x=penX,y=penY;pen.fillStyle=c;pen.fillText(t,x+8,y+84);pen.letterSpacing='0px';penX+=w+6;return {w,u0:x/2048,u1:(x+w)/2048,v0:1-(y+114)/1024,v1:1-y/1024,r:w/114}})()}
// Mauerebene: m nach rechts, y absolute Höhe, d nach aussen
const plane=(x,z,u,v,base,eave)=>{let l=hypot(u-x,v-z),rot=atan2(z-v,u-x),s=sin(rot),c=cos(rot),pt=(m,y,d=0)=>[(x+u)/2+m*c+d*s,y,(z+v)/2-m*s+d*c],F={l,rot,pt,base,eave,
part:(m,y,d,w,h,t,c,kind='part',tilt=0)=>put(kind,...pt(m,y,d),rot,w,h,t,c,tilt),
side:(m,y,d,w,h,t,c,kind,a)=>put(kind,...pt(m,y,d),rot+a,w,h,t,c),
quad:(M,a,b,lo,hi,d,w=(b-a)/3,h=(hi-lo)/3)=>quad(M,pt(a,lo,d),pt(b,lo,d),pt(b,hi,d),pt(a,hi,d),w,h),
// Text mit Höhe h, Mitte bei m,y
text:(t,m,y,d,h,c,font='600 $ Arial',track=0)=>{let q=word(t,c,font,track),W=q.r*h*1.3/2,H=h*.65,A=pt(m-W,y-H,d),B=pt(m+W,y-H,d),D=pt(m+W,y+H,d),E=pt(m-W,y+H,d);tri(letters,A,B,D,[q.u0,q.v0,q.u1,q.v0,q.u1,q.v1]);tri(letters,A,D,E,[q.u0,q.v0,q.u1,q.v1,q.u0,q.v1]);return W*2},
// Auf dem Boden: Höhe über dem Gelände
at:(m,d)=>{let p=pt(m,0,d);return [p[0],p[2]]},
box:(m,y,d,w,h,t,c,geo,a=0)=>{let p=pt(m,0,d);box(p[0],y,p[2],w,h,t,c,rot+a,geo)},
foot:(m,d)=>{let p=pt(m,0,d);return G(p[0],p[2])},
ground:(M,a,b,c,e,w=(b-a)/2,h=(e-c)/2)=>quad(M,pt(a,.02,c),pt(a,.02,e),pt(b,.02,e),pt(b,.02,c),h,w),
stop:(m,d,r)=>{let p=pt(m,0,d);collisions.push([p[0],p[2],r])}};return F}
// Mehrere Formen in eine zusammenfassen, einfarbig je Instanz
const join=(list)=>{let P=[],N=[];for(let [g,x,y,z,w,h,d,rx=0,ry=0,rz=0] of list){let q=g.index?g.toNonIndexed():g.clone();q.applyMatrix4(M4.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d)));P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array)}
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));return g}
const rod8=new T.CylinderGeometry(.5,.5,1,8),rod6=new T.CylinderGeometry(.5,.5,1,6,1,true),C0=cube
const steel=0x2c3134,granite=0xa39e93
// Geflochtener Sessel, Tisch, Sonnenschirm, Zaunfeld, Pfostenspitze, Gaubengiebel, Velo
const CHAIR=join([[C0,0,.43,0,.5,.06,.48],...[[-.22,-.2],[.22,-.2],[-.22,.2],[.22,.2]].map(([x,z])=>[rod6,x,.21,z,.035,.42,.035]),...[-.2,-.1,0,.1,.2].map(x=>[C0,x,.63,-.25+x*x*.9,.075,.36,.03,-.12]),[C0,0,.82,-.27,.44,.05,.04],...[-1,1].flatMap(s=>[[C0,s*.27,.66,-.02,.045,.04,.46],[C0,s*.27,.55,.16,.03,.24,.03],[C0,s*.27,.55,0,.02,.22,.09],[C0,s*.27,.55,-.16,.02,.22,.09]])])
const TABLE=join([[new T.CylinderGeometry(.5,.5,1,14),0,.735,0,.72,.035,.72],[rod8,0,.37,0,.06,.72,.06],[C0,0,.025,0,.46,.03,.07],[C0,0,.025,0,.07,.03,.46]])
const SHADE=(()=>{let p=[],q=(...a)=>p.push(...a.flat());for(let i=0;i<4;i++){let a=i*PI/2+PI/4,b=a+PI/2,A=[.7071*sin(a),0,.7071*cos(a)],B=[.7071*sin(b),0,.7071*cos(b)],t=[0,.2,0],l=v=>[v[0],-.065,v[2]];q(A,B,t,A,t,B,l(A),l(B),B,l(A),B,A,l(B),l(A),B,B,l(A),A)}let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();return g})()
const TIP=(()=>{let g=new T.CylinderGeometry(.02,.7071,1,4).rotateY(PI/4).toNonIndexed();g.computeVertexNormals();return g})()
KIT.zaun=[partGeo([...Array.from({length:15},(_,i)=>{let u=(i+.5)/15-.5,h=.8+.5*u*u*.9;return [u,h/2+.06,0,.042,h,.025,0xffffff]}),[0,.24,-.03,1,.06,.03,0xe9e9e6],[0,.66,-.03,1,.06,.03,0xe9e9e6]]),painted]
KIT.giebel=[(()=>{let p=[],A=[-.5,0,0],B=[.5,0,0],C=[0,1,0],b=v=>[v[0],v[1],-1];p.push(...A,...B,...C,...A,...C,...b(C),...A,...b(C),...b(A),...B,...b(B),...b(C),...B,...b(C),...C);let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})(),flatColor]
const wheel=new T.TorusGeometry(.33,.022,5,18),tube=(x,y,u,v,r=.035)=>[C0,(x+u)/2,(y+v)/2,0,hypot(u-x,v-y),r,r,0,0,atan2(v-y,u-x)]
const BIKE=join([[wheel,-.52,.35,0,1,1,1],[wheel,.52,.35,0,1,1,1],tube(-.52,.35,-.14,.82),tube(-.52,.35,0,.3),tube(0,.3,-.16,.92),tube(-.13,.76,.38,.8),tube(0,.3,.38,.8),tube(.52,.35,.34,1),[C0,-.18,.94,0,.26,.05,.14],[C0,.36,1,0,.04,.04,.54]])
const table=(x,z,a,n,c=steel,r=.72,top=c)=>{box(x,0,z,1,1,1,c,a,TABLE);if(top!==c)box(x,.76,z,.7,.02,.7,top,a,rod8);for(let i=0;i<n;i++){let b=a+i*2*PI/n;box(x+r*sin(b),0,z+r*cos(b),1,1,1,c,b+PI,CHAIR)}
collisions.push([x,z,.45]);if(n>1)box(x+.1,.81,z-.06,.07,.1,.07,0xf3ece0,0,rod6)}
const shade=(x,z,w,c,a,h=2.35)=>{box(x,1.35,z,.05,2.7,.05,0x8d8f8c,0,slat);box(x,h,z,w,w*.9,w,c,a,SHADE);box(x,.06,z,.5,.12,.5,0x6c6a66,a)}
const shrub=(x,z,h,w,c=[0x3f6b32,0x4c7a3a,0x345a2c])=>{for(let i=0;i<7;i++){let a=i*2.4,r=w*.28*(i%3)/2;box(x+r*cos(a),h*(.45+.09*i)*.9,z+r*sin(a),w*(.75-.05*i),h*.42,w*(.75-.05*i),c[i%3],a,leafGeo)}}
const pot=(x,z,h=1.5,c=0x3b3f40)=>{box(x,.25,z,.46,.5,.46,c,0,slat);shrub(x,z,h,.85);collisions.push([x,z,.25])}
// Geschnittene Hecke zwischen zwei Punkten
const hedge=(x,z,u,v,h=1,w=.7,stop=true)=>{let l=hypot(u-x,v-z),n=Math.max(1,Math.round(l/1.1)),a=atan2(z-v,u-x);for(let i=0;i<n;i++){let k=(i+.5)/n,X=x+(u-x)*k,Z=z+(v-z)*k;box(X,h/2,Z,l/n+.05,h,w,i%2?0x35552b:0x3a5b2f,a);for(let j=0;j<3;j++)box(X+(j-1)*.34*cos(a)+((i*7+j*5)%5-2)*.05*sin(a),h-.03,Z-(j-1)*.34*sin(a)+((i*3+j)%3-1)*.14*cos(a),.5,.2,w*.75,[0x416a33,0x375a2b,0x4a7438][(i+j)%3],i+j,leafGeo);if(stop)collisions.push([X,Z,Math.min(.5,l/n*.55)])}}
// Niedere Mauer aus Granitquadern
const lowWall=(x,z,u,v,h=.75,c=0xaeaaa2,w=.34,stop=true)=>{let l=hypot(u-x,v-z),n=Math.max(1,Math.round(l/1)),a=atan2(z-v,u-x);for(let i=0;i<n;i++){let k=(i+.5)/n,X=x+(u-x)*k,Z=z+(v-z)*k,t=.94+.07*((i*7)%5)/4;for(let j=0;j<2;j++)box(X,h*(j+.5)/2-.05,Z,l/n-.02,h/2+(j?-.015:.1),w-.01*j,new T.Color(c).multiplyScalar(t-.05*((i+j)%2)).getHex(),a);box(X,h-.01,Z,l/n+.01,.07,w+.06,0xbdb9b1,a);if(stop)collisions.push([X,Z,Math.min(.5,l/n*.52)])}}

// ---- Häuserzeilen von 1840: Putz, Fensterläden, Verdachungen, Gauben ----
const fenster=(F,m,y,w,h,o)=>{let {stone=0xb9b5a8,shutter,closed,hood,d=.05}=o
if(closed&&shutter!=null)for(let s of [-1,1])for(let k of ['shutter','shutterFar'])F.part(m+s*w/4,y,d+.02,w/2,h*1.02,1,shutter,k)
else F.part(m,y,d,w,h,1,0xe3e7ea,(Math.round(m*7+y*3)&3)?'curtain':'pane')
F.part(m,y,d-.025,w,h,1,stone,'frame');F.part(m,y,d,w,h,1,stone,'frameFar');if(!closed){F.part(m,y,d-.025,w,h,1,0xffffff,'sash');if(shutter!=null)for(let s of [-1,1])for(let k of ['shutter','shutterFar'])F.part(m+s*(w*.56+w*.27),y,d-.02,w*.5,h*1.03,1,shutter,k)}
if(hood){F.part(m,y+h/2+.17,.12,w*1.2,.16,.16,stone,'trim');F.part(m,y+h/2+.29,.24,w*1.5,.08,.28,stone)}}
// Abschnitt a..b: n Achsen, e Traufe, ground: Erdgeschoss ohne Fenster auslassen
const zeile=(F,a,b,o)=>{let {wall,n,shutter,stone=0xb9b5a8,ground:low=true,dormers=0,doors=[],shut=[],balcony,pipe}=o,e=F.eave,s=(b-a)/n,foot=F.base-.3
F.quad(wall,a,b,foot,e,.03)
for(let i=0;i<n;i++){let m=a+(i+.5)*s,w=Math.min(1.05,s*.44);fenster(F,m,e-2.05,w,1.6,{stone,shutter,closed:shut.includes(i+n)});fenster(F,m,e-5.15,w,1.78,{stone,shutter,closed:shut.includes(i),hood:true})
if(low){let y=F.base+1.55;if(doors.includes(i)){F.part(m,F.base+1.35,.1,1.5,2.9,.16,stone);F.part(m,F.base+1.15,.14,1.1,2.3,.1,0x4a4f4c);F.part(m,F.base+2.5,.2,1.1,.34,1,0xe3e7ea,'pane');for(let k of [0,1])F.part(m,F.base-.02+.14*k,(1.1-.35*k)/2,2,.16,1.1-.35*k,granite)}
else fenster(F,m,y+.2,w,1.75,{stone,shutter:o.lowShutter?shutter:null})}}
// Gurt, Sockel, Zahnschnitt und Dachrand
F.part((a+b)/2,e-7,.09,b-a,.2,.14,stone);if(low)F.part((a+b)/2,F.base+.15,.07,b-a,.9,.1,0xb0aca2)
F.part((a+b)/2,e-.55,.1,b-a,.14,.14,stone);F.part((a+b)/2,e-.16,.3,b-a+.05,.2,.34,0xd9d6cb);F.part((a+b)/2,e+.02,.36,b-a+.1,.13,.66,0x5b5650)
for(let m=a+.2;m<b-.1;m+=.42)F.part(m,e-.36,.2,.2,.16,.2,0xd2cec2,'trim')
for(let i=0;i<dormers;i++){let m=a+(i+.5)*(b-a)/dormers,c=0x8a7f72;F.part(m,e+.9,-1.55,1.05,1.15,1.6,c);F.part(m,e+.92,-.72,.68,.85,1,0xdfe6ea,'pane');F.part(m,e+.92,-.73,.68,.85,1,0xe6e2d6,'frameFar');F.part(m,e+.92,-.73,.68,.85,1,0xffffff,'sash');F.part(m,e+1.47,-.58,1.45,.48,1.9,0x6c5143,'giebel')}
if(pipe!=null){let P=(x,y,d,w,h)=>F.part(x,y,d,w,h,.1,0x6a5f55);P(pipe,(e-.3+F.base)/2,.16,.1,e-.3-F.base);P(pipe,e-.35,.34,.12,.3)}
if(balcony!=null){let m=a+balcony*(b-a),y=e-6.25,W=3.2;F.part(m,y,.55,W,.14,1.05,stone);for(let k of [-1.3,0,1.3]){F.part(m+k,y-.25,.45,.1,.36,.85,0x2b2f31);F.part(m+k,y-.55,.22,.08,.3,.4,0x2b2f31)}F.part(m,y+1,1.02,W,.06,.06,0x2b2f31);F.part(m,y+.2,1.02,W,.04,.04,0x2b2f31)
for(let i=0;i<=16;i++)F.part(m+(i/16-.5)*W,y+.55,1.01,.035,.95,.035,0x2b2f31,'trim');for(let q of [-1,1]){F.part(m+q*W/2,y+1,.5,.06,.06,1,0x2b2f31);for(let i=1;i<5;i++)F.part(m+q*W/2,y+.55,i*.2,.035,.95,.035,0x2b2f31,'trim')}}}
const walls=(id,x,z)=>{let w=measured.graben[id].reduce((a,b)=>hypot((b[0]+b[2])/2-x,(b[1]+b[3])/2-z)<hypot((a[0]+a[2])/2-x,(a[1]+a[3])/2-z)?b:a);w.done=true;return plane(...w.slice(0,6))}
// Verglaste Front mit Sprossen: a..b, Höhe lo..hi
const glas=(F,a,b,lo,hi,kind,frame,n=2,top=.6,d=.07)=>{F.quad(shopGlasses[kind],a,b,lo,hi,d,Math.max(.5,(b-a)/3.2),1);for(let i=0;i<=n;i++)F.part(a+(b-a)*i/n,(lo+hi)/2,d+.06,.08,hi-lo,.09,frame);for(let y of [lo,hi,hi-top])F.part((a+b)/2,y,d+.06,b-a,.08,.09,frame)}
const clothes={},store=(F,a,b,y,d,drop,c,t)=>{let m=clothes[c]||=placed(null,c);quad(m,F.pt(a,y-drop,d),F.pt(b,y-drop,d),F.pt(b,y,.15),F.pt(a,y,.15),1,1);for(let [q,w] of [[a,.02],[b,-.02]])tri(m,F.pt(q,y-drop,d),F.pt(q,y-.05,.15),F.pt(q,y-drop-.02,.15),[0,0,1,0,1,1]);F.part((a+b)/2,y-drop-.02,d+.03,b-a,.16,.06,t||c);F.part((a+b)/2,y+.06,.34,b-a,.16,.3,t||0xd9dbd6)
for(let m=a+.5;m<b;m+=Math.max(2.4,(b-a-1)/Math.max(1,Math.round((b-a)/3.4))))F.part(m,y-drop*.5-.12,d*.55,.05,.05,d*.9,0x9a9d9b,'trim')}

// Seegerhaus, Oberer Graben 2
const creme=placed(plasterTex(12),0xf4f1e9),weiss=placed(plasterTex(14),0xf0ede6),GOLD='#a87422',green=0x9aa695,awn=0x9fada8
{let E=walls('117856059',-242.1,-140.7),N=walls('117856059',-257.4,-139.2),sockel=0xe6e0d2,eave=Math.max(E.eave,N.eave);E.eave=N.eave=eave
const seeger=(F,a,b,n,shut,dorm)=>{zeile(F,a,b,{wall:creme,n,shutter:green,ground:false,dormers:dorm,shut});let y0=F.base-.1,hi=eave-7.45;F.quad(creme,a,b,y0-.5,eave-7,.035)
return [y0,hi]}
// Stirnseite am Graben mit dem Eingang von 1912
{let [y0,hi]=seeger(E,-E.l/2,E.l/2,5,[2,6,7,8,9],1),d=.1;for(let [a,b] of [[-5.3,-1.35],[1.35,5.3]])glas(E,a,b,y0+.55,hi,3,0xd8cfbb,5,.55)
for(let m of [-5.75,-1.1,1.1,5.75]){E.part(m,(y0+hi)/2+.15,.16,m*m>20?.7:.42,hi-y0+.5,.2,sockel)}E.part(0,hi-.28,.2,2.3,.66,.24,sockel);E.text('· 1912 ·',0,hi-.25,.335,.24,'#5c5a4c','$ Georgia')
E.part(0,y0+1.2,.12,1.7,2.5,.06,0x3a342d);for(let s of [-.42,.42]){E.part(s,y0+1.45,.17,.72,1.9,1,0xcfd6d8,'pane');for(let k of [-.36,0,.36])E.part(s+k,y0+1.2,.2,k?.07:.03,2.4,.05,0xf1ede2);for(let y of [.05,.75,2.35])E.part(s,y0+y,.2,.76,.09,.05,0xf1ede2);for(let i=-3;i<4;i++)E.part(s+i*.09,y0+.42,.2,.03,.62,.03,0xf1ede2,'trim')}
for(let s of [-1,1]){E.part(s*1.1,y0+1.75,.28,.36,.62,.04,0x23483d);E.text('SEEGER',s*1.1,y0+1.85,.315,.07,'#f2ead4','$ Georgia');E.part(s*1.1,y0+1.05,.3,.14,.4,.14,0x2b2b29);E.part(s*1.1,y0+1.05,.32,.1,.3,.13,0xffe3ad)}
store(E,-6.5,6.5,eave-7.15,2.9,.45,awn)
E.text('Seegerhaus',0,eave-3.6,.09,.56,GOLD,'bold $ Georgia',2);E.part(5.35,eave-6.7,.07,.78,.2,.03,0x24407c);E.text('Oberer Graben',5.35,eave-6.7,.1,.1,'#f4f4f0');E.part(-5.75,eave-6.9,.07,.22,.2,.03,0x24407c);E.text('2',-5.75,eave-6.9,.1,.13,'#f4f4f0')}
// Längsseite an der Bahnhofstrasse: sechs Achsen Café, danach das Nachbarhaus
let L=-N.l/2,Q=L+16.9;{let [y0,hi]=seeger(N,L,Q,6,[9],4);for(let i=0;i<7;i++){let a=L+.55+i*2.3,b=a+1.95;glas(N,a,b,y0+.55,hi,i%3==2?2:3,0xd8cfbb,3,.55);N.part(b+.17,(y0+hi)/2+.15,.15,.34,hi-y0+.5,.2,sockel)}
N.part(L+.3,(y0+hi)/2+.15,.16,.5,hi-y0+.5,.2,sockel);store(N,L-.3,Q-.6,eave-7.15,2.2,.4,awn);N.text('Seegerhaus',L+9.9,eave-3.6,.09,.56,GOLD,'bold $ Georgia',2)
zeile(N,Q,N.l/2,{wall:weiss,n:4,shutter:0xa9afa3,dormers:3,doors:[1],shut:[2],pipe:Q+.05,lowShutter:true})}
{let S=walls('117856059',-251.6,-128.5);S.eave=eave;zeile(S,-S.l/2,S.l/2,{wall:creme,n:10,shutter:green,dormers:6,doors:[2,7],shut:[4,13,18],pipe:S.l/2-16.9,lowShutter:true})}
// Terrasse: Granitpfosten mit Spitze, weisser Lattenzaun, grüner Teppich
const platten=mat(tex(256,256,(g,f)=>{f(0,0,256,256,'#8f8a80');for(let y=0;y<4;y++)for(let x=0;x<4;x++){let l=176+rand()*18;f(x*64+1,y*64+1,62,62,`rgb(${l|0},${l-5|0},${l-14|0})`)}grain(g,16)}));platten.userData.ground=true;platten.polygonOffset=true;platten.polygonOffsetFactor=platten.polygonOffsetUnits=-4
const teppich=mat(null,0x1d4a3d);teppich.userData.ground=true;teppich.polygonOffset=true;teppich.polygonOffsetFactor=teppich.polygonOffsetUnits=-6
const DE=4.9,DN=2.95,le=E.l/2;E.ground(platten,-le,le,0,DE);N.ground(platten,L-.2,Q,0,DN)
{let p=(a,b)=>{let q=a;return [q[0],.02,q[1]]};let a=E.at(le,0),b=E.at(le,DE),c=N.at(L,DN);tri(platten,p(a),p(b),p(c),[0,0,2,0,2,2])}
const post=([x,z],a,h=1.12)=>{box(x,h/2-.1,z,.3,h+.2,.3,0x9b9488,a);box(x,h+.14,z,.27,.3,.27,0x9b9488,a,TIP);box(x,h-.06,z,.35,.07,.35,0xa8a195,a);collisions.push([x,z,.26])}
const zaun=(p,q,end=true)=>{let l=hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(l/2.35)),a=atan2(p[1]-q[1],q[0]-p[0]),at=k=>[p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]
for(let i=0;i<=n;i++)if(i<n||end)post(at(i),a);for(let i=0;i<n;i++){let [x,z]=at(i+.5),A=at(i),B=at(i+1);put('zaun',x,G(x,z)+.14,z,a,l/n-.32,1,1);box(x,.05,z,l/n-.3,.22,.3,0xa19a8d,a);for(let k=0;k<4;k++)collisions.push([A[0]+(B[0]-A[0])*(k+.5)/4,A[1]+(B[1]-A[1])*(k+.5)/4,.32])}}
let corner=[E.at(le,DE-.9),N.at(L+.6,DN)];zaun(E.at(-le,DE),E.at(-1.25,DE));zaun(E.at(1.25,DE),corner[0]);zaun(corner[0],corner[1],false);zaun(corner[1],N.at(Q,DN));zaun(N.at(Q,DN),N.at(Q,.5),false);zaun(E.at(-le,DE),E.at(-le,.4),false)
E.ground(teppich,-.95,.95,.3,DE+.05);E.box(0,.04,DE+.15,2.3,.14,.5,0xb0a99c)
// Tische, Kübelpflanzen, Laternen und Willkommenstafel
for(let m of [-4.9,-2.9,2.9,4.9])for(let d of [1.15,3.4])if(!(m==2.9&&d>3))table(...E.at(m,d),m+d,d>3?3:2,0x3a3f40,.7,0xded9cd)
for(let i=0;i<7;i++)table(...N.at(L+1.7+i*2.25,1.75),i*.8,2+(i%2),0x3a3f40,.7,0xded9cd)
for(let m of [-1.55,1.55]){pot(...E.at(m,3.95),2);pot(...E.at(m*.95,.65),1.9);E.box(m*.83,.22,2.4,.2,.44,.2,0x2c2f2f);E.box(m*.83,.2,2.4,.13,.3,.21,0xffe6b4)}pot(...E.at(-5.4,4.1),1.5);pot(...E.at(5.1,3.6),1.5)
{let f=E.foot(3.2,3.5);E.part(3.2,f+1.15,3.6,.95,1.5,.07,0x1f463a);E.part(3.2,f+1.15,3.64,.74,1.22,.05,0xeae8dc);E.part(3.2,f+1.2,3.66,.6,.9,.04,0x2a5a49);E.text('SEEGER',3.2,f+1.42,3.685,.11,'#f2ead4','$ Georgia');E.text('Willkommen',3.2,f+1.05,3.685,.1,'#f2ead4','$ Georgia');for(let s of [-.35,.35])E.part(3.2+s,f+.25,3.56,.05,.5,.05,0x1b1d1d);E.stop(3.2,3.5,.35)}
// Vorgarten und Hecke der Zeile an der Bahnhofstrasse
hedge(...N.at(Q+.8,DN-.4),...N.at(Q+4.2,DN-.4),1.2);hedge(...N.at(Q+6.6,DN-.4),...N.at(N.l/2-.4,DN-.4),1.2)}
// Übrige Häuser der Zeile an der Bahnhofstrasse
for(let [x,z,n,c,sh,o] of [[-277.8,-128.3,6,weiss,0xa9afa3,{dormers:4,doors:[3]}],[-295.5,-118.6,8,creme,0x8f9b8d,{dormers:5,doors:[3],balcony:.44}],[-271.9,-117.5,6,weiss,0xa9afa3,{dormers:4,doors:[1]}],[-289.8,-107.9,8,creme,0x8f9b8d,{dormers:5,doors:[5]}],[-308.4,-97.8,7,weiss,0x77837a,{dormers:4,doors:[3]}],[-309.1,-111.3,3,weiss,0x77837a,{dormers:1}],[-317.8,-106.5,4,weiss,0x77837a,{dormers:2,doors:[1]}]]){let F=walls('117856059',x,z);zeile(F,-F.l/2,F.l/2,{wall:c,n,shutter:sh,lowShutter:true,pipe:F.l/2-.05,...o});if(near(x,-295.5)){F.part(0,F.base+3.9,.1,3.4,.5,.06,0x1d2f55);F.text('Julius Bär',0,F.base+3.9,.145,.3,'#f3efe4','$ Georgia')}}
for(let w of measured.graben['117856059'])if(!w.done){let F=plane(...w.slice(0,6));F.quad(weiss,-F.l/2,F.l/2,F.base-.3,F.eave,.03)}

// Häuser Oberer Graben 4 und 6
{const id='117856083',sh=0x66736a;for(let [x,z,n,o] of [[-224.6,-108.5,6,{doors:[3],dormers:3,balcony:.583}],[-232.2,-122.3,6,{doors:[2],dormers:3,balcony:.417,pipe:-7.85}],[-241.3,-126.2,5,{dormers:2,shut:[2,8]}],[-226.3,-98.6,5,{dormers:2,shut:[1]}],[-236.9,-105.5,9,{dormers:5,doors:[4]}],[-245.1,-120.6,2,{dormers:0}],[-243,-116.3,1,{dormers:0}]]){let F=walls(id,x,z);zeile(F,-F.l/2,F.l/2,{wall:weiss,n,shutter:sh,lowShutter:n>2,stone:0xaeb0a8,...o})
// Vorgarten mit Mauer und Hecke am Graben
if(n==6){let D=2.6,a=-F.l/2,t=a+(o.doors[0]+.5)*F.l/6,b=F.l/2;for(let [p,q] of [[a+.2,t-1.1],[t+1.1,b-.2]])if(q-p>1){lowWall(...F.at(p,D),...F.at(q,D),.45);hedge(...F.at(p+.2,D-.6),...F.at(q-.2,D-.6),.95,.55,false)}
F.part(t,F.base+2.3,.16,.5,.34,.04,0xe7e5df);F.text(x>-228?'6':'4',t,F.base+2.3,.19,.2,'#2b3337')}}
for(let w of measured.graben[id])if(!w.done){let F=plane(...w.slice(0,6));F.quad(weiss,-F.l/2,F.l/2,F.base-.3,F.eave,.03)}}

// ---- Tagblatt-Haus mit dem News, Oberer Graben 8, und die Zeile an der Poststrasse ----
{let S=walls('1344773920',-219.8,-80.2),E=walls('1344773920',-214.6,-90),N=walls('1344773920',-225.6,-91),sh=0x7d8f8c,tag=placed(plasterTex(26),0xf3f2ee),o={wall:tag,shutter:sh,stone:0xa7a8a4,ground:false},e=Math.max(S.eave,E.eave);S.eave=E.eave=N.eave=e
zeile(S,-S.l/2,S.l/2,{...o,n:5,dormers:3});zeile(E,-E.l/2,E.l/2,{...o,n:4,dormers:1,shut:[1]});zeile(N,-N.l/2,N.l/2,{...o,n:6,ground:true,lowShutter:true,dormers:3,doors:[4],shut:[2,8]})
// Dunkle Glasfront mit breitem Vordach und heller Store
for(let [F,a,b,n] of [[S,-S.l/2+.9,S.l/2-.3,7],[E,-E.l/2+.3,E.l/2-1.2,5]]){let y0=F.base-.15,hi=e-7.75,w=(b-a)/n;F.quad(stoneWall,-F.l/2,F.l/2,y0-.4,y0+.5,.05)
for(let i=0;i<n;i++){let p=a+i*w,door=F===S&&i==3;glas(F,p+.08,p+w-.08,y0+(door?.05:.5),hi,door?4:3,0x2c3032,door?2:1,.5);if(door)F.part(p+w/2+.1,y0+1.15,.2,.05,.6,.05,0xc9ccc9)}
F.part((a+b)/2,hi+.3,.5,b-a+.5,.44,.5,0x3c4143);store(F,a-.1,b+.1,hi+.12,2,.55,0xe3e0d6)
// Schriftzug des Lokals auf der Front
F.text('news',(a+b)/2+(F===S?-5:0),hi+.3,.77,.34,'#7fd0c8','bold $ Arial',2);F.text('CAFÉ · MUSIKBAR',(a+b)/2+(F===S?2.2:0),hi+.3,.77,.25,'#f2efe4','600 $ Arial',3)}
S.text('TAGBLATT',0,e-6.65,.2,.58,'#5b6b73','bold $ Georgia',6);S.part(0,e-6.92,.14,4.6,.05,.1,0x8c9699,'trim');E.text('TAGBLATT',0,e-6.65,.2,.5,'#5b6b73','bold $ Georgia',6)
E.part(-E.l/2+.8,e-7.35,.07,.9,.2,.03,0x24407c);E.text('Oberer Graben',-E.l/2+.8,e-7.35,.1,.11,'#f4f4f0')
// Holzdeck, Mauer aus Granitquadern mit Stufen, Tische und Schirme
const deck=mat(tex(256,256,(g,f)=>{f(0,0,256,256,'#4a3f38');for(let i=0;i<8;i++){let l=92+rand()*26;f(i*32+1,0,29,256,`rgb(${l+12|0},${l|0},${l-9|0})`);for(let k=0;k<5;k++)f(i*32+2+rand()*26,0,1,256,'#00000018')}grain(g,18)}));deck.userData.ground=true;deck.polygonOffset=true;deck.polygonOffsetFactor=deck.polygonOffsetUnits=-4
const DS=5.6,DO=3.7,ls=S.l/2,lo=E.l/2;S.ground(deck,-ls+.4,ls,0,DS);E.ground(deck,-lo,lo-.6,0,DO);{let p=q=>[q[0],.02,q[1]],a=S.at(ls,0),b=S.at(ls,DS),c=E.at(-lo,DO);tri(deck,p(a),p(b),p(c),[0,0,3,0,3,3])}
let c1=S.at(ls-.2,DS),c2=E.at(-lo+.4,DO);lowWall(...S.at(-ls+.4,DS),...S.at(-.4,DS),.8);lowWall(...S.at(2.1,DS),...c1,.8);lowWall(...c1,...c2,.8);lowWall(...c2,...E.at(.6,DO),.8);lowWall(...E.at(2.4,DO),...E.at(lo-.6,DO),.8);lowWall(...S.at(-ls+.4,DS),...S.at(-ls+.4,.6),.8)
for(let i=0;i<3;i++)S.box(.85,.05+.03*(2-i),DS+.3+i*.3,2.6,.1,.3,i%2?0xa9a59d:0xb7b3ab)
hedge(...S.at(-ls+.4,DS-1.1),...S.at(-ls+.4,1),1.35,.6,false)
const dark=0x43484b;let n=0
for(let m of [-7.4,-5.5,-3.4,-1.5,2.9,4.9,6.9,8.2])for(let d of [1.15,2.75,4.5]){if(m> -2&&m<2.6&&d>3||[[-222.2,-74.8],[-214.8,-78.8]].some(t=>hypot(S.at(m,d)[0]-t[0],S.at(m,d)[1]-t[1])<1.1))continue;table(...S.at(m,d),n*1.3,2+(n++%3==0),dark)}
for(let m of [-4.9,-2.9,-.8,3.3])table(...E.at(m,1.1),n++*1.1,2,dark),m!=-.8&&table(...E.at(m,2.7),n*1.7,2,dark)
// Kunstrattan-Sessel in Grau, Schirme halb offen halb zu
for(let [F,m,d,open] of [[S,-6.5,3.6,1],[S,-3,3.9,0],[S,3.9,3.7,1],[S,7,3.6,0],[E,-3.9,2,1],[E,2.6,2.1,0]]){let [x,z]=F.at(m,d);if(open)shade(x,z,2.9,0xd6d2c6,F.rot,2.45);else{box(x,1.4,z,.05,2.8,.05,0x8d8f8c,0,slat);box(x,1.9,z,.34,1.7,.34,0xd6d2c6,0,cone);box(x,.06,z,.5,.12,.5,0x6c6a66)}collisions.push([x,z,.25])}
pot(...S.at(-.9,DS-.5),1.5);pot(...S.at(2.5,DS-.5),1.5);pot(...S.at(-.55,.7),1.6);pot(...S.at(2.2,.7),1.6)
// Speisetafel beim Eingang
{let f=S.foot(1.9,4.5);S.part(2,f+.62,3.9,.66,1.1,.07,0x22272a);S.part(2,f+.64,3.92,.56,.92,.07,0x1f5d5c);S.text('news',2,f+.85,3.97,.16,'#f4f1e6','bold $ Arial');S.text('Hüt: Mittagsmenü',2,f+.52,3.97,.055,'#f4f1e6');S.stop(2,3.9,.3)}
for(let w of measured.graben['1344773920'])if(!w.done){let F=plane(...w.slice(0,6));F.quad(tag,-F.l/2,F.l/2,F.base-.3,F.eave,.03)}
// Nachbarhäuser: ohne Läden mit Bogenlauben, dann graue Läden mit Eisenbalkon
for(let [id,x,z,o] of [['1344773919',-235.2,-71.9,{n:6,shutter:null,doors:[3],dormers:4,pipe:8.4}],['1344773919',-241,-82.7,{n:6,shutter:0x8f9b98,doors:[2],dormers:4}],['1344773918',-247.7,-65,{n:5,shutter:0xb4bab7,doors:[2],dormers:3,balcony:.5,shut:[0,7]}],['1344773918',-253.6,-75.9,{n:5,shutter:0xb4bab7,doors:[2],dormers:3}]]){let F=walls(id,x,z);zeile(F,-F.l/2,F.l/2,{wall:weiss,stone:0xa7a8a4,lowShutter:true,...o})
if(z> -73){let D=4.4,a=-F.l/2,t=a+(o.doors[0]+.5)*F.l/o.n,b=F.l/2;for(let [p,q] of [[a,t-1.3],[t+1.3,b]]){lowWall(...F.at(p,D),...F.at(q,D),.6,0x9c9b96);hedge(...F.at(p+.3,D-.7),...F.at(q-.2,D-.7),1.05,.6,false);for(let m=p+1.2;m<q-1;m+=2.2){box(...(c=>[c[0],.42,c[1]])(F.at(m,1.7)),.9,.9,.9,0x3c5e30,m,ball)}}
// Stufen mit Chromstahl-Handläufen
for(let s of [-1.15,1.15])for(let k=0;k<2;k++){let y=F.foot(t,2)+.95-k*.0;F.part(t+s,y-.05,2.65,.045,.045,2.5,0xb9bdbd);F.part(t+s,y-.5,1.5+k*2.3,.045,.95,.045,0xb9bdbd)}
if(id.endsWith('919'))for(let k=0;k<5;k++){let c=[0xd9c33a,0x6fa7b8,0xe0e0d8,0x7fae6a,0xd9c33a][k];for(let i=0;i<9;i++){let a0=PI*i/9,a1=PI*(i+1)/9,R=1.45-.1*k,y=F.base+1.55;F.part(t+R*(cos(a0)+cos(a1))/2,y+R*(sin(a0)+sin(a1))/2,.7+.62*k,.05,hypot(R*(cos(a1)-cos(a0)),R*(sin(a1)-sin(a0)))+.02,.05,c,'part',(a0+a1)/2)}for(let s of [-1,1])F.part(t+s*(1.45-.1*k),F.base+.7,.7+.62*k,.05,1.75,.05,c)}
if(id.endsWith('918')){F.part(3,F.base+3.95,.1,2.2,.5,.06,0x33414c);F.text('S Blue',3,F.base+3.95,.145,.32,'#f2efe6')}}}
for(let id of ['1344773919','1344773918'])for(let w of measured.graben[id])if(!w.done){let F=plane(...w.slice(0,6));F.quad(weiss,-F.l/2,F.l/2,F.base-.3,F.eave,.03)}}

// ---- Union, Oberer Graben 3: Kunststeinraster von 1951, zurückgesetztes Dachgeschoss, südbar an der Ecke ----
{const kunst=placed(plasterTex(18,true),0xf0e9d8),band=0xdcd3bf,metal=0x33383a,top=[4.75,7.9,11.05,14.2]
// Zylinderhut, Zeichen der südbar
const hut=(F,m,y)=>{F.part(m,y-.17,1.58,.5,.07,.04,0xf4f1e8);F.part(m,y+.02,1.58,.3,.34,.04,0xf4f1e8);F.part(m,y-.08,1.6,.3,.04,.03,0x1b1c1c)}
const union=(w,shop)=>{let F=plane(...w.slice(0,6)),{l,base,eave}=F,high=eave>19;F.quad(kunst,-l/2,l/2,base-.3,eave,.03);if(l<2.2)return F
let n=Math.max(1,Math.floor((l-1.1)/1.92)),s=(l-1.1)/n,H=high?17.55:eave-.5
for(let y of top){if(y<base-.2||y+2.9>H+.6)continue
for(let i=0;i<n;i++){let m=(i+.5)*s-(l-1.1)/2;F.part(m,y+1.42,.05,1.42,1.72,1,0xdbe2e6,(i*5+(y|0))%7<2?'curtain':'pane');for(let q of [-.72,0,.72])F.part(m+q,y+1.42,.1,.06,1.76,.07,metal);for(let q of [.55,2.3,1.85])F.part(m,y+q,.1,1.48,.06,.07,metal);F.part(m,y+.3,.07,1.42,.26,.04,0x4b4e4c)}
for(let i=0;i<=n;i++)F.part(i*s-(l-1.1)/2,y+1.3,.17,.3,2.9,.16,band);F.part(0,y-.02,.2,l,.22,.18,band)}
if(high){F.part(0,17.5,.3,l+.3,.28,.5,band);F.part(0,19.05,.06,l,2.75,.05,0x3b3f3f);let k=Math.max(1,Math.round(l/2.1));for(let i=0;i<k;i++)F.part((i+.5)*l/k-l/2,19,.1,l/k-.3,2.1,1,0xd5dee4,'pane');for(let i=0;i<=k;i++)F.part(i*l/k-l/2,19.05,.16,.14,2.75,.1,0xb9b2a0)
F.part(0,18.45,.52,l,.05,.05,0x8d9292);for(let m=-l/2;m<l/2;m+=1.3)F.part(m,18.1,.52,.04,.7,.04,0x8d9292,'trim');F.part(0,20.5,1.15,l+1.2,.26,1.3,0x6a6e6c)}
if(base>3)return F
// Erdgeschoss: hohe Schaufenster, Pfeiler, Vordach
let a=-l/2+.3,b=l/2-.3,c=Math.max(1,Math.round((b-a)/3.3)),W=(b-a)/c;for(let i=0;i<c;i++){let p=a+i*W;glas(F,p+.2,p+W-.2,base+.1,4.05,shop?.(F,p+W/2)??5,metal,2,.7);F.part(p,(base+4.3)/2,.16,.42,4.4-base,.2,0xbfb59d)}F.part(b,(base+4.3)/2,.16,.42,4.4-base,.2,0xbfb59d)
F.part(0,4.3,shop?.75:.2,l+.2,.3,shop?1.5:.4,0x565b5b);F.part(0,4.12,shop?.7:.18,l,.06,shop?1.4:.3,0xd8d5cb);return F}
for(let w of measured.graben['1285']){let west=near((w[0]+w[2])/2,-189.3)&&near((w[1]+w[3])/2,-122.8),sud=near(w[0],-178.42),shops=[['Esswerk',-121.6,'#3e4a2e','#f1ecd8',3],['Cembra',-116,'#f3f3f0','#1c8fc4',5],['TUI',-111.2,'#f3f3f0','#d6202e',5]],at=F=>m=>{let z=F.pt(m,0)[2];return z> -107.5?3:(shops.find(s=>Math.abs(s[1]-z)<2.6)||[0,0,0,0,5])[4]}
let F=union(w,w[5]>19&&w[4]<2?(f,m)=>west?at(f)(m):sud?3:5:null)
if(west){let mOf=z=>{let c=(F.pt(1,0)[2]-F.pt(0,0)[2]),z0=F.pt(0,0)[2];return (z-z0)/c}
for(let [t,z,bg,ink] of shops){let m=mOf(z);F.part(m,4.72,1.5,4.1,.56,.12,new T.Color(bg).getHex());F.text(t,m,4.72,1.58,.38,ink,'bold $ Arial')}
let m=mOf(-104.9);F.part(m,4.72,1.5,4.3,.62,.12,0x1b1c1c);F.text('südbar',m+.35,4.74,1.58,.46,'#f4f1e8','bold $ Georgia',2);hut(F,m-1.5,4.72)
m=mOf(-129.5);F.part(m,2.2,.3,1.9,.9,.05,0xdad6ca);F.text('Geschäftshaus Union',m,2.42,.33,.15,'#3b4042');F.text('Oberer Graben 3',m,2.05,.33,.15,'#3b4042')
// Bäume in Trögen und Velos vor dem Haus
for(let z of [-136.5,-133.8])for(let k=0;k<4;k++){let [x,Z]=F.at(mOf(z)+k*.62,2.5);box(x,0,Z,1,1,1,[0x2f4d63,0x8a2f2b,0x333a3c,0xd0cdc2][k],F.rot+PI/2,BIKE);collisions.push([x,Z,.4])}
// Terrasse der südbar am Trottoir entlang
for(let [z,d] of [[-104,1.2],[-106,1.3],[-108,1.25]]){table(...F.at(mOf(z),d),z,2,0x6b4a33,.68,0x8a5f3f)}for(let z of [-103,-109.4])pot(...F.at(mOf(z),1.9),1.3,0x5b4230)}
if(sud){F.part(0,4.72,1.5,5.4,.62,.12,0x1b1c1c);F.text('südbar',.4,4.74,1.58,.46,'#f4f1e8','bold $ Georgia',2);hut(F,-1.55,4.72);F.part(2.6,2.9,.55,.08,.95,.95,0x1b1c1c)
// Platz vor der Bar: Holztische, Bänke, Schirme, Kübel
for(let [m,d,n] of [[-2.2,1.5,2],[.2,1.4,2],[2.4,1.5,2],[-2.6,4,3],[0,4.1,3],[2.5,4,3],[-1.4,6.4,3],[1.4,6.4,3]])table(...F.at(m,d),m+d,n,0x6b4a33,.7,0x8a5f3f);for(let [m,d] of [[-1.3,2.8],[1.4,5.2]]){shade(...F.at(m,d),3,0xb8322e,F.rot+.1,2.45);F.stop(m,d,.25)}
for(let [m,d] of [[-4,2.2],[-4,5],[3.9,7]])pot(...F.at(m,d),1.5,0x5b4230);let f=F.foot(-3.4,7);F.part(-3.2,f+.6,7.2,.62,1.05,.06,0x3f2d20);F.part(-3.2,f+.62,7.22,.52,.88,.06,0x20221f);F.text('südbar',-3.2,f+.88,7.26,.13,'#f4f1e8','bold $ Georgia');F.text('offen ab 11 Uhr',-3.2,f+.55,7.26,.06,'#e9d9a0');F.stop(-3.2,7.2,.3)}}
// Anbau am Marktplatz mit dem Blumenmarkt
for(let w of measured.graben['1066']){let north=near(w[1],-157.3),F=plane(...w.slice(0,6));if(F.eave>19&&F.base>10){F.quad(kunst,-F.l/2,F.l/2,F.base,F.eave,.03);if(F.l>4){let n=Math.round(F.l/1.95);for(let y of [14.2])for(let i=0;i<n;i++)F.part((i+.5)*F.l/n-F.l/2,y+1.42,.05,1.42,1.72,1,0xdbe2e6,'pane'),F.part((i+.5)*F.l/n-F.l/2,y+1.42,.05,1.42,1.72,1,metal,'frameFar')}continue}
F=union(w,north?(()=>4):null);if(north){let m=F.l/2-4.6;F.part(m,4.75,1.5,6.4,.6,.12,0x23392e);F.text('BLUMENMARKT',m,4.76,1.58,.4,'#f2ead2','bold $ Georgia',4);F.quad(shopGlasses[3],m-3,m+3,.5,4,.16,1.9,1)}}}

// ---- Bürohaus am Pärkli, Oberer Graben 12 bis 16: Fensterbänder, gläserner Vorbau im Norden ----
{const panel=placed(plasterTex(8),0xe4e3dd),alu=0x8d9396
for(let w of measured.graben['117856053']){let F=plane(...w.slice(0,6)),{l,base,eave}=F,low=eave<7,x=(w[0]+w[2])/2,z=(w[1]+w[3])/2,ost=sin(F.rot)>.7;if(z>42)continue
F.quad(panel,-l/2,l/2,base-.4,eave,.03)
if(low){F.part(0,4.55,.4,l+.3,2.3,.45,0xb9bdbd);let n=Math.max(1,Math.round(l/2.3));for(let i=0;i<n;i++){let m=(i+.5)*l/n-l/2;F.part(m,4.72,.64,l/n-.2,1.45,1,0xe6eef2,'pane');F.part(m+l/n/2,4.72,.66,.14,1.6,.1,alu)}F.part(0,5.55,.55,l+.5,.2,.6,0x8d9294);F.part(0,3.78,.5,l+.3,.3,.5,0xa9aead)
if(base<1){let k=Math.max(1,Math.round(l/3));for(let i=0;i<k;i++)glas(F,(i/k-.5)*l+.12,((i+1)/k-.5)*l-.12,base+.05,3.3,i%2?5:4,0x3b4042,2,.5)}}
else{if(l<2)continue
for(let y of [4.9,8.45,12,15.55]){if(y-.9<base)continue;let n=Math.max(1,Math.round((l-.8)/1.55)),s=(l-.8)/n;F.part(0,y,.04,l-.8,1.62,.02,0x4d5456);for(let i=0;i<n;i++){let m=(i+.5)*s-(l-.8)/2;F.part(m,y,.07,s-.12,1.5,1,0xdde6ea,(i*3+(y|0))%5?'pane':'curtain');F.part(m-s/2,y,.14,.1,1.62,.1,0xd9dcda)}F.part(0,y-.88,.2,l-.6,.09,.2,0xcfcfc9);F.part(0,y+.86,.12,l-.6,.08,.12,0xcfcfc9)}
F.part(0,eave-.05,.2,l+.2,.24,.4,0xa9acaa)
if(base<1){F.part(0,3.55,.16,l,.24,.2,0xc9c9c3);let k=Math.max(1,Math.round(l/3.1));for(let i=0;i<k;i++)glas(F,(i/k-.5)*l+.16,((i+1)/k-.5)*l-.16,base+.1,3.25,ost?[3,0,4,3][i%4]:5,0x3b4042,2,.5)
if(ost&&l>5)for(let [t,Z,bg,ink] of [['Café im Pärkli',-6.9,'#7b2430','#f5e9cc'],['Cards and Dice',1.2,'#22262c','#f0b73a'],['Orsena Optik',8.6,'#eceae3','#31506b'],['Fatboys',26.5,'#16181a','#f2c230']]){let c=F.pt(1,0)[2]-F.pt(0,0)[2],m=(Z-F.pt(0,0)[2])/c;if(Math.abs(m)>l/2-.4)continue;let W=Math.min(4.6,l-.6);m=Math.max(-l/2+W/2,Math.min(l/2-W/2,m));F.part(m,3.56,.22,W,.56,.1,new T.Color(bg).getHex());F.text(t,m,3.56,.285,.36,ink,'bold $ Georgia')
if(Z<0){store(F,-l/2+.4,l/2-.4,3.2,1.7,.45,0x8f2a33);for(let k of [-3.6,-1.3,1.1,3.4])table(...F.at(k,1.1),k,2,0x3c3a37);pot(...F.at(-4.5,1.1),1.2);pot(...F.at(4.5,1.1),1.2)}}}}}}

// ---- Dunkelrotes Haus mit Metallfenstern und weisses Haus mit grünen Läden gegenüber dem Pärkli ----
for(let w of measured.graben['290512538']){let F=plane(...w.slice(0,6)),{l,base,eave}=F;if(l<1)continue
if(w[1]< -10){F.quad(weiss,-l/2,l/2,base-.4,eave,.03);let n=4,s=l/n;for(let i=0;i<n;i++){let m=(i+.5)*s-l/2;for(let y of [6.1,9.1,12.1,15.1])fenster(F,m,y,1.1,1.65,{stone:0xc9c5b8,shutter:null,closed:false,shutterless:1}),(i*3+(y|0))%4==0&&F.part(m,y+.3,.09,1.05,1,.05,0x2f5b4a)
F.part(m,base+1.95,.06,1.5,2.5/1.9,1,0xd3dbe0,'arch');F.part(m,base+1.95,.03,1.53,2.5/1.88,.9,0xbcb6a6,'ring');F.part(m,base+1.7,.1,.06,2.2,.05,0xf2f0ea);F.part(m,base+2.1,.1,1.4,.06,.05,0xf2f0ea)}
F.part(0,4.5,.12,l,.26,.22,0xc9c5b8);F.part(0,eave-.1,.4,l+.2,.26,.6,0xbab5a7)
for(let y of [8,11]){F.part(1.2,y,.5,2.6,.14,1,0xd2cdbf);F.part(1.2,y+.95,.97,2.6,.05,.05,0x5c6361);for(let i=0;i<=11;i++)F.part(1.2+(i/11-.5)*2.5,y+.5,.96,.03,.9,.03,0x5c6361,'trim');for(let i=0;i<9;i++){let p=F.pt(1.2+(i/8-.5)*2.3,0,1.05);put('part',p[0],y+.98,p[2],F.rot,.26,.22,.2,i%3?0x4d7a3c:0xc23b4a)}}}
else{const rot=0x5b2b2b,r2=0x6d3634;F.part(0,(base+eave)/2,.04,l,eave-base+.3,.12,rot);let n=Math.max(1,Math.round(l/1.45)),s=l/n;for(let y of [1.9,5.2,8.3,11.4,14.3]){if(y>eave-1)continue;for(let i=0;i<n;i++){let m=(i+.5)*s-l/2;F.part(m,y,.14,s-.16,y<3?2.6:2.2,1,y<3?0xffe9c9:0xcfd8de,'pane');F.part(m,y+.55,.2,s-.1,.07,.08,r2)}for(let i=0;i<=n;i++)F.part(i*s-l/2,y,.24,.13,2.9,.14,r2);F.part(0,y-1.5,.26,l+.06,.42,.18,r2)}F.part(0,eave+.05,.5,l+.3,.3,.7,0x4a2826)}}

// Gartenwirtschaft des «Neugass»: weisses Gestell mit Glasdach vor dem lachsfarbenen Haus
{let F=plane(-185.5,-43.2,-190.86,-33.15,-.3,12.6),h=3,D=3.6,a=-F.l/2+.3,b=F.l/2-.3,y=F.foot(0,0)+.1,c=0xf1f1ec;for(let i=0;i<5;i++){let m=a+(b-a)*i/4;F.part(m,y+h/2,D,.11,h,.11,c);F.part(m,y+h+.1,D/2,.09,.14,D,c);F.stop(m,D-.05,.15)}for(let d of [D,.4])F.part(0,y+h+.02,d,b-a+.1,.18,.12,c);F.part(0,y+h-.02,D+.08,3.6,.4,.06,0x3d4442);F.text('NEUGASS',0,y+h-.02,D+.12,.3,'#f3ead6','bold $ Georgia',5);F.part(0,y+h+.2,D/2+.1,b-a+.4,.05,D,0xe3e9e7)
for(let i=0;i<4;i++)for(let d of [1.1,2.6])table(...F.at(a+1.2+i*2.45,d),i+d,2,0x4b4a45,.7,0xd9c9a8);for(let i=0;i<4;i++)if(i!=2)hedge(...F.at(a+.2+i*2.5,D),...F.at(a+2.2+i*2.5,D),.75,.4,false)}

// ---- Belag: Asphalt auf Trottoirs und Platz, Randsteine aus Granit, runde Strassenecken ----
const layer=(m,o)=>{m.userData.ground=true;m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=o;return m}
const asphalt=layer(mat(tex(512,512,(g,f)=>{f(0,0,512,512,'#8a8781');grain(g,34);g.strokeStyle='#5f5c5866';g.lineWidth=2;for(let i=0;i<3;i++){g.beginPath();let x=rand()*512,y=rand()*512;g.moveTo(x,y);for(let k=0;k<7;k++)g.lineTo(x+=rand()*70-25,y+=rand()*60-15);g.stroke()}f(60,300,120,84,'#7c797455');f(330,80,90,130,'#98959055')})),-2.3),stein=layer(mat(null,0xb9b5ac),-2.7)
const skin=p=>{for(let t of T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])){let q=t.map(i=>p[i]);tri(asphalt,...q.map(([x,z])=>[x,-.016,z]),q.flat().map(v=>v/7))}}
skin([[-262,-158],[-238,-168],[-206,-167],[-193,-159.5],[-166,-157.8],[-166,-150],[-180,-142],[-176,-120],[-163,-104],[-168.5,-98],[-172,-93],[-176,-84],[-174,-72],[-177,-62],[-180,-50],[-187,-42],[-192,-30],[-198,-12],[-203,4],[-204,20],[-244,20],[-255,-2],[-262,-28],[-280,-20],[-300,-31],[-318,-76],[-322,-92],[-345,-106],[-345,-110],[-300,-138]])
let marks=[],roadsHere=[]
for(let [id,p,b,h,n] of data)if(!b&&h&&['secondary','residential','service','living_street'].includes(h)&&p.some(([x,z])=>x> -345&&x< -160&&z> -172&&z<30)&&p.every(([x,z])=>x<-130)){p=clipCore(p);roadsHere.push([p,h,n])
let w=h=='service'?2.1:h=='residential'?3:4,disc=(m,x,z,r)=>{let y=m===stein?-.011:0;for(let i=0;i<14;i++){let a=i*PI/7,c=(i+1)*PI/7;tri(m,[x,y,z],[x+r*sin(a),y,z+r*cos(a)],[x+r*sin(c),y,z+r*cos(c)],[.5,.5,.5+.3*sin(a),.5+.3*cos(a),.5+.3*sin(c),.5+.3*cos(c)])}}
for(let j=0;j<p.length;j++){let [x,z]=p[j];if(z< -172||x<-344)continue;disc(stein,x,z,w+.3);disc(street,x,z,w);if(!j)continue
let [u,v]=p[j-1],l=hypot(x-u,z-v),dx=(z-v)/l*(w+.3),dz=-(x-u)/l*(w+.3);quad(stein,[u+dx,-.011,v+dz],[x+dx,-.011,z+dz],[x-dx,-.011,z-dz],[u-dx,-.011,v-dz],1,1)}}
// Gelbe Streifen, weisse Leitlinien, Busspur
const gelb=layer(mat(null,0xe3b62e),-7),weissFarbe=layer(mat(null,0xe9e8e2),-7)
const strip=(m,x,z,u,v,w)=>{let l=hypot(u-x,v-z)||1,dx=(v-z)/l*w/2,dz=-(u-x)/l*w/2;quad(m,[x+dx,.035,z+dz],[u+dx,.035,v+dz],[u-dx,.035,v-dz],[x-dx,.035,z-dz],1,1)}
const zebra=(x,z,u,v,w=4)=>{let l=hypot(u-x,v-z),n=Math.round(l/1.05),X=(v-z)/l*w/2,Z=-(u-x)/l*w/2;for(let i=0;i<n;i++){let k=(i+.5)/n,a=x+(u-x)*k,b=z+(v-z)*k;strip(gelb,a-X,b-Z,a+X,b+Z,.5)}}
zebra(-212.6,-54.8,-204.2,-52.6);zebra(-216.9,-69.6,-216.7,-60.6);zebra(-207.7,-92.2,-200,-92.4);zebra(-195.8,-91.6,-188.2,-89.6);zebra(-232.8,-150.3,-225.2,-150.6);zebra(-216.7,-151.6,-210.8,-152.2);zebra(-238.6,-161.6,-238,-154.4)
const dash=(p,off,on,gap,m=weissFarbe,w=.14,from=8,to=8)=>{let L=0;for(let i=1;i<p.length;i++)L+=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);let pos=s=>{for(let i=1;i<p.length;i++){let l=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(s<=l||i==p.length-1){let k=s/l,dx=(p[i][1]-p[i-1][1])/l,dz=-(p[i][0]-p[i-1][0])/l;return [p[i-1][0]+(p[i][0]-p[i-1][0])*k+dx*off,p[i-1][1]+(p[i][1]-p[i-1][1])*k+dz*off]}s-=l}};for(let s=from;s+on<L-to;s+=on+gap)strip(m,...pos(s),...pos(s+on),w)}
for(let [p,h,n] of roadsHere)if(n=='Oberer Graben'&&p.length>3)dash(p,0,2.4,3.2,weissFarbe,.14,10,26)
dash([[-262,-43.5],[-255,-46],[-226,-61],[-222,-63]],-.2,2.6,2.2);dash([[-250,-48.6],[-226,-61]],-2.1,1.4,1.6,gelb,.16,2,2)
// BUS-Schrift und Haltekante der Poststrasse
{const schrift=layer(mat(tex(256,128,g=>{g.clearRect(0,0,256,128);g.fillStyle='#e3b62e';g.font='bold 120px Arial';g.textAlign='center';g.fillText('BUS',128,108,250)})),-8);schrift.alphaTest=.4;let c=[-237,-53.2],a=[.885,-.465],b=[.465,.885],q=(s,t)=>[c[0]+a[0]*s+b[0]*t,.012,c[1]+a[1]*s*-1+b[1]*t*-1];let P=(s,t)=>[c[0]+.465*s+.885*t,.012,c[1]+.885*s-.465*t];quad(schrift,P(-1.1,-1),P(1.1,-1),P(1.1,1),P(-1.1,1),1,1)}
// Parkfelder Am Pärkli: links weiss, rechts gelb vor dem Bürohaus
{let A=[-252.6,-37],B=[-242.3,-8],l=hypot(B[0]-A[0],B[1]-A[1]),dx=(B[0]-A[0])/l,dz=(B[1]-A[1])/l,at=(s,q)=>[A[0]+dx*s-dz*q,A[1]+dz*s+dx*q];strip(weissFarbe,...at(0,-2),...at(l-3,-2),.12);for(let s=0;s<l-2;s+=s<9?.9:5.4)strip(weissFarbe,...at(s,-2),...at(s,-4),.1)
strip(gelb,...at(4,2.2),...at(l+14,2.2),.12);for(let s=4;s<l+15;s+=2.6)strip(gelb,...at(s,2.2),...at(s+1.4,6.2),.11)
// Hecke, Velos, Trafokasten, Abfallsammelstelle
hedge(...at(1,-4.9),...at(18,-4.9),1.35,1);for(let i=0;i<7;i++){let [x,z]=at(1+i*.85,-3.1);box(x,0,z,1,1,1,[0x2f4d63,0xd9d7cf,0x8a2f2b,0x2c3133,0x3f6b4a,0xc9a33a,0x45494c][i],atan2(-dz,dx)+PI/2,BIKE);collisions.push([x,z,.4]);if(i%2==0){box(x+.4*dx,.42,z+.4*dz,.05,.84,.9,0x9da3a5,atan2(-dz,dx))}}
{let [x,z]=at(20.3,-4.8);box(x,.85,z,2.6,1.7,1.1,0x6b6f6d,atan2(-dz,dx));box(x,1.72,z,2.75,.1,1.25,0x565a58,atan2(-dz,dx));collisions.push([x-.5*dx,z-.5*dz,.5],[x+.7*dx,z+.7*dz,.5])}
for(let i=0;i<3;i++){let [x,z]=at(23.5+i*1.5,-4.3);box(x,.55,z,.8,1.1,.8,0xb5babb,0,rod8);box(x,1.14,z,.84,.1,.84,0x8f9596,0,rod8);box(x-.2,1.35,z,.1,.4,.1,0x8f9596);collisions.push([x,z,.45])}}

// ---- Pärkli: Roman Signers Wasserturm, Stauden, Bänke, Wartehaus ----
{let i=measured.fountains.findIndex(f=>hypot(f[0]+232.8,f[1]+21)<2);if(i>=0)measured.fountains.splice(i,1)
const X=-232.8,Z=-21.8,y=G(X,Z);for(let [a,b] of [[-.42,-.42],[.42,-.42],[-.42,.42],[.42,.42]])put('part',X+a,y+3.1,Z+b+.05,0,.1,6.3,.1,0x565e62);for(let h of [1.6,3.3,5])for(let s of [-.42,.42]){put('part',X,y+h,Z+s+.025,0,.84,.06,.05,0x565e62);put('part',X+s,y+h,Z+.42,0,.05,.06,.84,0x565e62)}put('part',X,y+6.25,Z+.55,0,1.1,.1,1.1,0x565e62)
box(X,6.95,Z,.9,1.25,.9,0xc4231f,0,rod8);for(let h of [6.38,6.75,7.15,7.52])box(X,h,Z,.95,.06,.95,0xa81c19,0,rod8)
// Wasserstrahl und nasser Rost
box(X+.1,3.1,Z+.1,.035,6.2,.035,0xcfe4ec,0,rod6);box(X-.06,3.1,Z+.03,.02,6.2,.02,0xdcebf1,0,rod6);box(X,.03,Z,2.4,.06,2.4,0x6f7375,0,slat);box(X,.05,Z,2,.05,2,0x3a4346,0,slat);collisions.push([X,Z,.75])
// Rasen mit Staudenrand
let bed=[[-239.3,-39.9],[-224.2,-47.8],[-227.3,-36],[-230.6,-19],[-233,-12.6],[-236.2,-24]];fill(bed,.02,grass);for(let i=0;i<bed.length;i++){let [x,z]=bed[i],[u,v]=bed[(i+1)%bed.length],l=hypot(u-x,v-z);if(i==2||i==4)continue;for(let s=.8;s<l;s+=1.25){let k=s/l,q=(s*13|0)%5;shrub(x+(u-x)*k,z+(v-z)*k,.5+.12*q,1.15,q==1?[0x7a5f8a,0x5a7a3c,0x8f6f9a]:q==3?[0xb9a24a,0x5a7a3c,0x6b8a45]:undefined)}}
// Bänke am Weg
for(let [x,z,a] of [[-227.6,-28,1.38],[-229.3,-19.5,1.38],[-241.2,-35,-1.25],[-238.8,-27,-1.25],[-233,-50.9,-2.65]]){let q=(m,y,d,w,h,t,c)=>box(x+m*cos(a)+d*sin(a),y,z-m*sin(a)+d*cos(a),w,h,t,c,a);for(let k of [-.15,0,.15])q(0,.45,k,1.8,.05,.13,0x6b4b33);for(let k of [.62,.78])q(0,k,-.27,1.8,.12,.04,0x6b4b33);for(let s of [-.75,.75]){q(s,.22,0,.06,.44,.4,0x2c3133);q(s,.6,-.25,.05,.5,.05,0x2c3133)}collisions.push([x+.45*cos(a),z-.45*sin(a),.3],[x-.45*cos(a),z+.45*sin(a),.3])}
// Wartehaus Poststrasse mit Anzeige
{let F=plane(-230.8,-52.1,-226.4,-54.5,0,3);F.rot+=0;let f=F.foot(0,0),g=(m,y,d,w,h,t,c,k='part')=>F.part(m,f+y,d,w,h,t,c,k),c=0x4a5053;for(let m of [-2.3,0,2.3]){g(m,1.25,.05,.08,2.5,.08,c);F.stop(m,0,.15)}g(0,2.55,.75,5.2,.14,1.75,c);g(0,2.46,.72,5,.05,1.6,0xd9dbd8);for(let m of [-1.15,1.15])g(m,1.3,.03,2.1,1.9,1,0xe9f0f2,'pane'),F.side(m,f+1.3,-.0,2.1,1.9,1,0xe9f0f2,'pane',PI);for(let s of [-1,1]){F.side(s*2.3,f+1.3,.75,1.2,1.9,1,0xe9f0f2,'pane',PI/2);F.side(s*2.3,f+1.3,.75,1.2,1.9,1,0xe9f0f2,'pane',-PI/2)}
g(-.6,.46,.55,2.4,.06,.4,0x6b4b33);for(let s of [-1.5,.3])g(s,.22,.5,.06,.44,.3,c);g(1.5,1.35,.14,1.1,1.5,.05,0xf1efe8);F.text('Fahrplan',1.5,f+1.95,.18,.14,'#2b3337');g(3.2,1.7,1.1,.1,3.4,.1,0x9aa0a2);g(3.2,3.1,1.15,1.15,.62,.14,0x1b1d1e);F.text('Poststrasse',3.2,f+3.22,1.24,.16,'#ffb52e');F.text('5  Bus  3’',3.2,f+2.98,1.24,.15,'#ffb52e');F.stop(3.2,1.05,.15)}}

// ---- Ampeln und Schilder an den Übergängen ----
const signal=(x,z,a)=>{let p=(m,y,d,w,h,t,c,g)=>box(x+m*cos(a)+d*sin(a),y,z-m*sin(a)+d*cos(a),w,h,t,c,a,g);p(0,1.6,0,.12,3.2,.12,0x8f9698,slat);p(0,2.9,.12,.32,.95,.24,0x191b1c);for(let i=0;i<3;i++)p(0,3.18-i*.28,.25,.2,.2,.03,[0xff3a2a,0x4a3a14,0x123f22][i],ball);p(-.24,2.5,0,.24,.5,.2,0x191b1c);p(0,1.05,.1,.13,.2,.1,0xe8c62e);collisions.push([x,z,.16])}
for(let q of [[-213.6,-57.6,.4],[-203,-49.6,3.5],[-219,-58.3,-1.1],[-208.9,-94.9,2.7],[-187.2,-93,3.4],[-233.9,-153.2,-1.6],[-223.8,-153.4,.1],[-217.6,-154.6,2.8]])signal(...q)
// Parkwächter-Tafel, Einbahn und Parkschild Am Pärkli
const blau=(t,x,z,a,c=0x2456a8,y=2.3)=>{let F=plane(x-cos(a),z+sin(a),x+cos(a),z-sin(a),0,1),f=G(x,z);F.part(0,f+y/2+.3,.03,.07,y+.6,.07,0x8f9698);F.part(0,f+y,.09,.55,.55,.04,0xf3f3ef);F.part(0,f+y,.1,.5,.5,.04,c);F.text(t,0,f+y,.13,.36,'#ffffff','bold $ Arial');collisions.push([x,z,.12])}
blau('P',-243.6,-16.2,-.4);blau('↑',-249.4,-42.2,2.75)}
