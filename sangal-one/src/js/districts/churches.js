// SANGAL ONE · Kirchen ausserhalb der Altstadt: St. Leonhard, Linsebühl, St. Otmar, Christuskirche
// Mauern und Dächer stammen aus den vermessenen Daten; Farben, Fenster, Türme und Ziegelmuster werden hier aufgesetzt.

// Dachflächen eines Hauses (Nummer oder Objekt aus t.houses) mit eigenem Material überziehen: waehle(Normale, Höhe, x, z) gibt [Material, Farbe] oder null
const placeRoof=(t,id,B,waehle)=>{let at=0,s=t.shapes;for(let h of t.houses){if(h.id!=id&&h!=id){at+=h.r;continue}
for(let i=at*9;i<(at+h.r)*9;i+=9){let p=[0,3,6].map(k=>[t.cx+s[i+k]/50,s[i+k+1]/50,t.cz+s[i+k+2]/50]),e=p[1].map((v,k)=>v-p[0][k]),f=p[2].map((v,k)=>v-p[0][k]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=hypot(...n);if(l<1e-3)continue
n=n.map(v=>v/l*(n[1]<0?-1:1));let m=hypot(n[0],n[2]),y=(p[0][1]+p[1][1]+p[2][1])/3,c=waehle(n,y,(p[0][0]+p[1][0]+p[2][0])/3,(p[0][2]+p[1][2]+p[2][2])/3);if(!c)continue
let ux=m>.02?-n[2]/m:1,uz=m>.02?n[0]/m:0,S=c[2]||2.4,uv=q=>[(q[0]*ux+q[2]*uz)/S,(m<.2?q[0]*uz-q[2]*ux:q[1]/Math.max(m,.3))/S]
p=p.map(q=>q.map((v,k)=>v+n[k]*.07));B.tri(c[0],c[1],...p,...p.map(uv))}return}}
{
// Dächer in Ortsfarbe, Mauern aus den Daten
QUARTER_HOUSES['89585097']={wall:0xd8c8a6,roof:0x7a4a36}   // St. Leonhard: gelblicher Sandstein
QUARTER_HOUSES['89528712']={wall:0xd9d4c6,roof:0x55595a}   // Linsebühl: heller Kalkstein
QUARTER_HOUSES['309756288']={wall:0xdad7cd,roof:0xa9503a}  // St. Otmar: hellgrauer Sandstein, rote Ziegel
QUARTER_HOUSES['308387984']={wall:0xf0ede4,roof:0x63686c}  // Christuskirche: Backstein, Schieferdach
QUARTER_HOUSES['125286545']={wall:0xe8dfc9}                // St. Fiden
let mt=null
function materials(){if(mt)return mt
const S=placeMat
// Glasierte Ziegel mit Rautenmuster wie auf St. Leonhard
const rauten=S(tex(256,256,(g,f)=>{let F=['#7c3a28','#c9a23c','#3f6240','#5b2c22'];for(let y=0;y<32;y++)for(let x=0;x<32;x++){let a=Math.abs((x+y)%16-8),b=Math.abs((x-y+64)%16-8),k=a==0||b==0?1:a==1||b==1?3:a+b<7?2:0;f(x*8,y*8,8,8,F[k]);f(x*8,y*8,8,1.5,'#2a1a1466')}grain(g,16)}))
const ziegel=S(tex(128,128,(g,f)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){let v=205+rand()*50|0;f(x*8+(y%2)*4,y*8,8,8,`rgb(${v},${v},${v})`);f(x*8+(y%2)*4,y*8,1,8,'#00000022');f(0,y*8,128,1.6,'#00000055')}}))
const schiefer=S(tex(128,128,(g,f)=>{for(let y=0;y<16;y++)for(let x=-1;x<12;x++){let v=170+rand()*60|0;f(x*12+(y%2)*6,y*8,11.4,8,`rgb(${v},${v},${v+6})`);f(0,y*8,128,1.3,'#22262a88')}}),{roughness:.6})
const kupfer=S(tex(64,64,(g,f)=>{f(0,0,64,64,'#eef2ee');for(let i=0;i<40;i++)f(rand()*64,rand()*64,1+rand()*3,6+rand()*18,'#5a6a6030');f(0,0,3,64,'#6d7a72')}),{roughness:.6})
// Backstein im Kreuzverband
const backstein=S(tex(256,256,(g,f)=>{f(0,0,256,256,'#c9b7a2');for(let y=0;y<32;y++)for(let x=-1;x<(y%2?17:9);x++){let w=y%2?16:32,c=[['#b5532f'],['#a9482a'],['#bd5e38'],['#98402a'],['#b04e2c']][Math.floor(rand()*5)][0];f(x*w+(y%4>1?8:0),y*8,w-1.4,6.9,c)}grain(g,16)}))
const quader=S(plasterTex(16,true))
const uhr=(bg,ring,zahl)=>S(tex(256,256,(g,f)=>{g.translate(128,128);let kreis=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()};kreis(127,zahl);kreis(121,ring);kreis(82,bg);for(let i=0;i<12;i++){g.rotate(PI/6);f(-5,-116,10,28,zahl)}g.rotate(1.9);f(-5,-88,10,100,zahl);g.rotate(2.4);f(-7,-60,14,70,zahl);kreis(9,zahl)}),{alphaTest:.5,side:T.FrontSide})
return mt={rauten,ziegel,schiefer,kupfer,backstein,quader,uhrRot:uhr('#d9c8a4','#8b2f24','#e8c860'),uhrBlau:uhr('#e6e2d4','#6f93b8','#26303a'),uhrWeiss:uhr('#ece8da','#ece8da','#26282a'),rose:S(tex(256,256,(g,f)=>{g.translate(128,128);g.fillStyle='#c9c3b2';g.beginPath();g.arc(0,0,127,0,7);g.fill();g.fillStyle='#27405e';g.beginPath();g.arc(0,0,106,0,7);g.fill();g.strokeStyle='#c9c3b2';g.lineWidth=7;for(let i=0;i<8;i++){g.rotate(PI/4);g.beginPath();g.moveTo(0,-30);g.lineTo(0,-106);g.stroke();g.beginPath();g.arc(0,-74,24,0,7);g.stroke()}g.beginPath();g.arc(0,0,30,0,7);g.stroke()}),{alphaTest:.5})}}
// Bauteil mit absoluter Höhe an eine Wand setzen
const an=w=>(k,m,Y,d,W,H,t,c,tilt)=>w.add(k,m,Y-w.y0,d,W,H,t,c,tilt)
const scheibe=(w,B,M,m,Y,d,r)=>B.quad(M,0xffffff,w.at(m-r,Y-w.y0-r,d),w.at(m+r,Y-w.y0-r,d),w.at(m+r,Y-w.y0+r,d),w.at(m-r,Y-w.y0+r,d))
const spitzFenster=(A,m,Y,W,H,c,k='spitzfenster',tint=0xffffff)=>{A(k,m,Y,.05,W,H/2.7,1,tint);A('spitzrahmen',m,Y,0,W,H/2.7,1.3,c);A('part',m,Y-H/2-.1,.14,W*1.4,.2,.4,c)}
const rundFenster=(A,m,Y,W,H,c,k='arch',tint=0xd8e0e4)=>{A(k,m,Y,.05,W,H/1.9,1,tint);A('rund',m,Y,0,W,H/1.9,1.2,c);A('part',m,Y-H/2-.08,.12,W*1.4,.16,.34,c)}
const reihe=(w,step,fn,rand=0)=>{let n=Math.max(1,Math.round((w.l-rand)/step)),s=(w.l-rand)/n;for(let i=0;i<n;i++)fn((i+.5)*s-(w.l-rand)/2,i,n);return s}
const gurt=(w,A,Y,h,t,c)=>A('part',0,Y,t/2-.02,w.l+t*.9,h,t,c)
const key=(X,Z)=>Math.floor((X+345)/200)+','+Math.floor((Z+415)/200)
const kirche=(X,Z,id,fn)=>landmark(key(X,Z),(t,g)=>{let B=placeBuilder();fn(t,materials(),B,placeWalls(t,id));B.flush(g,false)})
// Spitze mit Kugel und Kreuz
const kreuz=(X,Y,Z,rot,c=0xd8b24a)=>{put('kugel',X,Y,Z,rot,.55,.55,.55,c);put('part',X,Y+1.2,Z,rot,.1,2.2,.1,c);put('part',X,Y+1.5,Z,rot,1,.1,.1,c)}

// St. Leonhard (1887): Strassenturm mit Uhr im Giebel, Schieferhelm, buntes Ziegeldach
kirche(-901,471,'89585097',(t,M,B,W)=>{const C1=0xc4b18b,C2=0xb19c76
placeRoof(t,'89585097',B,(n,y)=>y>34||n[1]<.42&&y>26?[M.schiefer,0x6a6f72]:y>13.5&&n[1]<.95?[M.rauten,0xffffff,4.2]:null)
for(let w of W){let A=an(w),{l,y0,y1}=w;if(l<1.6)continue
if(y1>34){if(l<5)continue
for(let s of [-1,1]){A('part',s*(l/2-.35),(y0+16)/2,.3,1.1,16-y0,1,C1);A('part',s*(l/2-.35),22.6,.16,1,13.4,.7,C1);A('part',s*(l/2-.35),32.6,.08,.8,7,.4,C1)}
for(let [Y,h] of [[10.5,.35],[16,.5],[22.4,.35],[29.2,.5],[35.9,.5]])gurt(w,A,Y,h,.5,C2)
for(let m of [-1.15,1.15])spitzFenster(A,m,32.3,1.2,5.2,C1,'laden',0x6b5a48);for(let m of [-1,1])spitzFenster(A,m,25.6,.5,2.8,C1);spitzFenster(A,0,19.2,.7,3.2,C1)
scheibe(w,B,M.uhrRot,0,38.5,.16,1.45);let T2=Math.atan2(7.4,3.6);for(let s of [-1,1])A('part',s*1.8,39.9,.1,8.1,.45,.5,C2,-s*T2)
if(w.street&&!w.raised){spitzFenster(A,0,y0+2.5,2.5,5.2,C2,'spitztor');A('spitzrahmen',0,y0+2.7,.3,3,2.15,2.2,C1);for(let s of [-1,1])A('part',s*1.35,y0+6.8,.55,3.6,.3,.9,C2,-s*.95);A('part',0,y0+.2,1,4.4,.4,1.6,C2)}
else spitzFenster(A,0,13.2,1.1,3.6,C1)}
else if(y1>15){gurt(w,A,Math.max(y0,7)+.7,1.4,.3,C2);gurt(w,A,y1-.3,.6,.5,C1)
let Y=Math.max(y0+4.5,13.6),H=Math.min(8,(y1-Y)*1.5)
if(w.raised&&y0>14)continue
if(l>8){let giebel=w.ridge>y1+4;if(giebel){spitzFenster(A,0,15.4,4.4,11.5,C1,'spitzgross');for(let s of [-1,1]){A('part',s*(l/2-.3),(y0+19)/2,.5,1,19-y0,1.2,C1);let g=w.ridge-y1;A('part',s*l/4,y1+g/2+.1,.05,hypot(l/2,g)+.3,.4,.6,C2,-s*Math.atan2(g,l/2))}scheibe(w,B,M.rose,0,23.6,.12,1)}
else{let s=reihe(w,4.6,m=>spitzFenster(A,m,Y,2,H,C1,'spitzfenster'));for(let m=-l/2;m<=l/2+.1;m+=s){A('part',m,(y0+17)/2,.5,.8,17-y0,1.1,C1);A('part',m,17.2,.35,.9,.35,.9,C2)}}}
else if(l>2.4){spitzFenster(A,0,Y,Math.min(1.5,l*.42),H,C1);for(let s of [-1,1])A('part',s*l/2,(y0+17)/2,.25,.7,17-y0,.8,C1)}}
else if(y1-y0>3&&l>2){gurt(w,A,y1-.2,.4,.3,C2);rundFenster(A,0,(y0+y1)/2,.9,2.2,C1)}}
// Eckfialen am Turmhelm und Kreuz
let [X,Z]=[-886.2,462.2];for(let k=0;k<4;k++){let r=(31+45+90*k)*PI/180;put('hip',X+4.6*cos(r),36.2,Z+4.6*sin(r),-.54,1.1,4.6,1.1,0x6f9482);put('part',X+4.6*cos(r),34.6,Z+4.6*sin(r),-.54,1.1,3.4,1.1,C1)}
kreuz(X,69.2,Z,.5,0x7fa08e)})

// Linsebühl (1897): Neurenaissance, hoher Glockenturm mit blauer Uhr und grüner Laterne, geschweifter Giebel
kirche(723,-268,'89528712',(t,M,B,W)=>{const C1=0xe9e5d8,C2=0xb9b3a3,GR=0x6fa08e
placeRoof(t,'89528712',B,(n,y)=>y>37?[M.kupfer,0x6fa392]:y>35?[M.quader,0xe2ddcf]:n[1]<.95?[M.schiefer,y<12.8?0x51565a:0x6d6a66]:null)
for(let w of W){let A=an(w),{l,y0,y1}=w;if(y0>36.5){w.face(B,M.kupfer,0x6fa392,-l/2,l/2,0,y1-y0,.05);if(l>1)rundFenster(A,0,(y0+y1)/2,l*.5,(y1-y0)*.7,0x86b5a4,'arch',0x3a4448)}if(l<2.2||y0>36.5)continue
if(y1>30){for(let [Y,h,d] of [[6.2,.5,.5],[13.6,.9,.9],[24,.5,.6],[30.2,.6,.7],[35.6,.8,1.1]])gurt(w,A,Y,h,d,C1)
for(let s of [-1,1]){A('part',s*(l/2-.5),19,.14,1,10.4,.35,C1);A('part',s*(l/2-.5),27.2,.12,.9,5.6,.3,C1);A('part',s*(l/2-.45),33,.12,.8,4.6,.3,C1);if(!w.raised)for(let Y=y0+.7;Y<13;Y+=1.3)A('part',s*(l/2-.6),Y,.1,1.3,.72,.26,C2)
A('part',s*(l/2-.35),36.9,-.3,.75,2.4,.75,C1);put('kugel',...w.at(s*(l/2-.35),38.4-y0,-.3),w.rot,.6,.6,.6,C1)}
for(let m of [-.85,.85])rundFenster(A,m,18.6,1.1,7.4,C1,'laden',0x6d6f6c);A('augenring',0,23,.1,1,1,2,C1);A('auge',0,23,.14,.9,.9,1,0x8fa0aa)
scheibe(w,B,M.uhrBlau,0,27.2,.2,1.75);for(let m of [-1.5,0,1.5])rundFenster(A,m,32.9,1,3,C1,'arch',0x5a646a)
// Giebelchen über dem Glockengeschoss
A('part',0,37,-.2,l*.55,2,.5,C1);for(let s of [-1,1])A('part',s*.95,38.6,-.15,2.4,.3,.6,C2,-s*.7)
if(!w.raised){rundFenster(A,0,9.9,1.3,3.4,C1);rundFenster(A,0,y0+2.4,1.5,3.6,C1,w.cz>-252?'tor':'arch')}}
else if(y1>12||w.ridge>12){let giebel=w.ridge>15
if(!w.raised){gurt(w,A,y0+.7,1.4,.3,C2);for(let s of [-1,1])for(let Y=y0+2;Y<Math.min(y1,12)-.5;Y+=1.3)A('part',s*(l/2-.45),Y,.08,1,.72,.22,C1)}
gurt(w,A,6.2,.45,.4,C1);gurt(w,A,y1>12?12.8:y1,.5,.6,C1)
if(giebel&&l>12){// Längsseiten mit zwei Zwerchgiebeln
reihe(w,l/3,(m,i,n)=>{if(i==1){for(let q of [-1.3,1.3])rundFenster(A,m+q,9.6,1.7,5,C1)}else{scheibe(w,B,M.rose,m,11,.18,1.7);for(let q of [-1.9,0,1.9])rundFenster(A,m+q,8,.9,2.6,C1);for(let s of [-1,1])A('part',m+s*1.9,15.2,.1,5,.35,.5,C2,-s*.8)}for(let q of [-1,1])rundFenster(A,m+q*1.3,2.3,1.2,3,C1)})}
else if(giebel){// Giebelfront mit Rose, drei Portalen und geschweiftem Aufsatz
scheibe(w,B,M.rose,0,9.6,.22,2.3);for(let m of [-3,0,3]){rundFenster(A,m,y0+2.3,1.7,4.2,C1,'tor');A('augenring',m,5,.1,.7,.7,2,C1)}for(let m of [-4.5,-1.5,1.5,4.5])A('part',m,y0+2.9,.3,.55,5.8,.6,C1);A('part',0,y0+.15,1,10,.3,2,C2)
for(let s of [-1,1]){A('part',s*3.9,14.4,.15,3.2,.5,.7,C1,-s*.95);A('part',s*2.1,16.9,.15,2.6,.5,.7,C1,-s*.5);A('kugel',s*5,13.9,.1,.8,.8,.8,C1)}
A('part',0,16,.05,2.9,5.4,.5,0xd9d4c6);A('part',0,18.8,.15,3.4,.35,.8,C1);rundFenster(A,0,16.2,1.1,3,C1,'nische',0x8f8a7c);A('part',0,20,.1,2,2.2,.6,C1);for(let s of [-1,1])A('part',s*.65,21.5,.1,1.7,.3,.8,C2,-s*.75);A('kugel',0,22.6,.1,.7,.7,.7,C1)}}
else if(y1>6&&l>3){gurt(w,A,y0+.7,1.4,.3,C2);gurt(w,A,6.2,.4,.4,C1);gurt(w,A,y1-.2,.5,.6,C1);for(let m of l>4.5?[-1.1,1.1]:[0])rundFenster(A,m,3.3,1,3.4,C1);rundFenster(A,0,7.6,.8,1.5,C1)}}
kreuz(715.6,51.4,-253.8,.6)})

// St. Otmar (1908): heller Turm mit roten Schallläden und rotem Helm, Basilika mit Chorkranz
kirche(-1297,838,'309756288',(t,M,B,W)=>{const C1=0xc9c5b8,C2=0xb4b0a3,ROT=0xa8442e
placeRoof(t,'309756288',B,(n,y,X,Z)=>{let spitze=hypot(X+1291,Z-833)<2.5&&y>36;return spitze?[M.kupfer,0x6fa392]:y>54?[M.ziegel,0xa4523a]:n[1]<.97?[M.ziegel,0xc4704c]:null})
for(let w of W){let A=an(w),{l,y0,y1}=w;if(l<2.3)continue
if(y1>50){gurt(w,A,41.4,1.1,.5,C1);gurt(w,A,54.2,.5,.5,C1);for(let s of [-1,1])A('part',s*l/2,47.8,.1,.7,12.6,.5,C1);for(let m of l>3.6?[-.75,.75]:[0])spitzFenster(A,m,47.2,.9,8.6,C1,'laden',ROT)
scheibe(w,B,M.uhrWeiss,0,55.2,.14,1.15);let g=Math.max(3,w.ridge-y1);for(let s of [-1,1])A('part',s*l/4,54.4+g/2,.05,hypot(l/2,g)+.3,.35,.5,C2,-s*Math.atan2(g,l/2))}
else if(y1>38){for(let s of [-1,1])A('part',s*l/2,(y0+40)/2,.15,.9,40-y0,.8,C1);for(let Y of [20,26.5,34,40.6])gurt(w,A,Y,.4,.4,C1);for(let q=0;q<7;q++)A('part',(q-3)*l/7,42.1,.35,.14,1.1,.14,C1);A('part',0,42.7,.35,l,.2,.3,C1)
spitzFenster(A,0,37,1,3.6,C1);spitzFenster(A,0,30.2,.6,2.6,C1);spitzFenster(A,0,23,.6,2.4,C1);if(w.street&&Math.abs(w.cx+1321.8)<.5){spitzFenster(A,0,y0+2.1,1.9,4.2,C2,'spitztor');A('part',0,y0+4.9,.3,3,.3,.8,C2)}}
else if(w.raised&&y0>27){gurt(w,A,y1-.25,.45,.4,C1);reihe(w,4.5,m=>{for(let q of [-.55,.55])spitzFenster(A,m+q,31.2,.8,2.7,C1)})}
else if(y1-y0>5&&!w.raised){gurt(w,A,y0+.8,1.6,.25,C2);gurt(w,A,y1-.25,.5,.45,C1);let tall=y1>30,Y=tall?25.4:22.3,H=tall?9.5:4.6
if(l>2.8)spitzFenster(A,0,Y,Math.min(2,l*.42),H,C1,l>4.3?'spitzgross':'spitzfenster')
for(let s of [-1,1]){let T2=tall?30:24.4;A('part',s*l/2,(y0+T2)/2,.35,.75,T2-y0,1,C1);A('part',s*l/2,T2,.3,.8,.5,.9,C2)}}}
kreuz(-1318.2,85.2,852.1,.4);kreuz(-1291,50,833,.4)})

// Christuskirche (1895): Backsteinvilla mit zwei Türmen, weisse Gurten, Giebel und Rundbogenfenster
kirche(-560,-212,'308387984',(t,M,B,W)=>{const C=0xeeeadf,Z1=58.6,Z2=62.6,D=0x3b3836
placeRoof(t,'308387984',B,(n,y)=>n[1]<.99?[M.schiefer,0x777c80]:null)
for(let w of W){if(hypot(w.cx+550,w.cz+214.3)<.15)w=placeFrame(-552.7,-211,-548.5,-214.7,55,69.5) // ganze Breite zwischen Mittelbau und Turm
let A=an(w),{l,y0,y1}=w;if(l<.5)continue
let f=(m,c,a,b,d=.03,su=2.2)=>{if(b>a+.05)w.face(B,m,c,-l/2,l/2,a-y0,b-y0,d,su)},turm=y1>72,top=turm?y1-.9:y1-.5
if(y0<Z1)f(M.quader,0xf2efe6,y0,Math.min(Z1,y1));f(M.backstein,0xffffff,Math.max(y0,Z1),top)
for(let [Y,h,d] of [[Z1,.35,.3],[Z2,.4,.25],[66,.2,.16],[67.6,.4,.3]])if(Y>y0&&Y<y1-.3)gurt(w,A,Y,h,d,C)
// Traufe mit Konsolen
gurt(w,A,y1-.25,.35,.8,D);if(l>3)reihe(w,.85,m=>A('part',m,y1-.65,.2,.2,.55,.5,D))
if(turm){if(y0<69)gurt(w,A,69.4,.45,.45,C);if(l>4.5)for(let m of [-1.25,0,1.25])rundFenster(A,m,71,.95,2.2,C);else if(l>2)rundFenster(A,0,71,.9,2,C);for(let s of [-1,1])if(!w.raised)for(let Y=y0+.6;Y<Z1;Y+=1.1)A('part',s*(l/2-.45),Y,.08,.9,.7,.18,0xdedace)}
if(w.raised||l<2)continue
let F=(m,Y,W2,H,hood)=>{A('pane',m,Y,.07,W2,H,1,0xd0d8dc);A('frame',m,Y,.05,W2,H,1,C);A('sash',m,Y,.06,W2,H,1,0xffffff);if(hood==1){A('part',m,Y+H/2+.28,.14,W2*1.45,.16,.4,C);for(let s of [-1,1])A('part',m+s*W2*.36,Y+H/2+.6,.14,W2*.86,.14,.4,C,-s*.5)}else if(hood==2)A('part',m,Y+H/2+.16,.1,W2*1.3,.34,.24,C)}
let mitte=l>10,schritt=turm||l<4?l:mitte?l/3.2:2.7
if(y0<56.8)reihe(w,schritt,m=>F(m,57,1,1.7),mitte?1.5:0)
if(y0<60.5)reihe(w,schritt,m=>F(m,60.5,1.05,2.1,2),mitte?1.5:0)
if(turm||l<4.2)F(0,65,1.1,2.6,1);else reihe(w,schritt,m=>{rundFenster(A,m,65,1.45,3.5,C);A('sturz',m,66.1,.06,1.75,1.75,1,0x9c3f28)},mitte?1.5:0)
if(!turm&&l>5.2&&l<5.8&&y1>69&&y0<56)for(let Y of [58.95,62.9]){A('part',0,Y,.7,l-.2,.16,1.4,0x4a4642);A('part',0,Y+1,1.35,l-.2,.07,.07,D);for(let q=-4;q<=4;q++)A('part',q*(l-.3)/8,Y+.5,1.35,.05,1,.05,D)}
if(w.ridge>y1+2&&l>9){let g=w.ridge-y1;for(let s of [-1,1])A('part',s*l/4,y1+g/2,.2,hypot(l/2,g)+.6,.35,.8,D,-s*Math.atan2(g,l/2))}}
// Kreuze auf Türmen und Giebel
for(let [X,Z] of [[-546.9,-217.1],[-566.9,-199.1]]){put('part',X,75.3,Z,0,.09,1.8,.09,0x8fa6a8)}
put('part',-556.2,74.2,-207.2,.7,.35,2.4,.35,0x9fb3b6);put('part',-556.2,74.5,-207.2,.7,1.7,.35,.35,0x9fb3b6)})
}
