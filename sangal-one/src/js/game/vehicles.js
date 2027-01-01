// SANGAL ONE · Fahrzeuge: Typen, Modelle, Ein- und Aussteigen, Fahrverhalten
// Masse in Metern; acc/top Beschleunigung und Tempo, turn Lenkrate, bite wie früh die Lenkung greift, grip Seitenhalt
const VEHICLES={
eigen:{name:'Dein Wagen',len:4.3,wid:1.84,hgt:1.52,wb:2.7,acc:10,top:20,turn:1.52,bite:.4,quick:7,grip:6.5,brake:10,cam:6,tone:1,bit:1},
klein:{name:'Kleinwagen',len:3.6,wid:1.66,hgt:1.52,wb:2.3,acc:12.5,top:22,turn:1.75,bite:.45,quick:9,grip:7.5,brake:11,cam:5.4,tone:1.25,bit:1},
van:{name:'Lieferwagen',len:5.4,wid:2,hgt:2.45,wb:3.3,acc:5.8,top:16,turn:1.15,bite:.3,quick:4.5,grip:5,brake:7,cam:7.6,tone:.72,bit:2},
bus:{name:'Stadtbus',len:10.6,wid:2.5,hgt:3.1,wb:5.6,acc:3,top:12.5,turn:.66,bite:.24,quick:2.4,grip:6,brake:4.5,cam:13,tone:.46,bit:4}}
for(let k in VEHICLES)Object.assign(VEHICLES[k],{key:k,hl:VEHICLES[k].len/2,hw:VEHICLES[k].wid/2})

// Karosserie aus Seitenprofilen: alle Teile eines Fahrzeugs in einem Netz mit Eckfarben
const paintwork=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.38,metalness:.08})
function bodywork(){
let pos=[],col=[],c=new T.Color,m=new T.Matrix4,w=new T.Vector3
let face=(color,...q)=>{c.set(color);for(let i=2;i<q.length;i++)for(let p of [q[0],q[i-1],q[i]]){pos.push(...p);col.push(c.r,c.g,c.b)}}
let add=(geo,color,x,y,z,sx,sy,sz,rx=0,rz=0)=>{let g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position;c.set(color);m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),new T.Vector3(sx,sy,sz))
for(let i=0;i<p.count;i++){w.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(w.x,w.y,w.z);col.push(c.r,c.g,c.b)}}
return {
// Profil [z,y,halbe Breite] über die Wagenbreite ziehen
hull(color,pts,edge=color){for(let t of T.ShapeUtils.triangulateShape(pts.map(([z,y])=>new T.Vector2(z,y)),[]))for(let s of [-1,1])face(color,...t.map(i=>[s*pts[i][2],pts[i][1],pts[i][0]]))
pts.forEach(([z,y,h],i)=>{let [Z,Y,H]=pts[(i+1)%pts.length];face(edge,[-h,y,z],[h,y,z],[H,Y,Z],[-H,Y,Z])})},
// Fläche auf beiden Seiten (Fenster, Streifen): Ecken [z,y,x]
side(color,pts,only=0){for(let s of only?[only]:[-1,1])face(color,...pts.map(([z,y,h])=>[s*h,y,z]))},
flat(color,...q){face(color,...q)},
block(color,x,y,z,a,b,d,rx=0){add(cube,color,x,y,z,a,b,d,rx)},
pair(color,x,y,z,a,b,d,rx=0){for(let s of [-1,1])add(cube,color,s*x,y,z,a,b,d,rx)},
wheels(hw,r,zs,w=.22){for(let s of [-1,1])for(let z of zs){
add(WHEEL,0x0c0d0e,s*(hw-.09),r+.03,z,r*2.34,.2,r*2.34,0,PI/2);add(WHEEL,0x1b1c1e,s*(hw-w/2+.03),r,z,r*2,w,r*2,0,PI/2)
add(WHEEL,0xa9aeb3,s*(hw-w/2+.045),r,z,r*1.24,w,r*1.24,0,PI/2);add(WHEEL,0x4a4e52,s*(hw-w/2+.055),r,z,r*.5,w,r*.5,0,PI/2)}},
done(){let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g}}}
const WHEEL=new T.CylinderGeometry(.5,.5,1,22),GLASS=0x18242c,DARK=0x1d2022,LAMP=0xfff6dc,TAIL=0xd01a12,AMBER=0xff9a2a

// Limousine: k streckt die Länge, damit eigener Wagen und Kleinwagen verwandt, aber verschieden sind
function carBody(t,paint){
let b=bodywork(),{hl,hw}=t,small=t.key=='klein',top=t.hgt,R=small?.3:.33,ax=t.wb/2,w=hw,n=hw-.07,r=hw-.27
let nose=small?.55:.98,tail=small?0:.42,belt=small?.97:.9
b.hull(paint,[[-hl+.1,.26,n],[-hl,.42,n-.02],[-hl+.02,.62,n],[-hl+.2,.76,n],[-hl+nose+.25,belt-.05,w],[-hl+nose+.5,belt,w],[hl-.3-tail,belt+.02,w],[hl-.08,belt-.03,n],[hl,.66,n],[hl-.03,.4,n],[hl-.12,.26,n]])
b.hull(DARK,[[-ax-.2,.2,w-.1],[-ax-.2,.34,w+.012],[ax+.2,.34,w+.012],[ax+.2,.2,w-.1]])
// Glashaus mit Dach und Säulen
let f0=-hl+nose+.3,f1=f0+(small?.68:.82),b1=hl-.42-tail*1.15,b0=hl-.1-tail*.7,g=[[f0,belt-.02,w-.06],[f1,top-.09,r],[b1,top-.09,r],[b0,belt,w-.08]]
b.hull(GLASS,g)
b.hull(paint,[[f1-.1,top-.13,r+.02],[f1+.05,top-.03,r],[(f1+b1)/2,top,r-.05],[b1-.05,top-.03,r],[b1+.1,top-.13,r+.02]])
let post=(z,y,u,z2,y2,u2,d)=>b.side(paint,[[z,y,u+.015],[z+d,y,u+.015],[z2+d,y2,u2+.015],[z2,y2,u2+.015]])
post(f0,belt-.02,w-.06,f1,top-.09,r,.09);post(b0-.14,belt-.02,w-.08,b1-.12,top-.09,r,.14);let mid=(f1+b1)/2+.05;post(mid-.06,belt-.02,w-.065,mid,top-.09,r,.08)
for(let s of [-1,1]){b.flat(paint,[s*(w-.05),belt-.02,f0],[s*(w-.14),belt-.02,f0-.01],[s*(r-.08),top-.09,f1-.01],[s*(r+.015),top-.09,f1]);b.flat(paint,[s*(w-.07),belt,b0],[s*(w-.17),belt,b0+.01],[s*(r-.1),top-.09,b1+.01],[s*(r+.015),top-.09,b1])}
// Türfugen, Griffe, Leuchten, Spiegel, Schilder
for(let z of [f0+.28,mid,...small?[]:[b0-.35]])b.side(0x000000,[[z,.42,w+.004],[z+.018,.42,w+.004],[z+.018,belt-.02,w+.004],[z,belt-.02,w+.004]])
b.pair(DARK,w,belt-.13,mid-.18,.03,.035,.16);if(!small)b.pair(DARK,w,belt-.13,b0-.5,.03,.035,.16)
b.block(DARK,0,.48,-hl,1.02,.17,.05);b.block(0x0b0c0d,0,.3,-hl+.04,1.3,.1,.08)
b.pair(LAMP,hw-.3,.65,-hl+.07,small?.3:.4,small?.19:.13,.1);b.pair(AMBER,hw-.1,.63,-hl+.1,.07,.09,.12)
if(small)b.pair(TAIL,hw-.17,.8,hl-.06,.16,.32,.1);else b.block(TAIL,0,.74,hl-.02,hw*2-.3,.07,.05),b.pair(TAIL,hw-.3,.72,hl-.03,.42,.14,.09)
b.block(0xf4f4f0,0,small?.52:.52,hl+.005,.5,.12,.03);b.block(0xf4f4f0,0,.36,-hl-.005,.42,.1,.04);b.block(DARK,0,.33,hl-.02,1.25,.14,.08)
b.pair(DARK,w+.09,belt+.1,f0+.42,.2,.13,.11)
b.wheels(hw,R,[-ax,ax]);return b.done()}

function vanBody(t,paint){
let b=bodywork(),{hl,hw}=t,top=t.hgt,w=hw,u=hw-.1,ax=t.wb/2
b.hull(paint,[[-hl+.12,.3,w-.06],[-hl,.5,w-.07],[-hl+.02,.86,w-.05],[-hl+.22,1.08,w-.02],[-hl+.62,1.24,w],[-hl+1.42,2.22,u],[-hl+1.75,top-.06,u-.03],[-hl+2.3,top,u-.05],[hl-.25,top,u-.05],[hl-.05,top-.12,u],[hl,1.1,w],[hl-.02,.42,w-.03],[hl-.1,.3,w-.06]])
b.hull(DARK,[[-hl+.02,.24,w-.1],[-hl-.03,.5,w-.05],[-hl+.1,.56,w+.01],[hl-.05,.56,w+.01],[hl+.03,.5,w-.05],[hl,.24,w-.1]])
// Frontscheibe, Türfenster, Hecktüren
let q=(z,y,x)=>[x,y+.012,z-.02];b.flat(GLASS,q(-hl+.68,1.3,-w+.14),q(-hl+.68,1.3,w-.14),q(-hl+1.4,2.18,u-.1),q(-hl+1.4,2.18,-u+.1))
b.side(GLASS,[[-hl+.86,1.3,w+.005],[-hl+1.5,2.06,u+.03],[-hl+2.12,2.06,u+.03],[-hl+2.12,1.3,w+.005]])
b.side(0x000000,[[-hl+2.2,.6,w+.006],[-hl+2.22,.6,w+.006],[-hl+2.22,2.2,u+.012],[-hl+2.2,2.2,u+.012]]);b.side(0x000000,[[-hl+.72,.6,w+.006],[-hl+.74,.6,w+.006],[-hl+.8,1.3,w+.006],[-hl+.78,1.3,w+.006]])
b.side(0x000000,[[.9,.6,w+.006],[.92,.6,w+.006],[.92,2.2,u+.012],[.9,2.2,u+.012]],1);b.side(DARK,[[-hl+2.25,1.28,w+.012],[hl-.2,1.28,w+.012],[hl-.2,1.31,w+.012],[-hl+2.25,1.31,w+.012]])
for(let s of [-1,1])b.flat(GLASS,[s*.07,1.4,hl+.005],[s*(w-.2),1.4,hl+.005],[s*(w-.22),2.06,hl-.025],[s*.07,2.06,hl-.025])
b.block(0x000000,0,1.3,hl-.005,.02,1.6,.02)
b.block(DARK,0,.84,-hl+.02,1.05,.2,.06);b.pair(LAMP,w-.27,.92,-hl+.08,.36,.24,.16);b.pair(AMBER,w-.08,.92,-hl+.16,.08,.2,.16)
b.pair(TAIL,w-.1,1.05,hl-.01,.13,.46,.06);b.pair(DARK,w+.13,1.44,-hl+.92,.22,.34,.12);b.pair(DARK,w+.01,1.05,-hl+1.98,.03,.04,.18)
b.block(0xf4f4f0,0,.66,hl+.02,.5,.12,.03);b.block(0xf4f4f0,0,.62,-hl-.02,.46,.1,.03)
b.wheels(hw,.35,[-ax-.1,ax-.1]);return b.done()}

function busBody(t){
let b=bodywork(),{hl,hw}=t,top=t.hgt,w=hw,ax=t.wb/2,WHITE=0xf3f5f0,GREEN=0x1d8a4c,LIME=0x8fc63d
b.hull(WHITE,[[-hl+.1,.3,w-.08],[-hl,.55,w-.05],[-hl,1.05,w-.03],[-hl+.16,2.6,w-.08],[-hl+.3,top-.12,w-.12],[-hl+.6,top-.02,w-.2],[hl-.4,top-.02,w-.2],[hl-.12,top-.12,w-.12],[hl,2.5,w-.05],[hl,.5,w-.03],[hl-.1,.3,w-.06]])
// Fensterband, grüner Sockel und Schwung nach oben zum Heck
b.side(GLASS,[[-hl+.1,1.12,w+.004],[-hl+.24,2.62,w-.02],[hl-.35,2.62,w-.02],[hl-.35,1.12,w+.004]])
b.side(GREEN,[[-hl+.06,.32,w-.01],[-hl+.06,.72,w+.008],[1.4,.72,w+.008],[2.6,1.1,w+.008],[hl-.04,1.1,w+.008],[hl-.04,.32,w-.01]])
b.side(LIME,[[-hl+.06,.72,w+.01],[-hl+.06,.8,w+.01],[1.3,.8,w+.01],[3.5,2.66,w+.012],[3.9,2.66,w+.012],[1.55,.72,w+.01]])
b.side(GREEN,[[1.75,.78,w+.011],[3.9,2.66,w+.013],[hl-.02,2.66,w+.005],[hl-.02,.78,w+.011]])
b.side(GLASS,[[3.15,1.45,w+.016],[4.05,2.3,w+.018],[hl-.45,2.3,w+.018],[hl-.45,1.45,w+.016]])
for(let z of [-3.5,-1.9,-.3,1.3])b.side(0x0c1216,[[z,1.14,w+.01],[z+.08,1.14,w+.01],[z+.08,2.6,w-.005],[z,2.6,w-.005]])
// Türen rechts
for(let z of [-4.35,-.35]){b.side(0x11181c,[[z-.62,.36,w+.014],[z-.62,2.56,w+.004],[z+.62,2.56,w+.004],[z+.62,.36,w+.014]],1)
for(let d of [-.31,.31])b.side(0x33464f,[[z+d-.25,.48,w+.02],[z+d-.25,2.45,w+.01],[z+d+.25,2.45,w+.01],[z+d+.25,.48,w+.02]],1)}
// Front und Heck
let f=(x,y,d=.012)=>[x,y,-hl+(y>1.05?(y-1.05)*.103:0)-d]
b.flat(GLASS,f(-w+.14,1.1),f(w-.14,1.1),f(w-.18,2.62),f(-w+.18,2.62))
b.flat(GREEN,[-w+.06,.42,-hl-.008],[w-.06,.42,-hl-.008],[w-.05,.74,-hl-.012],[-w+.05,.74,-hl-.012]);b.flat(LIME,[-w+.05,.74,-hl-.014],[w-.05,.74,-hl-.014],[w-.05,.81,-hl-.014],[-w+.05,.81,-hl-.014])
b.block(DARK,0,.36,-hl+.04,2.2,.16,.12);b.pair(LAMP,w-.32,.93,-hl,.36,.17,.07);b.pair(AMBER,w-.1,.93,-hl+.02,.08,.15,.08)
b.block(0x15191b,.02,1.16,-hl-.025,1.3,.02,.02,0)
b.flat(GREEN,[-w+.05,.4,hl+.008],[w-.05,.4,hl+.008],[w-.07,2.5,hl+.008],[-w+.07,2.5,hl+.008]);b.flat(GLASS,[-w+.3,1.55,hl+.016],[w-.3,1.55,hl+.016],[w-.34,2.2,hl+.016],[-w+.34,2.2,hl+.016])
b.pair(TAIL,w-.16,1.15,hl,.15,.5,.06);b.pair(AMBER,w-.16,1.52,hl,.15,.16,.06);b.block(DARK,0,.85,hl,1.5,.34,.05);b.block(DARK,0,.36,hl-.02,2.2,.18,.12);b.block(0xf4f4f0,0,.57,hl+.02,.52,.12,.03)
for(let s of [-1,1]){b.block(DARK,s*(w+.14),2.28,-hl-.06,.2,.44,.13);b.block(DARK,s*(w+.04),2.55,-hl+.04,.2,.06,.2)}
b.block(0xdfe3de,0,top+.05,-1.6,1.5,.16,2.2);b.block(0xdfe3de,0,top+.05,2.4,1.6,.18,1.8)
b.wheels(hw,.47,[-ax-.15,ax-.15],.3);return b.done()}
// Zielanzeige und Schriftzug des Busses (erfundene Linie)
function busSigns(t){
let map=tex(1024,256,(g,f)=>{f(0,0,1024,256,'#0b0e10');g.textBaseline='middle';g.font='bold 100px Arial';g.fillStyle='#ffc24a';g.fillText('77',24,66);g.fillText('Bratwurstplatz',190,66,800)
f(0,128,1024,128,'#f3f5f0');g.fillStyle='#1d8a4c';g.font='italic bold 84px Arial';g.fillText('stadtlinie',40,194);g.fillStyle='#8fc63d';g.fillText('77',470,194)}),p=[],u=[]
let card=(a,b,c,d,[l,o,r,h])=>{for(let [q,s,e] of [[a,l,o],[b,r,o],[c,r,h],[a,l,o],[c,r,h],[d,l,h]]){p.push(...q);u.push(s,e)}},{hl,hw}=t,w=hw
let Z=y=>-hl+(y-1.05)*.103-.022
card([.85,2.62,Z(2.62)],[-.85,2.62,Z(2.62)],[-.85,2.94,-hl+.25],[.85,2.94,-hl+.25],[0,.5,1,1])
card([w+.02,2.3,-1.5],[w+.02,2.3,-3.3],[w+.01,2.56,-3.3],[w+.01,2.56,-1.5],[0,.5,1,1])
card([-.34,2.26,hl+.02],[.34,2.26,hl+.02],[.34,2.5,hl+.02],[-.34,2.5,hl+.02],[.01,.52,.14,.98])
card([w+.016,.83,-1.45],[w+.016,.83,-2.55],[w+.016,1.1,-2.55],[w+.016,1.1,-1.45],[.02,0,.56,.5]);card([-w-.016,.83,-3.5],[-w-.016,.83,-2.4],[-w-.016,1.1,-2.4],[-w-.016,1.1,-3.5],[.02,0,.56,.5])
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals()
return [g,new T.MeshBasicMaterial({map,side:T.DoubleSide})]}

const COLOURS={klein:[0xc23b2e,0xf0c63c,0x3f7fb5,0xeceae4,0x6fb39a,0x2f3338],van:[0xf1f1ec,0x35597a,0xd9dbd8,0xb8562f],bus:[0]}
const bodies={};let busSign=null
function bodyOf(t,i){let paint=t.key=='eigen'?0x1c5148:COLOURS[t.key][i%COLOURS[t.key].length],k=t.key+paint;return bodies[k]||=t.key=='bus'?busBody(t):t.key=='van'?vanBody(t,paint):carBody(t,paint)}

// Alle Fahrzeuge; Nummer 0 ist der eigene Wagen. ride ist das gerade gefahrene
const fleet=[]
let ride=null,slide=0,steerNow=0,rideMsgEnd=0
function addVehicle(key,i,X,Z,A,group){
let t=VEHICLES[key],o=new T.Mesh(bodyOf(t,i),paintwork);group||=new T.Group;S.add(group);group.clear();group.add(o)
if(key=='bus'){busSign||=busSigns(t);group.add(new T.Mesh(...busSign))}
shadow(group,t.wid*1.7,t.len*1.28)
let ve={type:t,group,x:X,z:Z,a:A,v:0,ai:null,left:0};fleet.push(ve);return ve}
const ownCar=addVehicle('eigen',0,cx,cz,ca,car)

// Liegt (X,Z) im Umkreis r des Fahrzeugs? Abstand zum Rechteck, innen negativ
function rectDistance(ve,X,Z){let dx=X-ve.x,dz=Z-ve.z,s=sin(ve.a),c=cos(ve.a),p=Math.abs(dx*s-dz*c)-ve.type.hl,q=Math.abs(dx*c+dz*s)-ve.type.hw;return p>0&&q>0?hypot(p,q):Math.max(p,q)}
function vehicleHit(X,Z,r){for(let ve of fleet)if(ve!==ride&&(!wide||sameHeight(ve.y))&&Math.abs(ve.x-X)<8&&Math.abs(ve.z-Z)<8&&rectDistance(ve,X,Z)<r&&rectDistance(ve,X,Z)<rectDistance(ve,x,z))return true;return false}
// Trennachsen: überlappen zwei Rechtecke? pad vergrössert das erste
function rectsMeet(X,Z,A,hl,hw,ve,pad=0){let dx=ve.x-X,dz=ve.z-Z,HL=ve.type.hl,HW=ve.type.hw;hl+=pad;hw+=pad
if(dx*dx+dz*dz>(hl+hw+HL+HW)**2)return false
let s=sin(A),c=cos(A),S2=sin(ve.a),C2=cos(ve.a),p=Math.abs(s*S2+c*C2),q=Math.abs(s*C2-c*S2)
return Math.abs(dx*s-dz*c)<hl+HL*p+HW*q&&Math.abs(dx*c+dz*s)<hw+HL*q+HW*p&&Math.abs(dx*S2-dz*C2)<HL+hl*p+hw*q&&Math.abs(dx*C2+dz*S2)<HW+hl*q+hw*p}
function meetsVehicle(me,X,Z,A,pad=0){for(let ve of fleet)if(ve!==me&&!(Math.abs(ve.y-me.y)>2.5)&&rectsMeet(X,Z,A,me.type.hl,me.type.hw,ve,pad))return ve;return null}

// Wie weit ragt das Fahrzeug über den Spielbereich hinaus?
function beyond(t,X,Z,A){let s=Math.abs(sin(A)),c=Math.abs(cos(A)),w=s*t.hl+c*t.hw,h=c*t.hl+s*t.hw;if(wide){let [l,r,o,u]=districts.area;return Math.max(0,l+150-X+w,X+w-r+150,o+150-Z+h,Z+h-u+150)}return Math.max(0,-283-X+w,X+w-158,-354-Z+h,Z+h-191)}
// Passt das Fahrzeug so hin? Punkte rundum gegen Häuser, Kreise gegen Bäume, Laternen und Stände
function poseFree(me,X,Z,A){
let {hl,hw}=me.type,s=sin(A),c=cos(A),l=hl-.25,over=beyond(me.type,X,Z,A);if(over&&over>beyond(me.type,me.x,me.z,me.a))return false
if(gapAt(X,Z)<hl+hw+1){
let n=Math.ceil(l/.9)
for(let i=-n;i<=n;i++)for(let j=-1;j<=1;j+=2){let p=i/n*l,q=j*hw*(Math.abs(i)==n?.86:1);if(solid(X+s*p+c*q,Z-c*p+s*q))return false}
for(let [u,w,k] of collisions){let dx=u-X,dz=w-Z;if(Math.abs(dx)>9||Math.abs(dz)>9||wide&&me===ride&&!sameLevel(u,w))continue
let p=Math.max(0,Math.abs(dx*s-dz*c)-hl),q=Math.max(0,Math.abs(dx*c+dz*s)-hw);if(p*p+q*q<k*k)return false}}
return !meetsVehicle(me,X,Z,A)}

// Ein Zeitschritt am Steuer: Längs- und Seitentempo im Wagen, Lenken dreht die Nase schneller als den Schwung
function driveVehicle(dt,move,turn){
if(!ride)ride=ownCar
let t=ride.type,braking=key('Space')
steerNow+=Math.max(-dt*t.quick,Math.min(dt*t.quick,turn-steerNow))
v+=move*dt*t.acc*(move<0&&v<.5?.55:1)
v*=Math.exp(-dt*(braking?t.brake:move?t.acc/t.top:1.7));if(!move&&Math.abs(v)<.05)v=0
let d=steerNow*dt*t.turn*Math.min(1,Math.abs(v)*t.bite)*Math.sign(v),A=a+d,w=v*cos(d)+slide*sin(d)
slide=(slide*cos(d)-v*sin(d))*Math.exp(-dt*t.grip*(braking?.55:1));v=w
if(!dt)return
let s=sin(A),c=cos(A),dx=(s*v+c*slide)*dt,dz=(s*slide-c*v)*dt,X=x+dx,Z=z+dz,ok=false
if(poseFree(ride,X,Z,A))ok=true
else{
// Beim Lenken an der Wand ein wenig zur Seite rücken, sonst an ihr entlanggleiten
for(let q of [.08,-.08,.2,-.2])if(!ok&&d&&poseFree(ride,X+c*q,Z+s*q,A)){X+=c*q;Z+=s*q;ok=true}
for(let [px,pz,pa] of [[X,Z,a],[X,z,A],[x,Z,A],[X,z,a],[x,Z,a]])if(!ok&&poseFree(ride,px,pz,pa)){X=px;Z=pz;A=pa;ok=true;v*=Math.exp(-dt*2.5)
if(hypot(X-x,Z-z)<Math.abs(v)*dt*.25)v*=Math.exp(-dt*9)}
if(!ok&&Math.abs(v)>2)bump(Math.abs(v))
if(!ok){v*=-.12;slide=0}}
if(ok&&!clearPeople(ride,X,Z,A)){ok=false;v=slide=0}
if(ok){x=X;z=Z;a=A}
ride.x=x;ride.z=z;ride.a=a;ride.v=v}
function bump(s){if(typeof sfxBump==='function')sfxBump(s)}

// Ein- und Aussteigen
function nearVehicle(){if(drive)return ride
let best=null,min=3.6;for(let ve of fleet){let d=rectDistance(ve,x,z);if(d<min&&(!wide||sameHeight(ve.y))&&!hit(ve.x,ve.z)){min=d;best=ve}}return best}
// Steht das Fahrzeug direkt neben einem, geht Einsteigen vor Ladentür
function vehicleFirst(){let ve=nearVehicle();return !!ve&&rectDistance(ve,x,z)<1.5}
function leaveRide(){if(!ride)return
ride.v=0;ride.left=performance.now();if(ride===ownCar){cx=ride.x;cz=ride.z;ca=ride.a}ride=null;slide=steerNow=0}
function toggleRide(){
if(drive){let ve=ride||ownCar,{hl,hw}=ve.type,s=sin(a),c=cos(a),fx=x,fz=z;drive=false;leaveRide()
// Zuerst links hinaus (Fahrertür), sonst rechts, hinten oder vorne
for(let [p,q] of [[hl*.3,-hw-.75],[hl*.3,hw+.75],[-hl*.5,-hw-.6],[-hl*.5,hw+.6],[-hl-.8,0],[hl+.8,0]]){let X=fx+s*p+c*q,Z=fz-c*p+s*q
if(![-.3,.3].some(r=>hit(X+r,Z-.3)||hit(X+r,Z+.3))&&!collisions.some(([u,w,k])=>hypot(u-X,w-Z)<k+.3)&&!fleet.some(o=>rectDistance(o,X,Z)<.3)){x=X;z=Z;break}}
pitch=0;v=0;say(ve.type.name+' parkiert');if(typeof sfxDoor==='function')sfxDoor();return}
let ve=nearVehicle();if(!ve)return
if(ve.ai)releaseTraffic(ve)
ride=ve;drive=true;x=ve.x;z=ve.z;a=ve.a;v=slide=steerNow=0;pitch=-.24
say(ve===ownCar?'Dein Wagen':ve.type.name+' ausgeliehen');if(typeof sfxDoor==='function')sfxDoor()}

// Kurze Meldung oben im Bild
const sayBox=document.createElement('div');sayBox.id='say';document.body.append(sayBox)
function say(text){sayBox.textContent=text;sayBox.classList.add('on');clearTimeout(rideMsgEnd);rideMsgEnd=setTimeout(()=>sayBox.classList.remove('on'),2200)}

// Jedes Bild: Zustand abgleichen (andere Skripte setzen drive direkt), Verkehr rechnen, Modelle stellen
const groundHeight=ground
function lifeStep(dt){
if(drive&&!ride){ride=ownCar;ride.x=x;ride.z=z;ride.a=a}
if(!drive&&ride)leaveRide()
if(ride===ownCar){cx=x;cz=z;ca=a}else if(ride){ride.x=x;ride.z=z;ride.a=a}
if(ride!==ownCar){ownCar.x=cx;ownCar.z=cz;ownCar.a=ca}else{ownCar.x=x;ownCar.z=z;ownCar.a=a}
document.documentElement.classList.toggle('driving',!!ride)
trafficStep(dt)
if(!drive)for(let ve of fleet)if(ve.ai&&(!wide||sameHeight(ve.y))&&rectDistance(ve,x,z)<.25){let s=sin(ve.a),c=cos(ve.a),q=(x-ve.x)*c+(z-ve.z)*s,m=(q<0?-1:1)*(ve.type.hw+.28)-q,X=x+c*m,Z=z+s*m;if(!hit(X,Z)){x=X;z=Z}}
for(let ve of fleet)placeVehicle(ve)}
function placeVehicle(ve){if(wide)trackVehicle(ve);let ground=wide?(X,Z)=>wheelHeight(ve,X,Z):groundHeight,g=ve.group;g.visible=ve===ride||hypot(ve.x-C.position.x,ve.z-C.position.z)<320
if(!g.visible)return
let s=sin(ve.a),c=cos(ve.a),l=ve.type.wb/2,w=ve.type.hw*.85,f=ground(ve.x+s*l,ve.z-c*l),b=ground(ve.x-s*l,ve.z+c*l)
let roll=atan2(ground(ve.x+c*w,ve.z+s*w)-ground(ve.x-c*w,ve.z-s*w),w*2)+(ve===ride?Math.max(-.06,Math.min(.06,slide*.014)):0)
g.position.set(ve.x,(f+b)/2,ve.z);g.rotation.set(atan2(f-b,l*2),-ve.a,roll,'YXZ')}
