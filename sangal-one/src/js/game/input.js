// SANGAL ONE · Tastatur und Maus
onkeydown=e=>{
if(e.code=='KeyL'&&!e.repeat&&!restaurant){guide();return}
if(archive.open)return

if(menuFood.open){if(!e.repeat&&/^Digit[1-4]$/.test(e.code))buy(+e.code.at(-1)-1);return}
keys[e.code]=1;if(e.repeat)return
if(restaurant){
if(e.code=='KeyX'||e.code=='Escape'){leaveShop();return}
if(e.code=='KeyE'){if(roomZ<-.42)order();else{orderMsg='Geh zuerst zur Theke.';receiptEnd=performance.now()+1200}}
return}
if(missionKey(e))return
if(e.code=='KeyB'||e.code=='KeyK'){visit(venues[+(e.code=='KeyK')]);return}
if(e.code=='KeyE'&&!drive&&big.hidden&&!sources.open&&nearShop()){enterShop(nearShop());return}

if(e.code=='Space'&&big.hidden&&!sources.open)startHop()
if(e.code=='Escape'){sources.open=false;big.hidden=true}
if(/^Digit[0-9]$/.test(e.code)){exploring=false;idx=(+e.code.at(-1)+9)%10;let t=targets[idx];x=t[0];z=t[1];a=t[4];pitch=t[5];drive=false;v=0;big.hidden=true;sources.open=false}
if(e.code=='KeyM'){sources.open=false}
if(e.code=='KeyM')big.hidden=!big.hidden
if(e.code=='KeyR'){exploring=true;cash=60;cityTime=0;sources.open=false;x=-151;z=-153;a=1.06;pitch=.065;drive=false;cx=-155;cz=-154;ca=1.45;v=0;idx=5;big.hidden=true}
if(e.code=='KeyE'&&big.hidden&&!sources.open&&(drive||hypot(x-cx,z-cz)<6)){if(drive){drive=false;for(let i of [1,-1])if(!blocked(x+i*1.75*cos(a),z+i*1.75*sin(a))){x+=i*1.75*cos(a);z+=i*1.75*sin(a);break}pitch=0}else{drive=true;x=cx;z=cz;a=ca;pitch=-.24}v=0}}
let lastLook=-9999
onkeyup=e=>keys[e.code]=0;onblur=()=>keys={}
onmousemove=e=>{if(e.buttons&&!archive.open&&big.hidden){if(drive){carLook+=e.movementX*.004;lastLook=performance.now()}else a+=e.movementX*.004;pitch=Math.max(-1,Math.min(1.45,pitch-e.movementY*.004))}}
function key(...s){return +s.some(k=>keys[k])}
