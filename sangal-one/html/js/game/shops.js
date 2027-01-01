// SANGAL ONE · Restaurants (McDonald’s, Kebap): Innenraum und Bestellung
const venues=[
{name:'McDonald’s',addr:'Markt am Bohl 9',X:-6,Z:-226.35,A:0,hot:'B',color:'#ffcd38',menu:[['Big Mac',8,30],['Pommes frites',4,15],['Chicken McNuggets',7,25],['Burger-Menü',14,55]]},
{name:'Stadt Kebap',addr:'Marktplatz 11',X:-144.55,Z:-128.14,A:PI+.66,hot:'K',color:'#7ce1c4',menu:[['Döner im Taschenbrot',11,45],['Dürüm',12,50],['Kebap-Teller',16,65],['Ayran',3,12]]}]
let restaurant=null,cash=60,roomX=0,roomZ=0,orderMsg='',receiptEnd=0
let foodUI=document.createElement('div')
foodUI.innerHTML=`<div id=eatHint hidden></div><dialog id=menuFood><small id=locationFood></small><h2 id=venueFood></h2><p id=wallet></p><div id=choices></div><p id=receipt></p><button id=backFood>Zurück ins Lokal　 Esc</button></dialog>`
document.body.append(foodUI)
const restaurantTex=picture('counter')
function basic(c){return new T.MeshBasicMaterial(typeof c=='string'||typeof c=='number'?{color:c}:{map:c})}
function panelFood(parent,material,X,Y,Z,W,H,angle=0){
let o=new T.Mesh(new T.PlaneGeometry(W,H),material);parent.add(o);o.position.set(X,Y,Z);o.rotation.y=angle;return o}
function signTex(store,text){
return tex(1024,128,(g,f)=>{f(0,0,1024,128,store===venues[0]?'#242523':'#093f38');g.fillStyle=store.color;g.font='bold 66px Arial';g.textAlign='center';g.fillText(text,512,87,958)})}
function counterMat(store){
let m=basic(restaurantTex);m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor *= texture2D(map, vec2(vMapUv.x, '+(store===venues[0]?'0.505':'0.005')+'+vMapUv.y*0.49));')};m.customProgramCacheKey=()=>store.hot;return m}
for(let shop of venues){
let {X,Z,A}=shop
let nx=sin(A),nz=cos(A)
if(shop===venues[1]){
panelFood(S,counterMat(shop),X+nx*.38,1.78,Z+nz*.38,7.4,3.56,A)
panelFood(S,basic(signTex(shop,'STADT KEBAP')),X+nx*.45,3.75,Z+nz*.45,7.5,.86,A)
}

let room=shop.room=new T.Scene(),isMac=shop===venues[0]
room.background=new T.Color(0x33281e)
room.add(new T.HemisphereLight(0xffefdf,0xb7a195,1.65))
function block(X,Y,Z,w,h,d,c){
let o=mesh(cube,typeof c==='object'?c:mat(null,c),X,Y,Z,room)
o.scale.set(w,h,d);o.castShadow=o.receiveShadow=false;return o}
let wood=mat(tex(512,512,(g,f)=>{f(0,0,512,512,isMac?'#b58959':'#855030');for(let i=0;i<950;i++)f(rand()*512,rand()*512,rand()*290,rand()*2,rand()<.5?'#42180732':'#ffeabc26');grain(g,11)}))
let tiles=mat(tex(512,512,(g,f)=>{for(let j=0;j<8;j++)for(let k=0;k<8;k++){f(64*j,64*k,64,64,'#393532');f(64*j+1,64*k+1,62,62,pick(['#797670','#85827e','#706e69']))}grain(g,14)}))
block(0,-.06,0,8,.12,8,tiles);block(0,4.05,0,8,.1,8,0x423b32)
panelFood(room,counterMat(shop),0,2,-3.98,8,4)
block(0,.52,-3.36,7.98,1.04,1.2,wood);block(0,1.05,-3.35,8,.1,1.36,0x292929)
block(0,.96,-2.74,7.98,.035,.03,basic(shop.color))
block(0,2,4,8,4,.08,wood)
block(0,1.3,3.89,1.82,2.6,.09,0x222928);block(0,1.6,3.82,1.57,1.7,.08,0x475758)
panelFood(room,basic(signTex(shop,'AUSGANG')),0,2.9,3.8,2,.28,PI)
for(let s of [-1,1]){
block(s*4,2,0,.1,4,8,isMac?0x43382d:0x17554f)
for(let i=0;i<22;i++)block(s*3.92,.61,-3.84+i*.36,.08,1.22,.31,wood)
for(let j of [-.65,2.14]){
block(s*3.51,.39,j,.85,.78,2.4,isMac?0x743526:0x293939);block(s*3.8,.94,j,.24,.62,2.4,isMac?0x984833:0x294745)
block(s*2.66,.81,j,1.18,.09,1.52,wood);block(s*2.66,.4,j,.14,.8,.14,0x191a19)
block(s*2.66,3.61,j,.028,.78,.028,0x191919)
let lamp=mesh(new T.CylinderGeometry(.13,.33,.35,24),basic(0xffdc8e),s*2.66,3.13,j,room)
lamp.castShadow=false
let light=new T.PointLight(0xffce91,12,7);light.position.set(s*2.66,2.92,j);room.add(light)
}}
let light=new T.PointLight(0xffdeb2,20,8);light.position.set(0,3,-2.42);room.add(light)
}
function doorstep(s,d){return [s.X+d*sin(s.A),s.Z+d*cos(s.A)]}
function nearShop(){return venues.find(s=>hypot(x-s.X,z-s.Z)<4.3)}
function visit(s,d=3.45){
drive=false;v=0;big.hidden=true;sources.open=false;keys={};exploring=true;[x,z]=doorstep(s,d);a=-s.A;pitch=.035;lastUI=-999
}
function enterShop(s){restaurant=s;roomX=0;roomZ=2.65;a=pitch=0;keys={};hud.hidden=true;hands.forEach(h=>h.visible=false);map.hidden=true;map.style.display='none';loc.textContent=s.addr;count.textContent=s.name;receiptEnd=0}
function leaveShop(){let s=restaurant;restaurant=null;map.hidden=false;map.style.display='block';visit(s,2.4);a+=PI;eatHint.hidden=true}
function receiptText(){return cash+' CHF Spielgeld　 ·　 '+Math.ceil(life)+' / 100 LP'}
function updateOrder(){
wallet.textContent=receiptText()
choices.replaceChildren()
restaurant.menu.forEach(([name,cost,hp],i)=>{
let b=document.createElement('button')
b.innerHTML='<span>'+cost+' CHF</span>'+(i+1)+'　'+name+'　<small>+'+hp+' LP</small>'
b.disabled=cost>cash
b.onclick=()=>buy(i)
choices.append(b)})
}
function buy(i){
if(!restaurant||!menuFood.open)return
let [name,cost,hp]=restaurant.menu[i]
if(cash<cost){receipt.textContent='Zu wenig Spielgeld.';return}
let before=life;life=Math.min(100,life+hp);cash-=cost
orderMsg=name+' bestellt und verzehrt · +'+Math.round(life-before)+' LP'
receipt.textContent=orderMsg;receiptEnd=performance.now()+3300;updateOrder()
}
function order(){keys={};menuFood.style.setProperty('--accent',restaurant.color);venueFood.textContent=restaurant.name;locationFood.textContent=restaurant.addr;receipt.textContent='Alle Preise und Bestellungen gelten nur im Spiel.';updateOrder();menuFood.showModal()}
backFood.onclick=()=>menuFood.close()
menuFood.onclose=()=>keys={}
function dining(dt,now){
if(menuFood.open||sources.open)dt=0
a+=dt*1.9*(key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'))
let step=dt*2.9*(key('KeyW','ArrowUp')-key('KeyS','ArrowDown'))
roomX=Math.min(1.8,Math.max(-1.8,roomX+step*sin(a)))
roomZ=Math.min(3.35,Math.max(-2.22,roomZ-step*cos(a)))
C.position.set(roomX,1.63,roomZ);C.rotation.set(pitch,-a,0,'YXZ')
msg.textContent=receiptText();help.textContent='WASD gehen　 Maus ziehen　 E bestellen　 X nach draussen'
eatHint.hidden=menuFood.open
eatHint.textContent=now<receiptEnd?orderMsg:roomZ<-.42?'E  ·  Speisekarte öffnen':'Zur Theke gehen　·　'+Math.ceil((roomZ+.42)*10)/10+' m'
C.updateMatrixWorld(true);R.render(restaurant.room,C)
}
