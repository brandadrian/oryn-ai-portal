// SANGAL ONE · Fassaden-Baukasten: gebaute Häuser aus Putz, Fenstern, Läden, Erkern, Balkonen und Ladenfronten (keine Fotos)
const PLASTER=['#e9dcc0','#f1e9d8','#dcc9a6','#d8a98b','#e6c58d','#bccabd','#e3c3ae','#f3efe4','#c9d3d6','#cfb795','#e9d3a8','#b9b3a5','#dfb7a0','#a9bcc4']
const SHUTTERS=[0x3f5b49,0x2f4a3f,0x6f2f2a,0x6d6a5c,0x4c6070,0x7a5a3c]
const STONE=[0xcfc2a6,0xbfb296,0xd9d0bb,0xb8ab92]
// Ladenfronten mit Namen: Gebäude und Seite -> [Name, Schildfarbe, Schrift]
const SHOP_SIGNS={'311107303:2':['Bäckerei Kuhn','#7d1f26','#fff3dc'],'404569227:1':['Confiserie Roggwiller','#2c2a27','#e7cf9a'],'311107328:7':['Orell Füssli','#8e1d24','#ffffff'],'311107322:1':['ONLY','#1c1c1e','#ffffff'],'311107322:3':['ONLY','#1c1c1e','#ffffff'],'310025499:2':['Läderach','#3b2417','#ecd9b0'],'396666851:2':['Praliné Scherrer','#5b2b3a','#f4dfc7'],'311107310:3':['Starbucks','#0f4a38','#ffffff'],'311107333:2':['H&M','#f3eee6','#b3202c'],'404569192:1':['Sprüngli','#20344f','#f3e6c4'],'404569179:1':['Bucherer','#12382f','#e6d3a0'],'404569178:2':['Dosenbach','#c8102e','#ffffff'],'311107327:1':['Blue Tomato','#16222e','#58b6e8'],'404569224:1':['Rituals','#e9e1d2','#3a332c'],'kebap':['Stadt Kebap','#093f38','#7ce1c4'],'309961308:4':['McDonald’s','#2a2c2a','#ffcd38'],'310025500:1':['Coop City','#e8590c','#ffffff'],'404569239:2':['Rösslitor Bücher','#26323d','#f1e6cf'],'729386769:3':['Falken Drogerie','#20503a','#f6ecd2']}
const TRADES=[['Apotheke','#1f7a45'],['Mode','#54402f'],['Sport','#c99a2b'],['Papeterie','#31506b'],['Optik','#2b3b46'],['Blumen','#4b6b3a'],['Uhren','#33302c'],['Café','#6b3d2a'],['Schuhe','#73323a'],['Textil','#8a6a4a'],['Bücher','#2f4858'],['Spielwaren','#a33b2b'],['Käse','#8b6b1f'],['Coiffeur','#3f3a4f'],['Haushalt','#4a5a5a'],['Stickerei','#7c5a6b']]
function plasterTex(k,stone){return tex(256,256,(g,f)=>{f(0,0,256,256,'#f4f4f4')
for(let i=0;i<70;i++){let X=rand()*256,Y=rand()*256,r=18+rand()*50,l=g.createRadialGradient(X,Y,0,X,Y,r);l.addColorStop(0,rand()<.5?'#ffffff30':'#9a938818');l.addColorStop(1,'#ffffff00');f(X-r,Y-r,2*r,2*r,l)}
if(stone)for(let y=0;y<4;y++){f(0,y*64,256,2,'#8d867a66');for(let i=0;i<3;i++)f((i*86+y%2*43)%256,y*64,2,64,'#8d867a55')}
grain(g,k)})}
const placed=(...a)=>{let m=mat(...a);m.userData.placed=true;return m}
const plaster=PLASTER.map(c=>placed(plasterTex(16),c)),stoneWall=placed(plasterTex(20,true),0xd6c9af),churchWall=placed(plasterTex(18,true),0xe2d6bd),whiteWall=placed(plasterTex(12),0xf4f0e6)
const glassTex=curtain=>tex(64,128,(g,f)=>{let l=g.createLinearGradient(0,0,26,128);l.addColorStop(0,'#8fa6b5');l.addColorStop(.34,'#4d5f6c');l.addColorStop(.36,'#33424d');l.addColorStop(1,'#1d262d');f(0,0,64,128,l)
if(curtain){f(0,0,15,128,'#d9d4c7aa');f(49,0,15,128,'#d9d4c7aa');f(0,0,64,17,'#d9d4c788')}})
const paneMat=new T.MeshStandardMaterial({map:glassTex(false),roughness:.28}),curtainMat=new T.MeshStandardMaterial({map:glassTex(true),roughness:.35})
const shopGlasses=[0,1,2].map(v=>{let m=mat(tex(256,256,(g,f)=>{let l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,['#6e6250','#5d6467','#6b5a4a'][v]);l.addColorStop(1,['#39352d','#2c3236','#352b26'][v]);f(0,0,256,256,l)
for(let i=0;i<4;i++){let X=32+i*64,r=g.createRadialGradient(X,20,2,X,20,60);r.addColorStop(0,'#ffe2a4cc');r.addColorStop(1,'#ffe2a400');f(X-60,0,120,90,r)}
let cols=['#8b5a48','#5d7080','#b59b6a','#70805e','#8d4a4a','#c9bca2']
if(v==0)for(let y of [120,172,224]){f(8,y,240,4,'#2a241d');for(let i=0;i<11;i++){let h=14+rand()*24;f(14+i*21,y-h,15,h,cols[Math.floor(rand()*6)]+'bb')}}
if(v==1)for(let i=0;i<3;i++){let X=44+i*84,c=cols[Math.floor(rand()*6)];g.fillStyle='#d8cdbb';g.beginPath();g.arc(X,92,10,0,7);g.fill();g.fillStyle=c;g.beginPath();g.moveTo(X-22,110);g.lineTo(X+22,110);g.lineTo(X+15,160);g.lineTo(X+24,206);g.lineTo(X-24,206);g.lineTo(X-15,160);g.fill();f(X-2,206,4,28,'#22201d')}
if(v==2){f(14,178,228,58,'#4a3a2c');for(let i=0;i<9;i++){g.fillStyle=cols[i%6]+'cc';g.beginPath();g.arc(28+i*25,170,10,PI,0);g.fill()}for(let i=0;i<3;i++)f(24+i*76,60,58,44,'#ece2cd55')}
f(0,236,256,20,'#2b2621');g.fillStyle='#ffffff16';g.beginPath();g.moveTo(40,0);g.lineTo(120,0);g.lineTo(40,256);g.lineTo(-40,256);g.fill()}));m.roughness=.35;m.userData.placed=true;return m}),shopGlass=shopGlasses[0]
// Bauteile mit sichtbaren Seiten, Farbe je Teil: [x,y,z,w,h,d,Farbe,nur vorne]
function partGeo(parts){let pos=[],nor=[],col=[],uv=[]
for(let [X,Y,Z,w,h,d,c,flat] of parts){let C=new T.Color(c),[l,r,b,t,f]=[X-w/2,X+w/2,Y-h/2,Y+h/2,Z+d]
let q=(n,...p)=>{for(let i of [0,1,2,0,2,3]){pos.push(...p[i]);nor.push(...n);col.push(C.r,C.g,C.b);uv.push(+(i==1||i==2),+(i>1))}}
q([0,0,1],[l,b,f],[r,b,f],[r,t,f],[l,t,f]);if(flat)continue
q([-1,0,0],[l,b,Z],[l,b,f],[l,t,f],[l,t,Z]);q([1,0,0],[r,b,f],[r,b,Z],[r,t,Z],[r,t,f]);q([0,1,0],[l,t,f],[r,t,f],[r,t,Z],[l,t,Z]);q([0,-1,0],[l,b,Z],[r,b,Z],[r,b,f],[l,b,f])}
let g=new T.BufferGeometry;for(let [n,a,k] of [['position',pos,3],['normal',nor,3],['color',col,3],['uv',uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,k));return g}
function archShape(w,h,s=new T.Shape){s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2-w/2);s.absarc(0,h/2-w/2,w/2,0,PI,false);s.lineTo(-w/2,-h/2);return s}
const ringShape=archShape(1.3,2.2);ringShape.holes.push(archShape(1,1.9,new T.Path))
const painted=new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),flatColor=new T.MeshStandardMaterial({roughness:.85})
// Fenster in Einheitsgrösse 1 x 1: Gewände, Sims, Flügelrahmen
const KIT={
frame:[partGeo([[-.56,0,0,.12,1,.07,0xffffff],[.56,0,0,.12,1,.07,0xffffff],[0,.535,0,1.24,.075,.09,0xffffff],[0,-.54,0,1.34,.07,.17,0xf3efe6],[0,0,.02,.05,1,.02,0xfffdf6,1],[0,.2,.02,1,.03,.02,0xfffdf6,1],[-.475,0,.02,.05,1,.02,0xfffdf6,1],[.475,0,.02,.05,1,.02,0xfffdf6,1],[0,.48,.02,1,.035,.02,0xfffdf6,1],[0,-.48,.02,1,.035,.02,0xfffdf6,1]]),painted],
frameFar:[partGeo([[0,-.01,-.02,1.28,1.14,0,0xffffff,1],[0,0,.008,.06,1,0,0xfffdf6,1],[0,.2,.008,1,.04,0,0xfffdf6,1]]),painted],
shutterFar:[partGeo([[0,0,0,1,1,.02,0xf0f0f0,1]]),painted],
hood:[partGeo([[0,.06,0,1.5,.07,.24,0xffffff],[0,0,0,1.3,.06,.13,0xf0eade]]),painted],
pane:[new T.PlaneGeometry(1,1),paneMat],
curtain:[new T.PlaneGeometry(1,1),curtainMat],
shutter:[partGeo([[0,0,0,1,1,.045,0xffffff],...Array.from({length:7},(_,i)=>[0,-.4+i*.135,.045,.8,.035,.02,0xc9c9c9,1])]),painted],
part:[partGeo([[0,0,-.5,1,1,1,0xffffff]]),flatColor],
trim:[partGeo([[0,0,-.5,1,1,1,0xffffff]]),flatColor],
arch:[new T.ShapeGeometry(archShape(1,1.9),10),paneMat],
ring:[new T.ExtrudeGeometry(ringShape,{depth:.16,bevelEnabled:false,curveSegments:10}),flatColor]}
{let a=KIT.arch[0].attributes,p=a.position;for(let i=0;i<p.count;i++)a.uv.setXY(i,p.getX(i)+.5,(p.getY(i)+.95)/1.9)}
// Gesammelte Teile je Stadtfeld, damit nur sichtbare Felder gezeichnet werden
const CELLSIZE=85,bins=new Map,kitO=new T.Object3D
const outerCell=(i,j)=>i< -4||i>2||j< -5||j>2
function put(kind,X,Y,Z,rot,w,h,d,color=0xffffff,tilt=0){
let cell=Math.floor(X/CELLSIZE)+','+Math.floor(Z/CELLSIZE),k=kind+'|'+cell
// Ausserhalb des begehbaren Gebiets genügen die einfachen Formen
if(outerCell(Math.floor(X/CELLSIZE),Math.floor(Z/CELLSIZE))&&(kind=='frame'||kind=='shutter'||kind=='hood'||kind=='trim'))return
if(!bins.has(k))bins.set(k,[]);kitO.position.set(X,Y,Z);kitO.rotation.set(0,rot,tilt,'YXZ');kitO.scale.set(w,h,d);kitO.updateMatrix();bins.get(k).push(kitO.matrix.clone(),color)}
const facadeMeshes=[]
function buildFacades(){for(let [k,list] of bins){let [kind,cell]=k.split('|'),[geo,m]=KIT[kind],o=new T.InstancedMesh(geo,m,list.length/2),c=new T.Color
for(let i=0;i<list.length;i+=2){o.setMatrixAt(i/2,list[i]);o.setColorAt(i/2,c.set(list[i+1]))}
o.computeBoundingSphere();o.castShadow=kind=='part';o.receiveShadow=kind!='pane'&&kind!='curtain';S.add(o)
let [cx,cz]=cell.split(',').map(n=>(+n+.5)*CELLSIZE),outside=outerCell(...cell.split(',').map(Number))
facadeMeshes.push({o,cx,cz,outside,kind})}bins.clear()}
// Feine Teile nur in der Nähe zeigen, weiter weg die einfachen
const NEAR=75
function facadeDetail(){for(let {o,cx,cz,outside,kind} of facadeMeshes){let d=hypot(Math.max(0,Math.abs(cx-C.position.x)-CELLSIZE/2),Math.max(0,Math.abs(cz-C.position.z)-CELLSIZE/2)),near=d<NEAR
if(kind=='frame'||kind=='shutter')o.visible=near
else if(kind=='frameFar'||kind=='shutterFar')o.visible=!near||outside
else if(kind=='hood'||kind=='trim')o.visible=d<NEAR*1.6}}
function signMat(text,bg,fg='#fff4dc'){let k=text+bg;return signMat[k]||=placed(tex(512,64,(g,f)=>{f(0,0,512,64,bg);g.fillStyle=fg;g.font='bold 42px Georgia';g.textAlign='center';g.fillText(text,256,46,490)}))}
// Zufall je Haus, damit es bei jedem Laden gleich aussieht
function dice(n){let s=(Math.abs(Math.round(+n))%2147483646)+1;for(let i=0;i<4;i++)s=s*16807%2147483647;return ()=>(s=s*16807%2147483647)/2147483647}
function houseStyle(id,plain){let r=dice(id),of=a=>a[Math.floor(r()*a.length)],kind=plain?'plain':r()<.13?'timber':r()<.34?'city':'town'
return {kind,wall:plain?whiteWall:kind=='timber'?plaster[[1,7,0][Math.floor(r()*3)]]:kind=='city'?plaster[[0,1,2,9,11,7][Math.floor(r()*6)]]:of(plaster),stone:of(STONE),shutter:kind=='city'||plain||r()<.25?null:of(SHUTTERS),axis:2.35+r()*.75,w:.98+r()*.2,h:1.6+r()*.25,hood:kind=='city'||r()<.25,beam:of([0x5b3a26,0x6d2f22,0x4a3527]),shop:r()<.8,r,of}}
// Eine Hausseite. side: {party: Nachbar angebaut, street: liegt an einer Strasse}
function facade(x,z,u,v,H,dir,st,side,key,canShop=true){
let l=hypot(u-x,v-z),a=atan2(z-v,u-x),rot=a+(dir<0?PI:0),{r,of}=st
let y0=side.base||0;H-=y0
let lift=side.bare?.04:0,pt=(m,y,d=0)=>[(x+u)/2+m*cos(rot)+(d+lift)*sin(rot),y0+y,(z+v)/2-m*sin(rot)+(d+lift)*cos(rot)]
let add=(kind,m,y,d,w,h,t,c,tilt)=>{let [X,Y,Z]=pt(m,y,d);put(kind,X,Y,Z,rot,w,h,t,c,tilt)}
let wallQuad=(M,L,R,b,t,d=0)=>side.bare&&M!==stoneWall||quad(M,pt(L,b,d),pt(R,b,d),pt(R,t,d),pt(L,t,d),(R-L)/3,(t-b)/3)
if(side.party||l<1.5){wallQuad(st.wall,-l/2,l/2,0,H);return}
let sign=SHOP_SIGNS[key],shop=!side.raised&&canShop&&(sign||side.street&&st.shop&&l>4.2),gh=side.raised?.2:shop?Math.min(4.3,H*.4):Math.min(3.5,H*.36)
if(sign)gh=Math.min(4.6,H*.42)
let n=Math.max(1,Math.round((H-gh)/3.15)),fh=(H-gh-.35)/n
wallQuad(st.wall,-l/2,l/2,shop?gh:0,H)
let cols=Math.max(1,Math.floor((l-.5)/st.axis)),step=l/cols,w=Math.min(st.w,step*.52),h=Math.min(st.h,fh*.66)
let window=(m,y,W,Hh,d=.04,shut=true)=>{
let dim=.72+r()*.28,g=new T.Color(dim,dim,dim).getHex();add(r()<.45?'curtain':'pane',m,y,d,W,Hh,1,g);add('frame',m,y,d-.025,W,Hh,1,st.stone);add('frameFar',m,y,d,W,Hh,1,st.stone)
if(st.hood&&shut)add('hood',m,y+Hh/2+.13,0,W,1,1,st.stone)
if(st.shutter&&shut&&step>W*2.05)for(let s of [-1,1])for(let k of ['shutter','shutterFar'])add(k,m+s*(W*.62+W*.26),y,.025,W*.5,Hh*1.02,1,st.shutter)}
// Erker und Balkone nur an Strassen
let bay=side.street&&l>6.5&&H>9&&st.kind!='plain'&&r()<(st.kind=='city'?.12:.34)?Math.floor(cols/2):-1
let balcony=side.street&&bay<0&&st.kind=='city'&&l>7&&r()<.6
for(let i=0;i<n;i++)for(let j=0;j<cols;j++){
let m=(j+.5)*step-l/2,y=gh+.15+fh*(i+.5)
if(j==bay&&i<Math.min(n,3))continue
window(m,y,w,h)
if(balcony&&(j==Math.floor(cols/2)||cols>5&&j==1)&&i<n-1){
add('part',m,y-h/2-.2,.5,w*1.9,.14,1,st.stone);add('part',m,y-h/2+.82,.95,w*1.9,.06,.06,0x24262a)
for(let q=0;q<9;q++)add('trim',m+(q/8-.5)*w*1.84,y-h/2+.34,.95,.03,.95,.03,0x24262a)
for(let s of [-1,1]){add('part',m+s*w*.94,y-h/2+.82,.5,.05,.06,.95,0x24262a);add('part',m+s*w*.94,y-h/2+.34,.5,.03,.95,.03,0x24262a);add('part',m+s*w*.6,y-h/2-.42,.25,.16,.34,.4,st.stone)}}}
if(bay>=0){
let m=(bay+.5)*step-l/2,k=Math.min(n,3),b=gh+.25,t=gh+fh*k,W=Math.min(2.5,step*.98),wood=st.kind=='timber'||r()<.5?st.beam:0xd9ccb0
add('part',m,(b+t)/2,.45,W,t-b,.9,wood)
for(let i=0;i<=k;i++)add('part',m,i==k?t+.05:b+i*(t-b)/k,.49,W+.16,.16,1.06,wood==0xd9ccb0?0xb9a98a:0x3b2618)
add('part',m,b-.2,.36,W*.8,.3,.7,0xa9987c);add('part',m,b-.48,.24,W*.55,.28,.46,0x9a8a70)
add('part',m,t+.3,.43,W*.86,.36,.84,0x4b6b62);add('part',m,t+.58,.34,W*.55,.26,.6,0x4b6b62)
for(let i=0;i<k;i++){let y=b+(i+.52)*(t-b)/k
for(let s of [-1,1]){window(m+s*W*.24,y,W*.34,h*.92,.93,false)
let [X,Y,Z]=pt(m+s*(W/2+.012),y,.45);put('pane',X,Y,Z,rot+s*PI/2,.5,h*.9,1,0xd0d0d0);put('frame',X,Y,Z,rot+s*PI/2,.5,h*.9,1,st.stone)}}}
if(st.kind=='timber'){
for(let i=0;i<=n;i++)add('part',0,gh+.05+i*fh,.04,l,.2,.1,st.beam)
for(let j=0;j<=cols;j++)add('part',Math.max(-l/2+.1,Math.min(l/2-.1,j*step-l/2)),(gh+H)/2,.035,.17,H-gh,.09,st.beam)
for(let i=0;i<n;i++)for(let j of [0,cols-1]){let s=j?1:-1,k=Math.max(.2,(step-w)/2-.2),m=(j+.5)*step-l/2+s*(w/2+.16+k/2);add('part',m,gh+.05+fh*(i+.5),.03,.13,hypot(fh-.2,k),.07,st.beam,-s*atan2(k,fh-.2))}}
else{add('part',0,gh+.02,.07,l,.24,.18,st.stone)
if(st.kind=='city'){for(let s of [-1,1])for(let q=0;q<(H-gh)/.62;q++)add('trim',s*(l/2-(q%2?.22:.3)),gh+.45+q*.62,.03,q%2?.44:.6,.54,.07,st.stone);if(n>2)add('part',0,gh+.1+fh*(n-1),.05,l,.13,.13,st.stone)}}
// Dachgesims
add('part',0,H-.14,.1,l+.1,.3,.26,st.kind=='timber'?st.beam:st.stone);if(!side.bare)add('part',0,H+.02,.26,l+.3,.12,.6,0x5a4c40)
if(side.ridge-y0-H>2.6&&l>4)window(0,H+(side.ridge-y0-H)*.36,Math.min(w,.9),Math.min(h,1.3),.04,false)
if(shop)shopWindow(l,gh,st,sign,add,pt,wallQuad,side)
else if(!side.raised){
add('part',0,.1,.04,l,1,.1,0x9d9484)
let door=side.street||r()<.4?Math.floor(r()*cols):-1
for(let j=0;j<cols;j++){let m=(j+.5)*step-l/2
if(j==door){add('part',m,1.25,.02,1.3,2.5,.12,st.stone);add('part',m,1.16,.06,1.02,2.28,.1,of([0x4a3323,0x31463c,0x59332a,0x3c4650]));add('pane',m,2.02,.12,.7,.42,1,0xffffff)}
else window(m,gh*.56,w,Math.min(h,gh*.44),.04,false)}}}
const shopAwnings={}
function shopWindow(l,gh,st,sign,add,pt,wallQuad,side){
let {r,of}=st,bays=Math.max(1,Math.round(l/3.3)),step=l/bays,pier=of(STONE),trade=sign?null:TRADES[Math.floor(r()*TRADES.length)],bg=sign?sign[1]:trade[1]
wallQuad(stoneWall,-l/2,l/2,0,gh)
for(let j=0;j<=bays;j++)add('part',Math.max(-l/2+.24,Math.min(l/2-.24,j*step-l/2)),gh/2-.4,.1,j%bays?.42:.48,gh,.24,pier)
let view=of(shopGlasses),door=Math.floor(r()*bays),top=gh-.98,frame=of([0x2b2a28,0x4b3a2b,0x36423c,0x5b5348])
for(let j=0;j<bays;j++){let m=(j+.5)*step-l/2,W=step-.5,low=j==door?.06:.5
quad(view,pt(m-W/2,low,.03),pt(m+W/2,low,.03),pt(m+W/2,top,.03),pt(m-W/2,top,.03),Math.max(.5,W/3.2),1)
if(low>.1)add('part',m,.05,.07,W,.9,.14,pier)
add('part',m,top,.06,W,.09,.1,frame);add('part',m,low+.03,.06,W,.06,.1,frame)
for(let q of j==door?[-.5,-.17,.17,.5]:[-.5,0,.5])add('part',m+q*W,(low+top)/2,.06,.07,top-low,.1,frame)
if(j==door)add('part',m+.1*W,1.1,.12,.04,.5,.05,0xcbb886)}
// Schildband und Schriftzüge
add('part',0,gh-.55,.14,l-.1,.62,.22,new T.Color(bg).getHex());add('part',0,gh-.2,.2,l+.06,.12,.4,pier)
let W=Math.min(l*.8,sign?5.2:3.2),y=gh-.55,m=signMat(sign?sign[0]:trade[0],bg,sign?.[2])
quad(m,pt(-W/2,y-.28,.256),pt(W/2,y-.28,.256),pt(W/2,y+.28,.256),pt(-W/2,y+.28,.256),1,1)
if(r()<.4){let c=of([0x8a2f33,0x2f5d4b,0xd9c8a0,0x3b5470]),e=shopAwnings[c]||=placed(null,c)
for(let j=0;j<bays;j++)if(j!=door||bays<2){let m=(j+.5)*step-l/2,W=step*.46;quad(e,pt(m-W,top-.35,1.15),pt(m+W,top-.35,1.15),pt(m+W,top+.12,.2),pt(m-W,top+.12,.2),1,1);add('part',m,top-.43,1.14,W*2,.17,.03,c)}}
if(r()<.35){let [X,Y,Z]=pt(l/2-.5,gh+1,.55);put('part',X,Y,Z,rotOf(pt),.07,.75,.75,new T.Color(bg).getHex());put('part',...pt(l/2-.5,gh+1.44,.45),rotOf(pt),.05,.05,.95,0x26282a)}}
function rotOf(pt){let a=pt(0,0,0),b=pt(0,0,1);return atan2(b[0]-a[0],b[2]-a[2])}
// Kirchenwand: Pilaster und hohe Rundbogenfenster
function churchFacade(x,z,u,v,H,dir){
let l=hypot(u-x,v-z),a=atan2(z-v,u-x),rot=a+(dir<0?PI:0),X=(x+u)/2,Z=(z+v)/2,at=(m,y,d)=>[X+m*cos(rot)+d*sin(rot),y,Z-m*sin(rot)+d*cos(rot)]
quad(churchWall,[x,0,z],[u,0,v],[u,H,v],[x,H,z],l/4,H/4);if(l<2)return
let n=Math.max(1,Math.round(l/5.4)),s=l/n,w=Math.min(2.1,s*.42)
for(let j=0;j<=n;j++)put('part',...at(Math.max(-l/2+.35,Math.min(l/2-.35,j*s-l/2)),H/2,.12),rot,.7,H,.36,0xcdbf9f)
if(s>3)for(let j=0;j<n;j++)churchWindow(...at((j+.5)*s-l/2,H*.52,0),rot,w,H*.44)
put('part',...at(0,.5,.12),rot,l,1,.4,0xb5a688);put('part',...at(0,H-.35,.2),rot,l+.2,.7,.7,0xd9ccae);put('part',...at(0,H*.86,.1),rot,l,.25,.3,0xd9ccae)}
function churchWindow(X,Y,Z,rot,w,h){put('arch',X+.03*sin(rot),Y,Z+.03*cos(rot),rot,w,h/1.9,1,0xc8d0d4);put('ring',X,Y,Z,rot,w*1.02,h/1.88,1,0xbfae8b)
for(let i=1;i<5;i++)put('part',X+.05*sin(rot),Y-h/2+i*h/5.6,Z+.05*cos(rot),rot,w,.06,.05,0x8f897c);put('part',X+.05*sin(rot),Y-.1*h,Z+.05*cos(rot),rot,.06,h*.8,.05,0x8f897c)}
