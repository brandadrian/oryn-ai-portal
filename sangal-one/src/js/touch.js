// SANGAL ONE · Touch-Steuerung fürs Handy (Joystick, Knöpfe, Wischen zum Umschauen)
// Auslenkung des Joysticks, -1 bis 1 nach rechts und nach unten
let touchMove=[0,0]
;(()=>{
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window||/[?&]touch\b/.test(location.search)
if(!touch)return
document.documentElement.classList.add('touch')
if(!document.querySelector('meta[name=viewport]')){let m=document.createElement('meta');m.name='viewport';m.content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';document.head.append(m)}
const tc=document.getElementById('tc'),down=new Set()
const press=c=>{if(down.has(c))return;down.add(c);dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c,bubbles:true}))}
const release=c=>{if(!down.has(c))return;down.delete(c);dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c,bubbles:true}))}
const stop=e=>{e.preventDefault();e.stopPropagation()}

// Joystick rechts: zu Fuss stufenlos in jede Richtung, im Fahrzeug und im Lokal wie WASD
const stick=tc.querySelector('.stick'),knob=tc.querySelector('.knob');let sid=null
const setDir=(dx,dy)=>{const t=.32;touchMove=Math.hypot(dx,dy)>.14?[dx,dy]:[0,0];if(!drive&&!restaurant)dx=dy=0;(dy<-t?press:release)('KeyW');(dy>t?press:release)('KeyS');(dx<-t?press:release)('KeyA');(dx>t?press:release)('KeyD')}
const moveStick=e=>{const r=stick.getBoundingClientRect(),R=r.width/2;let dx=(e.clientX-r.left-R)/R,dy=(e.clientY-r.top-R)/R,l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}knob.style.transform=`translate(${dx*R*.62}px,${dy*R*.62}px)`;setDir(dx,dy)}
stick.addEventListener('pointerdown',e=>{stop(e);sid=e.pointerId;stick.setPointerCapture(sid);moveStick(e)})
stick.addEventListener('pointermove',e=>{if(e.pointerId===sid){stop(e);moveStick(e)}})
const endStick=e=>{if(e.pointerId!==sid)return;sid=null;knob.style.transform='';setDir(0,0)}
stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick)

// Knöpfe: halten = Taste gedrückt, Sprint als Umschalter
tc.querySelectorAll('button').forEach(b=>{const c=b.dataset.k
b.addEventListener('pointerdown',e=>{stop(e);if('hold' in b.dataset){b.classList.toggle('on');b.classList.contains('on')?press(c):release(c)}else{b.classList.add('on');press(c)}})
const up=e=>{if('hold' in b.dataset)return;stop(e);b.classList.remove('on');release(c)}
b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)
b.addEventListener('click',stop);b.addEventListener('contextmenu',stop)})

// Ziehen auf dem Bild: umschauen (wie Maus ziehen)
let look=null
addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||!look||e.pointerId!==look.id)return;const mx=(e.clientX-look.x)*1.6,my=(e.clientY-look.y)*1.6;look.x=e.clientX;look.y=e.clientY
dispatchEvent(new MouseEvent('mousemove',{buttons:1,movementX:mx,movementY:my}))},{passive:true})
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.target.id==='game'&&!look)look={id:e.pointerId,x:e.clientX,y:e.clientY}},true)
const endLook=e=>{if(look&&e.pointerId===look.id)look=null}
addEventListener('pointerup',endLook,true);addEventListener('pointercancel',endLook,true)

// Beschriftung je nach Lage
const bE=tc.querySelector('.bE'),bS=tc.querySelector('.bS'),bX=tc.querySelector('.bX'),bM=tc.querySelector('.bM'),bH=tc.querySelector('.bH')
setInterval(()=>{try{
trigger.textContent='Geschäfte'
const inShop=typeof restaurant!=='undefined'&&!!restaurant,car=typeof drive!=='undefined'&&drive
const nearCar=typeof cx!=='undefined'&&Math.hypot(x-cx,z-cz)<6,shop=typeof nearShop==='function'&&!car&&!inShop&&nearShop()
bE.textContent=inShop?'Bestellen':car?'Aus­steigen':nearCar?'Ein­steigen':shop?'Rein':'E'
bS.textContent=car?'Bremsen':'Hüpfen';bS.style.visibility=inShop?'hidden':'visible'
if(big.hidden==bM.classList.contains('open'))bM.classList.toggle('open',!big.hidden)
bX.style.display=inShop?'block':'none';bH.style.visibility=(inShop||car)?'hidden':'visible'
}catch(_){}},250)
addEventListener('blur',()=>{touchMove=[0,0];[...down].forEach(release)})
})()
