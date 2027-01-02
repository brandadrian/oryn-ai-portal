// SANGAL ONE · Tastatur und Maus
onkeydown=e=>{
if(starting||settings.open)return
if(e.code=='KeyL'&&!e.repeat&&!info.open){guide();return}
if(archive.open)return
if(e.code=='KeyI'&&!e.repeat){showInfo();return}
if(info.open)return
keys[e.code]=1;if(e.repeat)return
if(e.code=='Space'&&big.hidden)startHop()
if(e.code=='Escape'){big.hidden=true}
if(/^Digit[0-9]$/.test(e.code)){exploring=false;idx=(+e.code.at(-1)+9)%10;let t=targets[idx];x=t[0];z=t[1];a=t[4];pitch=t[5];drive=false;v=0;big.hidden=true;sources.open=false}
if(e.code=='KeyM'){big.hidden=!big.hidden;mapView.x=x;mapView.z=z}
if(e.code=='KeyR'&&!e.repeat){showStart();return}
if(e.code=='KeyE'&&big.hidden)toggleRide()
if(e.code=='KeyF'&&big.hidden)secondRide()}
let lastLook=-9999
onkeyup=e=>keys[e.code]=0;onblur=()=>keys={}
onmousemove=e=>{if(e.buttons&&!archive.open&&!info.open&&!starting&&!settings.open&&big.hidden){if(drive){carLook+=e.movementX*.004;lastLook=performance.now()}else a+=e.movementX*.004;pitch=Math.max(-1,Math.min(1.45,pitch-e.movementY*.004))}}
function key(...s){return +s.some(k=>keys[k])}
