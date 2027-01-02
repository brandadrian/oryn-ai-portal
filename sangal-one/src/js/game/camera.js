// SANGAL ONE · Spielfigur (Gehen, Hüpfen) und Kamera dahinter
const GRAVITY=13,HOP=4.4
let hop=0,hopSpeed=0,stride=0,swingLeg=0,heroTurn=0,camDistance=0,carLook=0,camLag=0,camHeading=0
const heroShadow=hero.group.children.find(o=>o.material===blob)
function startHop(){if(!drive&&!hop)hopSpeed=HOP}
function moveHero(dt,walked,facing){
if(drive){hop=hopSpeed=0;hero.group.visible=false;return}
hop+=hopSpeed*dt;hopSpeed-=GRAVITY*dt
if(hop<=0)hop=hopSpeed=0
let speed=dt?walked/dt:0,ease=Math.min(1,dt*10)
stride+=walked*(speed>5?1.9:2.5)
swingLeg+=((speed>5?.85:speed>.2?.52:0)-swingLeg)*ease
heroTurn+=atan2(sin(facing-heroTurn),cos(facing-heroTurn))*ease
let g=hero.group
g.position.set(x,standY()+hop+.03*swingLeg*Math.abs(cos(stride)),z)
g.rotation.set(hop?0:swingLeg*.09,PI-a+heroTurn,0,'YXZ')
heroShadow.position.y=.052-hop/g.scale.y
for(let {hip,knee,arm,s} of hero.limbs){
hip.rotation.x=hop?-.55-.25*s:swingLeg*s*sin(stride)-.1*swingLeg
knee.rotation.x=hop?.95:1.25*swingLeg*Math.max(0,s*cos(stride))
arm.rotation.x=hop?-.7:-.8*swingLeg*s*sin(stride)
}}
// Abstand, bei dem zwischen Figur/Auto und Kamera kein Hindernis steht
const solidAt=solid
function freeDistance(yaw,wanted){
let r=.22,d=0,solid=wide?cameraSolid:solidAt
// Fassadenbilder und Vordächer stehen etwas vor der Wand, darum nach hinten mehr Abstand
if(solid(x-sin(yaw)*.8,z+cos(yaw)*.8))return 0
let shut=(X,Z)=>solid(X-sin(yaw)*.65,Z+cos(yaw)*.65)||solid(X-r,Z-r)||solid(X+r,Z-r)||solid(X-r,Z+r)||solid(X+r,Z+r)||collisions.some(([u,v,k])=>k>.5&&hypot(u-X,v-Z)<k+.15&&(!wide||sameLevel(u,v)))||fleet.some(o=>o!==ride&&!(ride&&o.front===ride)&&(!wide||sameHeight(o.y))&&Math.abs(o.x-X)<7&&Math.abs(o.z-Z)<7&&rectDistance(o,X,Z)<.25)
while(d<wanted&&!shut(x-sin(yaw)*(d+.15),z+cos(yaw)*(d+.15)))d+=.15
return Math.min(d,wanted)}
function placeCamera(dt,dragging){
if(passenger&&busInside)return insideCamera()
if(drive&&!dragging&&Math.abs(v)>1){let k=Math.exp(-dt*2.5);carLook*=k;pitch=-.24+(pitch+.24)*k}
if(!drive)carLook=camLag=0
// Im Fahrzeug folgt die Kamera mit leichter Verzögerung
else{camLag+=atan2(sin(a-camHeading),cos(a-camHeading));camLag=Math.max(-.7,Math.min(.7,camLag*Math.exp(-dt*3.2)))}
camHeading=a
let yaw=a+carLook-camLag,free=freeDistance(yaw,drive?ride.type.cam+Math.min(1.6,Math.abs(v)*.08):3.8)
// Hindernis: sofort heran, danach sanft zurück
camDistance=free<camDistance?free:camDistance+(free-camDistance)*Math.min(1,dt*5)
// Mit dem Rücken zur Wand: von oben über die Figur schauen
let d=camDistance,down=Math.min(pitch,-.1),tight=drive?0:1-d/3.8
// Nah am Fahrzeug über das Dach schauen
if(drive){let t=ride.type,near=Math.max(0,t.hl+1.3-d);C.position.set(x-sin(yaw)*d,Math.max(2.15+d*.23,Math.min(t.hgt+.9,2.15+d*.23+near)),z+cos(yaw)*d)}
else C.position.set(x-sin(yaw)*d*cos(down),1.72+hop*.5+d*(.07-sin(down))+1.3*tight,z+cos(yaw)*d*cos(down))
C.position.y=wide?cameraHeight(C.position.x,C.position.z,C.position.y+feet()):Math.max(C.position.y+ground(x,z),ground(C.position.x,C.position.z)+.6)
C.rotation.set(pitch-.6*tight,-yaw,0,'YXZ');sky.position.copy(C.position)
leafClear.value=d+(drive?ride.type.hl+.4:.5)
hero.group.visible=!drive&&d>.3
}
