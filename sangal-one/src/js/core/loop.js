// SANGAL ONE · Hauptschleife
let exploring=true;let cityTime=0,last=performance.now(),lastUI=-999
// Ein Fehler in einem Bild darf das Spiel nicht anhalten
function frame(now){try{step(now)}catch(e){console.error(e)}requestAnimationFrame(frame)}
function step(now){trigger.hidden=!big.hidden;if(archive.open||info.open||settings.open){last=now;return}let gap=now-last,dt=Math.min(.08,gap/1000);last=now;if(!big.hidden)dt=0;else qualityStep(gap)
if(starting)keys={}
let move=key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),turn=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')||touchMove[0],walkTurn=0
if(drive)driveVehicle(dt,move,turn);else{let pace=key('ShiftLeft','ShiftRight')?7:3.6,push=Math.min(1,hypot(...touchMove))
// Joystick: in die gedrückte Richtung gehen, die Kamera dreht langsam nach
if(push){walkTurn=atan2(touchMove[0],-touchMove[1]);a+=sin(walkTurn)*push*dt*1.1;v=push*pace}else{a+=turn*dt*1.78;v=move*pace}pitch=Math.max(-1,Math.min(1.45,pitch+dt*(key('KeyQ')-key('KeyZ'))))}
let fromX=x,fromZ=z,X=x+sin(a+walkTurn)*v*dt,Z=z-cos(a+walkTurn)*v*dt;
if(!drive){if(people.some(p=>p.group.visible&&hypot(X-p.group.position.x,Z-p.group.position.z)<.73&&hypot(X-p.group.position.x,Z-p.group.position.z)<hypot(x-p.group.position.x,z-p.group.position.z))){X=x;Z=z}if(!blocked(X,z))x=X;if(!blocked(x,Z))z=Z}
levelStep();lifeStep(dt);districtStep(now);districtLife(dt);railwayStep(dt)
moveHero(dt,hypot(x-fromX,z-fromZ),starting||move<0?PI:-walkTurn);heroStep(dt);mustard.update(dt);placeCamera(dt,now-lastLook<1500);if(starting)startCamera(now)
if(hypot(x-sx,z-sz)>42){sx=x;sz=z;sun.position.set(x+95,181+standY(),z+28);sun.target.position.set(x,standY(),z);R.shadowMap.needsUpdate=true}
if(now-lastUI>100){lastUI=now;if(coreShown)facadeDetail()
let nearest=Infinity,label='Altstadt';for(let [p,n] of roads)for(let [X,Z] of p){let l=hypot(x-X,z-Z);if(l<nearest){nearest=l;label=n}}
if((!inCore(x,z)||x>170||x< -290||z>205||z< -370)&&districtStreet(x,z))label=districtStreet(x,z)
for(let [X,Z,N] of targets)if(hypot(X-x,Z-z)<14)label=N
if(z>73&&z<132&&x>-65&&x<100)label='Klosterplatz'
loc.textContent=label+'  ·  '+(drive?Math.round(Math.abs(v)*3.6)+' km/h':'Zu Fuss')
if(!exploring&&idx<targets.length&&hypot(x-targets[idx][0],z-targets[idx][1])<9)idx++
count.textContent='ALTSTADTTOUR   '+idx+' / '+targets.length;msg.textContent=idx<targets.length?targets[idx][2]+' · '+Math.round(hypot(x-targets[idx][0],z-targets[idx][1]))+' m':'Tour geschafft'
if(exploring){count.textContent='';msg.textContent=label;loc.textContent=drive?Math.round(Math.abs(v)*3.6)+' km/h':'St. Gallen　•　CH'}
help.innerHTML=big.hidden?busHelp()||(drive?'<strong>E</strong>　aussteigen':nearVehicle()?'<strong>E</strong>　einsteigen':''):'';drawMap(map,false);if(!big.hidden)drawMap(big,true)}
if(big.hidden){cityTime+=dt*1000;walk(cityTime);batchCrowd();placeBubbles();shadowTurn(now);R.render(S,C)}}
requestAnimationFrame(frame)
