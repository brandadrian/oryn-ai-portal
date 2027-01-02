// SANGAL ONE · Hotspots: Orte und Läden zum Hinspringen
let archive=document.createElement('dialog');archive.id='guide'
archive.innerHTML=`<button id="exitGuide">Schliessen　L</button><small>ST. GALLEN　 /　 SOMMER</small><h2>Hotspots</h2><p>Wähle einen Ort und du stehst davor.</p>`
document.body.append(archive)
let trigger=document.createElement('button');trigger.id='guideTrigger';trigger.textContent=document.documentElement.classList.contains('touch')?'Hotspots':'Hotspots　L';document.body.append(trigger)
function guide(){
if(archive.open){archive.close();return}
if(info.open||settings.open||starting)return
big.hidden=true;keys={};archive.showModal()
}
trigger.onclick=guide;exitGuide.onclick=guide
archive.onclose=()=>keys={}
// Eine Liste je Gruppe, das Ziel liegt danach in der Bildmitte
for(let [group,list] of Object.entries(HOTSPOTS)){let h=document.createElement('h3'),nav=document.createElement('nav');h.textContent=group;archive.append(h,nav)
for(let [name,area,X,Z,tx,tz] of list){let b=document.createElement('button');b.innerHTML=name+'<small>'+area+'</small>'
b.onclick=()=>{archive.close();exploring=true;drive=false;v=0;keys={};jumpTo(X,Z,()=>{a=atan2(tx-x,z-tz);pitch=.108;lastUI=-999})}
nav.append(b)}}
