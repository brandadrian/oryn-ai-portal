// SANGAL ONE · Hauptschleife
let exploring=true;let cityTime=0,last=performance.now(),lastUI=-999
function frame(now){trigger.hidden=!!restaurant||!big.hidden||sources.open;if(archive.open){last=now;requestAnimationFrame(frame);return}let dt=Math.min(.08,(now-last)/1000);last=now;if(restaurant){dining(dt,now);requestAnimationFrame(frame);return}if(!big.hidden||sources.open)dt=0
let move=key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),turn=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')||touchMove[0],walkTurn=0
if(drive){v+=move*dt*10;v*=Math.exp(-dt*(key('Space')?10:move?.5:1.7));a+=turn*dt*1.52*Math.min(1,Math.abs(v)*.4)*Math.sign(v)}else{let pace=key('ShiftLeft','ShiftRight')?7:3.6,push=Math.min(1,hypot(...touchMove))
// Joystick: in die gedrückte Richtung gehen, die Kamera dreht langsam nach
if(push){walkTurn=atan2(touchMove[0],-touchMove[1]);a+=sin(walkTurn)*push*dt*1.1;v=push*pace}else{a+=turn*dt*1.78;v=move*pace}pitch=Math.max(-1,Math.min(1.45,pitch+dt*(key('KeyQ')-key('KeyZ'))))}
let fromX=x,fromZ=z,X=x+sin(a+walkTurn)*v*dt,Z=z-cos(a+walkTurn)*v*dt;
if(!drive&&people.some(p=>p.group.visible&&hypot(X-p.group.position.x,Z-p.group.position.z)<.73&&hypot(X-p.group.position.x,Z-p.group.position.z)<hypot(x-p.group.position.x,z-p.group.position.z))){X=x;Z=z}if(!blocked(X,z))x=X;if(!blocked(x,Z))z=Z
if(drive){cx=x;cz=z;ca=a}
let rise=ground(cx+sin(ca)*1.4,cz-cos(ca)*1.4)-ground(cx-sin(ca)*1.4,cz+cos(ca)*1.4),bank=ground(cx+cos(ca)*.8,cz+sin(ca)*.8)-ground(cx-cos(ca)*.8,cz-sin(ca)*.8)
car.position.set(cx,ground(cx,cz),cz);car.rotation.set(atan2(rise,2.8),-ca,atan2(bank,1.6),'YXZ')
moveHero(dt,hypot(x-fromX,z-fromZ),move<0?PI:-walkTurn);placeCamera(dt,now-lastLook<1500)
if(hypot(x-sx,z-sz)>42){sx=x;sz=z;sun.position.set(x+95,181+ground(x,z),z+28);sun.target.position.set(x,ground(x,z),z);R.shadowMap.needsUpdate=true}
if(now-lastUI>100){lastUI=now;facadeDetail()
let nearby=!drive&&nearShop();eatHint.hidden=!nearby||!big.hidden||sources.open
if(nearby)eatHint.textContent='E  ·  '+nearby.name+' betreten'
let nearest=Infinity,label='Altstadt';for(let [p,n] of roads)for(let [X,Z] of p){let l=hypot(x-X,z-Z);if(l<nearest){nearest=l;label=n}}
for(let [X,Z,N] of targets)if(hypot(X-x,Z-z)<14)label=N
if(z>73&&z<132&&x>-65&&x<100)label='Klosterplatz'
loc.textContent=label+'  ·  '+(drive?Math.round(Math.abs(v)*3.6)+' km/h':'Zu Fuss')
if(!exploring&&idx<targets.length&&hypot(x-targets[idx][0],z-targets[idx][1])<9)idx++
count.textContent='ALTSTADTTOUR   '+idx+' / '+targets.length;msg.textContent=idx<targets.length?targets[idx][2]+' · '+Math.round(hypot(x-targets[idx][0],z-targets[idx][1]))+' m':'Tour geschafft'
if(exploring){count.textContent='FREIES SPIEL　 /　 '+cash+' CHF';msg.textContent=label;loc.textContent=drive?Math.round(Math.abs(v)*3.6)+' km/h':'St. Gallen　•　CH'}
help.innerHTML=(drive?'WASD fahren　 Leertaste bremsen　 <strong>E aussteigen</strong>':'WASD　 Shift sprinten　 Leertaste hüpfen　'+(hypot(x-cx,z-cz)<6?'<strong>E einsteigen</strong>　':''))+'M Karte';drawMap(map,false);if(!big.hidden)drawMap(big,true)}
if(big.hidden&&!sources.open){cityTime+=dt*1000;walk(cityTime);batchCrowd();R.render(S,C)}requestAnimationFrame(frame)}
requestAnimationFrame(frame)
