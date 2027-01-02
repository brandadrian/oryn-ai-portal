// SANGAL ONE · Auto, Passanten und Crowd-Batching
let car=new T.Group;S.add(car)
function carPart(x,y,z,w,h,d,c,geom=cube){let o=mesh(geom,mat(null,c),x,y,z,car);o.scale.set(w,h,d);return o}
carPart(0,.63,0,1.84,.65,4.28,0x18453f);carPart(0,1.14,.19,1.63,.59,2.4,0x142432);carPart(0,1.46,.19,1.69,.1,2.4,0x21584e)
for(let i of [-1,1]){for(let j of [-1,1]){carPart(i*.89,.37,j*1.38,.73,.25,.73,0x151515,new T.CylinderGeometry(.5,.5,1,28)).rotation.z=PI/2;carPart(i*.82,1.2,.19+j*1.16,.08,.6,.1,0x18453f);carPart(i*.65,.78,j*2.15,.48,.14,.05,j==1?0xef2415:0xffffcc)}carPart(i*.99,1.08,-.73,.25,.13,.18,0x142327)}
carPart(0,.53,2.15,.52,.15,.04,0xffffff)
let people=[],bodyGeo=new T.SphereGeometry(.5,9,7)
let blob=new T.MeshBasicMaterial({map:tex(64,64,(g,f)=>{let k=g.createRadialGradient(32,32,1,32,32,32);k.addColorStop(0,'#140e0bc5');k.addColorStop(1,'#120b0900');f(0,0,64,64,k)}),transparent:true,depthWrite:false})
function shadow(parent,w,d){let o=mesh(new T.PlaneGeometry(w,d),blob,0,.052,0,parent);o.rotation.x=-PI/2;o.castShadow=false}
shadow(car,3.8,7)
let portraitMat=mat(picture('faces'))
let faces=Array.from({length:4},(_,i)=>{
let geo=new T.SphereGeometry(.5,20,16,.13,PI-.26,.51,2.24)
let {uv,position}=geo.attributes
for(let j=0;j<uv.count;j++){
let u=.5+position.getX(j)*.94,v=.5+(position.getY(j)+.02)*1.05
uv.setXY(j,(i%2+u)*.5,(1-Math.floor(i/2)+Math.max(.016,Math.min(.974,v)))*.5)}
return geo})
let shirtGeo=new T.LatheGeometry([[0,.839],[.199,.84],[.202,.88],[.184,.997],[.18,1.12],[.208,1.28],[.213,1.345],[.223,1.38],[.21,1.4],[.121,1.433],[.073,1.445],[0,1.443]].map(v=>new T.Vector2(...v)),18)
let trousers=new T.CylinderGeometry(.46,.37,1,12),sleeves=new T.CylinderGeometry(.47,.5,1,12)
let crowdMeshes=new Map
function batchCrowd(){
for(let m of crowdMeshes.values())m.count=0
for(let person of [...people,hero]){
let g=person.group
if(!g.visible)continue
g.updateMatrixWorld(true)
g.traverse(o=>{
if(!o.isMesh||o.userData.own||o.material===blob||o.material===portraitMat)return
if(!crowdMeshes.has(o.geometry)){
let m=new T.InstancedMesh(o.geometry,mat(null),(people.length+1)*27);m.count=0;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;S.add(m);crowdMeshes.set(o.geometry,m)}
let m=crowdMeshes.get(o.geometry)
o.visible=false;m.setMatrixAt(m.count,o.matrixWorld);m.setColorAt(m.count++,o.material.color)
})}
for(let m of crowdMeshes.values())if(m.count){m.instanceColor.needsUpdate=true;m.instanceMatrix.needsUpdate=true}
}
function person(X,Z,U,V){
let group=new T.Group;S.add(group);let limbs=[]
let coat=pick([0x1b4569,0x6698ad,0xe8a440,0x458466,0xcf5133,0xe1c998,0xf5f1e5,0x29292a]),pants=pick([0x293a51,0x363333,0x242227,0x526a7c]),skin=pick([0xbf8260,0xe7b38a,0x9c6446])
function piece(x,y,z,w,h,d,c,p=group){let o=mesh(bodyGeo,mat(null,c),x,y,z,p);o.scale.set(w,h,d);o.castShadow=false;return o}
let style=people.length%4
let shirt=piece(0,0,0,style%2?1.06:1.1,1,.84,coat);shirt.geometry=shirtGeo
let shorts=people.length%3===0
let backpack=people.length%5==2
piece(0,.887,0,.32,.226,.235,pants)
skin=[0xb37c61,0xdca68d,0xbf8463,0x995c3f][style]
let hair=[0x31271e,0x664731,0x62544d,0x211914][style]
piece(0,1.59,.017,.202,.286,.221,skin)
let head=mesh(faces[style],portraitMat,0,1.589,.022,group)
head.scale.set(.207,.288,.229);head.castShadow=false;head.userData.detail=true
piece(0,1.698,-.005,.224,.128,.245,hair)
piece(0,1.632,-.052,.221,.197,.173,hair)
if(style%2)piece(0,1.566,-.106,.226,.32,.153,hair)
if(style===1)piece(0,1.62,-.186,.119,.175,.142,hair)
for(let i of [-1,1])piece(i*.1,1.572,.012,.035,.067,.04,skin)
piece(0,1.45,0,.147,.21,.16,skin)
if(backpack){piece(0,1.147,-.213,.351,.504,.235,0x383434);piece(0,1.083,-.292,.301,.279,.131,0x5e554f)
for(let s of [-1,1])piece(s*.144,1.242,.09,.06,.422,.06,0x3a3334)}
if(people.length%6==0)piece(0,1.681,.129,.225,.022,.176,0x242b3b)
if(people.length%3==1){
for(let s of [-1,1])piece(.05*s,1.613,.126,.093,.058,.023,0x1f2328)
piece(0,1.62,.134,.047,.012,.012,0x29292a)}
for(let s of [-1,1]){let hip=new T.Group,arm=new T.Group,knee=new T.Group;group.add(arm,hip);hip.add(knee);hip.position.set(s*.103,.9,0);arm.position.set(s*.212,1.376,0);knee.position.y=-.42
piece(0,-.195,0,.20,.46,.222,pants,hip).geometry=trousers
piece(0,-.19,0,.15,.438,.157,shorts?skin:pants,knee).geometry=trousers
piece(0,-.42,0,.154,.156,.155,shorts?skin:pants,hip)
piece(0,-.39,.055,.142,.134,.28,people.length%3==1?0xf7efe3:0x302d27,knee)
piece(0,-.44,.055,.145,.043,.295,0xb6b5b2,knee)
piece(0,-.108,0,.117,.268,.175,coat,arm).geometry=sleeves;piece(0,-.026,0,.124,.138,.16,coat,arm);piece(0,-.392,0,.105,.36,.117,skin,arm).geometry=trousers;piece(0,-.598,.025,.09,.163,.119,skin,arm)
limbs.push({hip,knee,arm,s})}
shadow(group,1.27,1.12);group.scale.setScalar(.92+rand()*.15)
people.push({group,limbs,X,Z,U,V,offset:rand(),speed:.85+rand()*.52,L:hypot(X-U,Z-V)})}
for(let [X,Z,U,V,n] of [[23,-42,55,-33,5],[-145,-155,-95,-181,8],[-125,-167,-102,-182,4],[-164,-159,-53,-213,8],[-64,-194,-6,-198,5],[78,94,41,106,4],[40,106,-42,129,6],[8,78,-7,44,3],[-9,39,-20,4,3],[-22,1,-34,-38,5],[-36,-40,-88,3,6],[-91,5,-162,63,7],[-33,-40,22,-42,5],[24,-42,72,-28,4],[-37,-46,-51,-126,9],[-64,-181,-133,-140,6],[-60,-201,9,-204,9],[-66,-230,-60,-262,4],[-205,-165,-168,-164,4]]){
for(let i=0;i<n;i++){let dx=rand()*3.8-1.9,dz=rand()*3.8-1.9;person(X+dx,Z+dz,U+dx,V+dz)}}
person(78,92,70,94)
Object.assign(people.at(-1),{offset:0,speed:.32})
// Spielfigur: gleich gebaut, läuft aber nicht als Passant mit
person(0,0,0,1)
const hero=people.pop()
hero.group.scale.setScalar(1)
