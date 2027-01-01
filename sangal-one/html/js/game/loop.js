// SANGAL ONE · Bildnachweise-Liste und Hauptschleife
for(let n of [1,2,3,10,16]){
let [person,file,lic]=credits[n];let item=document.createElement('p')
item.innerHTML='<a target="_blank" href="https://commons.wikimedia.org/wiki/File:'+file+'">'+file.replaceAll('_',' ')+'</a> · '+person+' · <a href="https://creativecommons.org/licenses/'+lic+'/" target="_blank">CC '+lic.replace('/',' ').toUpperCase()+'</a>';sources.append(item)}
let exploring=true;let cityTime=0,last=performance.now(),lastUI=-999
function frame(now){trigger.hidden=!!restaurant||!big.hidden||sources.open;if(archive.open){last=now;requestAnimationFrame(frame);return}let dt=Math.min(.08,(now-last)/1000);last=now;if(restaurant){dining(dt,now);requestAnimationFrame(frame);return}if(!big.hidden||sources.open){dt=0;hud.hidden=true;hands.forEach(o=>o.visible=false)}
let move=key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),turn=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
if(drive){v+=move*dt*10;v*=Math.exp(-dt*(key('Space')?10:move?.5:1.7));a+=turn*dt*1.52*Math.min(1,Math.abs(v)*.4)*Math.sign(v)}else{a+=turn*dt*1.78;v=move*(key('ShiftLeft','ShiftRight')?7:3.6);pitch=Math.max(-1,Math.min(1.45,pitch+dt*(key('KeyQ')-key('KeyZ'))))}
let speedNow=!drive&&cityTime-dodge<210?-5.2:v
let X=x+sin(a)*speedNow*dt,Z=z-cos(a)*speedNow*dt;
if(!drive&&people.some(p=>p.group.visible&&p.state!=='down'&&hypot(X-p.group.position.x,Z-p.group.position.z)<.73&&hypot(X-p.group.position.x,Z-p.group.position.z)<hypot(x-p.group.position.x,z-p.group.position.z))){X=x;Z=z}if(!blocked(X,z))x=X;if(!blocked(x,Z))z=Z
if(drive){cx=x;cz=z;ca=a}
car.position.set(cx,0,cz);car.rotation.y=-ca
let d=0;if(drive)while(d<6&&!hit(x-sin(a)*(d+.25),z+cos(a)*(d+.25)))d+=.25
C.position.set(x-sin(a)*d,drive?2.15+d*.23:1.72+.035*sin(now*.012)*Math.min(1,Math.abs(v)),z+cos(a)*d);C.rotation.set(pitch,-a,0,'YXZ');sky.position.copy(C.position)
if(hypot(x-sx,z-sz)>42){sx=x;sz=z;sun.position.set(x+95,181,z+28);sun.target.position.set(x,0,z);R.shadowMap.needsUpdate=true}
if(now-lastUI>100){lastUI=now;
let nearby=!drive&&nearShop();eatHint.hidden=!nearby||!big.hidden||sources.open
if(nearby)eatHint.textContent='E  ·  '+nearby.name+' betreten'
let nearest=Infinity,label='Altstadt';for(let [p,n] of roads)for(let [X,Z] of p){let l=hypot(x-X,z-Z);if(l<nearest){nearest=l;label=n}}
for(let [X,Z,N] of targets)if(hypot(X-x,Z-z)<14)label=N
if(z>73&&z<132&&x>-65&&x<100)label='Klosterplatz'
loc.textContent=label+'  ·  '+(drive?Math.round(Math.abs(v)*3.6)+' km/h':'Zu Fuss')
if(!exploring&&idx<targets.length&&hypot(x-targets[idx][0],z-targets[idx][1])<9)idx++
count.textContent='ALTSTADTTOUR   '+idx+' / '+targets.length;msg.textContent=idx<targets.length?targets[idx][2]+' · '+Math.round(hypot(x-targets[idx][0],z-targets[idx][1]))+' m':'Tour geschafft'
if(exploring){count.textContent='FREIES SPIEL　 /　 '+cash+' CHF';msg.textContent=label;loc.textContent=drive?Math.round(Math.abs(v)*3.6)+' km/h':'St. Gallen　•　CH'}
help.innerHTML=(drive?'WASD fahren　 Leertaste bremsen　 <strong>E aussteigen</strong>':'WASD　 Shift sprinten　 F schlagen　'+(hypot(x-cx,z-cz)<6?'<strong>E einsteigen</strong>　':''))+'M Karte　 B McDonald’s　 K Kebap';drawMap(map,false);if(!big.hidden)drawMap(big,true)}
if(big.hidden&&!sources.open){cityTime+=dt*1000;walk(cityTime,dt);batchCrowd();R.render(S,C)}requestAnimationFrame(frame)}
requestAnimationFrame(frame)
