// SANGAL ONE · Bratwurst und Senf: zwei Stände. Wer Senf nimmt, wird von einer empörten Oma verfolgt
let mustard=null
{
const round=new T.SphereGeometry(.5,14,10),rod=new T.CylinderGeometry(.5,.5,1,12)
// Stände: [Name, x, z, Richtung der Theke, Richtung der Kundschaft]
const STANDS=[{name:'Metzgerei Rietmann',x:-63,z:-160,a:-1.9},{name:'Metzgerei Schmid',x:-521,z:107,a:0}]
const LINES={
buy:['Bitte schö, e Bratwurscht!','Zum Mitneh, gern gscheh.','En Guete!'],
plain:['So isch recht: ohni Senf!','Kenner! En Guete!'],
warn:['Uiuiui … meinsch das ernscht?','Uf dini Verantwortig, gäll!'],
start:['Halt! Isch das öppe Senf?!','Sapperlott, du hesch Senf gno!','So öppis han i no nie gseh!','Chum sofort zrugg, gäll!','Bratwurscht mit Senf? Spinnsch?!'],
chase:['Schäm di!','Halt, du Senfbueb!','Chum zrugg!','I verwütsch di scho no!','D Bratwurscht isch heilig!','Senf ghört do nöd druf!','Renn nu, i chum noch!','Mini Grossmuetter draiht sich im Grab um!','Das säg i em Metzger!','I bi no guet z Fuess, gäll!','Gib de Senf here!','Nüt isch mit Senf!'],
caught:['So, jetzt häsch e Predigt verdient!','Senf! Uf e St. Galler Bratwurscht!','Versprich mer: nie meh Senf!'],
tired:['Puh … i mag nüme.','Mir isch d Luft usgange.','Wart nu, mir gsehnd üs wieder!','Nögscht Mol ohni Senf, versproche?']}
// Marktwagen mit Grill, Vorderseite +z
function bratwurstStand(k) {
k.add(cube, 0xb3202a, 0, 0.55, 0, 2.4, 0.9, 0.9);
k.add(cube, 0xffffff, 0, 0.85, 0.46, 2.4, 0.16, 0.02);
let wheelX = [-0.8, 0.8];
let wheelZ = [0.46, -0.46];
for (let wi = 0; wi < wheelX.length; wi++) {
for (let wz = 0; wz < wheelZ.length; wz++) {
k.add(slat, 0x2a2a2c, wheelX[wi], 0.18, wheelZ[wz], 0.36, 0.08, 0.36, Math.PI / 2, 0, 0);
}
}
k.add(cube, 0xffffff, 0, 1.03, 0, 2.6, 0.05, 1.1);
let postX = [-1.2, 1.2];
let postZ = [-0.48, 0.48];
for (let pi = 0; pi < postX.length; pi++) {
for (let pz = 0; pz < postZ.length; pz++) {
k.add(slat, 0xd8d8d8, postX[pi], 1.65, postZ[pz], 0.045, 1.2, 0.045);
}
}
for (let ri = 0; ri < 9; ri++) {
let rxPos = -1.24 + ri * 0.31;
let roofColour = ri % 2 === 0 ? 0xb3202a : 0xf4f0e6;
k.add(cube, roofColour, rxPos, 2.34, 0, 0.31, 0.04, 1.7, 0.14, 0, 0);
k.add(cube, roofColour, rxPos, 2.13, 0.86, 0.31, 0.2, 0.02);
}
k.add(cube, 0x55585b, -0.6, 1.12, 0, 1.0, 0.14, 0.7);
k.add(cube, 0x1c1c1e, -0.6, 1.2, 0, 0.94, 0.02, 0.64);
let sausageColours = [0xc98a52, 0xb06f3c, 0xd9a268];
let colX = [-0.22, 0.22];
let rowZ = [-0.21, -0.07, 0.07, 0.21];
let sIndex = 0;
for (let r = 0; r < 4; r++) {
for (let c = 0; c < 2; c++) {
let sCol = sausageColours[sIndex % 3];
let sRy = ((sIndex % 3) - 1) * 0.12;
k.add(slat, sCol, -0.6 + colX[c], 1.23, rowZ[r], 0.034, 0.17, 0.034, 0, sRy, Math.PI / 2);
sIndex++;
}
}
k.add(cube, 0xa9774a, 0.25, 1.07, 0, 0.42, 0.02, 0.3);
let rollX = [-0.13, -0.065, 0, 0.065, 0.13];
let rollZ = [-0.06, 0.06, -0.06, 0.06, 0];
for (let bi = 0; bi < 5; bi++) {
k.add(ball, 0xc98b45, 0.25 + rollX[bi], 1.12, rollZ[bi], 0.11, 0.07, 0.09);
}
k.add(slat, 0xf2c200, 0.72, 1.14, 0.3, 0.07, 0.17, 0.07);
k.add(slat, 0xf2c200, 0.72, 1.255, 0.3, 0.022, 0.06, 0.022);
k.add(cube, 0xffffff, 0.84, 1.08, 0.3, 0.12, 0.05, 0.12);
k.add(cube, 0x23312a, 0.85, 0.45, 0.6, 0.5, 0.7, 0.03, -0.12, 0, 0);
k.add(cube, 0x8a6238, 0.85, 0.45 + 0.35 * 0.993, 0.6 - 0.35 * 0.12, 0.54, 0.04, 0.035, -0.12, 0, 0);
k.add(cube, 0x8a6238, 0.85, 0.45 - 0.35 * 0.993, 0.6 + 0.35 * 0.12, 0.54, 0.04, 0.035, -0.12, 0, 0);
k.add(cube, 0x8a6238, 0.85 - 0.27, 0.45, 0.6, 0.04, 0.74, 0.035, -0.12, 0, 0);
k.add(cube, 0x8a6238, 0.85 + 0.27, 0.45, 0.6, 0.04, 0.74, 0.035, -0.12, 0, 0);
}
// Verfolgung: wütend werden, rennen, aufgeben, heimgehen
function chaseStep(g, player, dt, free, move) {
g.time += dt;
function dist(x1, z1, x2, z2) {
let dx = x2 - x1, dz = z2 - z1;
return Math.sqrt(dx * dx + dz * dz);
}
let d = dist(g.x, g.z, player.x, player.z);
function turnTowards(tx, tz) {
let desired = Math.atan2(tx - g.x, -(tz - g.z));
let diff = desired - g.angle;
while (diff > Math.PI) diff -= 2 * Math.PI;
while (diff < -Math.PI) diff += 2 * Math.PI;
g.angle += diff * Math.min(1, dt * 8);
}
function tryMove(tx, tz, step) {
let dx = tx - g.x, dz = tz - g.z;
let len = Math.sqrt(dx * dx + dz * dz);
if (len === 0 || step <= 0) return;
let useStep = Math.min(step, len);
let ux = dx / len, uz = dz / len;
let offsets = [0, 0.6, -0.6, 1.2, -1.2];
for (let i = 0; i < offsets.length; i++) {
let c = Math.cos(offsets[i]), s = Math.sin(offsets[i]);
let nx = ux * c - uz * s;
let nz = ux * s + uz * c;
let px = g.x + nx * useStep;
let pz = g.z + nz * useStep;
if (free(px, pz)) {
g.x = px;
g.z = pz;
return;
}
}
}
if (g.state === 'start') {
turnTowards(player.x, player.z);
if (g.time >= 1.2) {
g.state = 'chase';
g.time = 0;
}
} else if (g.state === 'chase') {
if (g.trail.length === 0 || dist(g.trail[g.trail.length - 1][0], g.trail[g.trail.length - 1][1], player.x, player.z) > 0.8) {
g.trail.push([player.x, player.z]);
while (g.trail.length > 120) g.trail.shift();
}
let tx, tz;
if (move(g.x, g.z, player.x, player.z)) {
tx = player.x;
tz = player.z;
g.trail = [];
} else {
let found = -1;
for (let i = g.trail.length - 1; i >= 0; i--) {
if (move(g.x, g.z, g.trail[i][0], g.trail[i][1])) {
found = i;
break;
}
}
if (found >= 0) {
g.trail = g.trail.slice(found);
tx = g.trail[0][0];
tz = g.trail[0][1];
} else if (g.trail.length > 0) {
tx = g.trail[0][0];
tz = g.trail[0][1];
} else {
tx = player.x;
tz = player.z;
}
}
turnTowards(tx, tz);
if (d <= 1.3) {
g.speed = 0;
} else if (g.time > 40 || d > 45 || (player.fast && d > 14)) {
g.state = 'tired';
g.time = 0;
g.speed = 0;
} else {
let maxSpeed = d > 12 ? 5.4 : 4.6;
g.speed = Math.min(maxSpeed, g.speed + 3 * dt);
tryMove(tx, tz, g.speed * dt);
}
} else if (g.state === 'tired') {
turnTowards(player.x, player.z);
if (g.time >= 4) {
g.state = 'home';
g.time = 0;
g.trail = [];
}
} else if (g.state === 'home') {
let hd = dist(g.x, g.z, g.home.x, g.home.z);
turnTowards(g.home.x, g.home.z);
if (hd <= 0.6 || g.time > 60) {
g.state = 'done';
g.speed = 0;
} else {
g.speed = 1.3;
tryMove(g.home.x, g.home.z, 1.3 * dt);
}
}
return d;
}

const {parts,body,bend,turnTo,talk}=streetPeople.kit,pickOne=l=>l[Math.floor(Math.random()*l.length)],far=(p,q)=>hypot(p.x-q.x,p.z-q.z)
// Wurst im Bürli und Senfflasche als Netz
const held=new T.Group,stripe=new T.Group;parts().add(round,0xb5733c,0,0,0,.036,.19,.036).add(round,0xc98b45,0,-.055,.012,.075,.085,.07).mesh(held);parts().add(round,0xf2c200,0,.03,.017,.016,.11,.014).mesh(stripe);held.add(stripe);held.rotation.x=1.2;held.position.set(0,-.62,.12)
// Verkäufer und Oma
const seller=look=>body({coat:0xf4f2ec,pants:0x2e3440,skin:0xd9a184,shoe:0x26231f,face:[faces[look],portraitMat],torso(t){t.add(cube,0xb3202a,0,1.07,.168,.3,.52,.014)},head(h){h.add(round,0x4a3528,0,.2,-.02,.222,.13,.235).add(rod,0xb3202a,0,.262,.0,.215,.07,.24)}})
const OLD=(()=>{let geo=faces[0].clone(),{uv,position}=geo.attributes;for(let j=0;j<uv.count;j++)uv.setXY(j,.5+position.getX(j)*.94,.5+position.getY(j)*.98)
return [geo,mat(tex(256,256,(g,f)=>{f(0,0,256,256,'#e8b99b');let line=(w,c,...p)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(...p.slice(2));g.stroke()}
for(let s of [-1,1]){let X=128+s*38;g.fillStyle='#f0a58c66';g.beginPath();g.arc(128+s*52,152,22,0,7);g.fill()
g.fillStyle='#fff';g.beginPath();g.ellipse(X,112,15,10,0,0,7);g.fill();g.fillStyle='#4d6a78';g.beginPath();g.arc(X-s*2,112,7.5,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.arc(X-s*2,112,3.6,0,7);g.fill()
// Zornige Brauen und Lachfalten
line(7,'#c9c4bd',X-s*20,97,X,84,X+s*22,86);line(2,'#b98468',X+s*20,116,X+s*30,114,X+s*33,106);line(2.5,'#b98468',128+s*22,146,128+s*44,160,128+s*38,186)
g.strokeStyle='#7a5a2e';g.lineWidth=4;g.beginPath();g.arc(X,113,21,0,7);g.stroke()}
line(4,'#7a5a2e',112,110,128,104,144,110);for(let y of [52,62])line(2,'#c8967a',90,y,128,y-6,166,y)
g.fillStyle='#b5493f';g.beginPath();g.ellipse(128,188,19,9,0,0,7);g.fill();g.fillStyle='#6d2420';g.beginPath();g.ellipse(128,189,13,5,0,0,7);g.fill()}))]})()
const DRESS=0x6b4f8a,oma=body({coat:DRESS,pants:0x8d6f58,skin:0xe0ab8e,shoe:0x3b2c2a,wide:1.24,face:OLD,
torso(t){t.add(new T.CylinderGeometry(.42,.56,1,18),DRESS,0,.68,0,.46,.56,.4).add(cube,0xf3efe6,0,.84,.19,.3,.42,.02,-.06).add(cube,0xf3efe6,0,1.16,.172,.24,.26,.014)
for(let i=0;i<46;i++){let q=i*2.4,y=.44+(i%12)*.075;t.add(round,[0xf3d4e4,0xf0c14a,0xffffff][i%3],sin(q)*(y<.95?.255-.05*(y-.44):.21),y,cos(q)*(y<.95?.225-.05*(y-.44):.175),.03,.03,.03)}
t.add(rod,0xffffff,0,1.43,0,.22,.035,.2)},
head(h){h.add(round,0xd9d6d1,0,.215,-.012,.236,.15,.25).add(round,0xcfcbc6,0,.14,-.055,.23,.21,.18).add(round,0xe2dfda,0,.3,-.05,.115,.1,.115);for(let s of [-1,1])h.add(round,0xf2e3b2,s*.112,.07,.02,.018,.018,.018)},
fore(a){a.add(rod,0xe0ab8e,0,-.15,0,.088,.22,.1)}})
// Handtasche am rechten Arm, damit droht sie
parts().add(cube,0x5b2f26,0,-.5,.02,.07,.17,.24).add(cube,0xd8b04a,0,-.43,.145,.03,.03,.012).bar(0x5b2f26,[0,-.42,-.07],[0,-.3,.01],.018).bar(0x5b2f26,[0,-.42,.1],[0,-.3,.02],.018).mesh(oma.arms[0].elbow)
const ghost={group:new T.Group,limbs:[]};oma.stand=ghost
// Stände aufstellen
for(let [i,s] of STANDS.entries()){let g=new T.Group,k=parts(),turn=PI-s.a;bratwurstStand(k);k.mesh(g);S.add(g);s.group=g;s.seller=seller(i?2:0)
let sign=mesh(new T.PlaneGeometry(2.1,.26),mat(tex(512,64,(c,f)=>{f(0,0,512,64,'#fbf7ec');c.fillStyle='#8e1a22';c.font='bold 40px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(s.name,256,34)})),0,1.86,.56,g);sign.castShadow=false
let menu=mesh(new T.PlaneGeometry(.44,.62),mat(tex(220,310,(c,f)=>{f(0,0,220,310,'#23312a');c.fillStyle='#f4efdf';c.textAlign='center';c.font='bold 30px Georgia';c.fillText('St. Galler',110,52);c.fillText('Bratwurst',110,88);c.font='22px Georgia';c.fillText('mit Bürli',110,124);c.fillText('Senf?',110,196);c.font='italic 19px Georgia';c.fillText('auf eigene',110,224);c.fillText('Verantwortung',110,248)})),.85,.452,.62,g);menu.rotation.x=-.12;menu.castShadow=false
g.position.set(s.x,ground(s.x,s.z),s.z);g.rotation.y=turn
s.at=(u,w)=>({x:s.x+u*cos(turn)+w*sin(turn),z:s.z-u*sin(turn)+w*cos(turn)})
let block=[-.8,0,.8].map(u=>s.at(u,0));if(inCore(s.x,s.z))for(let p of block)collisions.push([p.x,p.z,.62]);else tileHooks.push((t,phase)=>{if(phase&&t.key==tileKey(s.x,s.z))for(let p of block)t.trunks.push([p.x,p.z,.62])})
let q=s.at(-.2,-.95);Object.assign(s.seller,{x:q.x,z:q.z,yaw:turn});s.seller.group.position.set(q.x,ground(q.x,q.z),q.z);s.seller.group.rotation.y=turn
// Die Oma wartet neben dem Stand, mit Blick auf die Kundschaft
s.home=s.at(2.6,.9);s.front=s.at(0,1.5)}
// Frage am Stand
const ask=document.createElement('div');ask.id='senf';ask.className='choice';ask.hidden=true;ask.setAttribute('role','group');ask.setAttribute('aria-label','Bratwurst mit oder ohne Senf?');ask.innerHTML='<button><kbd>J</kbd>Bratwurst ohni Senf</button><button><kbd>K</kbd>Mit Senf</button>';document.body.append(ask)
;[...ask.children].forEach((b,i)=>{b.tabIndex=-1;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();buy(!!i)})})
addEventListener('keydown',e=>{if(!ask.hidden&&!e.repeat&&(e.code=='KeyJ'||e.code=='KeyK'))buy(e.code=='KeyK')})
let stand=STANDS[0],eating=0,bought=-99,chase=null,stride=0,lineAt=0,near1=0,clock=0
function buy(senf){ask.hidden=true;bought=clock;eating=26;stripe.visible=senf;hero.limbs[0].arm.add(held);held.visible=true
talk(stand.seller,pickOne(senf?LINES.warn:Math.random()<.5?LINES.plain:LINES.buy),2600)
if(playing()){let t=audio.currentTime;burst(sfxBus,t,.35,.05,'highpass',5200);if(senf)burst(sfxBus,t+.25,.22,.11,'bandpass',700,3)}
if(senf&&(!chase||chase.state=='home')){let g=chase||{x:stand.home.x,z:stand.home.z};chase={...g,angle:PI-oma.yaw,state:'start',time:-.9,speed:0,trail:[],home:stand.home};near1=0;lineAt=0}}
const free=(X,Z)=>gapAt(X,Z)>.24&&!hit(X,Z),open=(a,b,c,d)=>{let l=hypot(c-a,d-b);if(l>40)return false;for(let s=.4;s<l;s+=.4)if(!free(a+(c-a)*s/l,b+(d-b)*s/l))return false;return true}
function omaStep(dt){
let g=chase,run=0
if(g){let was=g.state,X=g.x,Z=g.z,d=chaseStep(g,{x,z,fast:!!drive},dt,free,open);run=dt?hypot(g.x-X,g.z-Z)/dt:0
if(was!='chase'&&g.state=='chase')lineAt=0
if(g.state=='start'&&g.time>-.2&&was=='start'&&!lineAt){lineAt=clock+3;talk(oma,pickOne(LINES.start),2400);scold(3)}
if(g.state=='chase'){if(d<1.9)near1+=dt;if(clock>lineAt){lineAt=clock+3.1+Math.random()*1.6;talk(oma,pickOne(near1>1.5?LINES.caught:LINES.chase),2500);scold(d<12?4:2)}
// Erwischt: kurze Standpauke, dann ist der Senf weg
if(near1>7){g.state='tired';g.time=0;g.speed=0;stripe.visible=false}}
if(was!='tired'&&g.state=='tired'){talk(oma,pickOne(near1>7?LINES.caught:LINES.tired),3200);scold(2)}
if(g.state=='done')chase=null
oma.x=g.x;oma.z=g.z;turnTo(oma,PI-g.angle,dt,12)}
else{oma.x=stand.home.x;oma.z=stand.home.z;turnTo(oma,far(oma,{x,z})<9?atan2(x-oma.x,z-oma.z):stand.group.rotation.y-.5,dt,3)}
stride+=run*dt*(run>3?2.3:3);let w=Math.min(1,run/2),angry=g&&g.state!='home'&&g.state!='tired',puff=g&&g.state=='tired'&&near1<7
oma.group.visible=hypot(oma.x-x,oma.z-z)<90;oma.group.position.set(oma.x,ground(oma.x,oma.z)+.03*w*Math.abs(cos(stride)),oma.z)
for(let {hip,knee,s} of oma.legs){hip.rotation.x=(run>3?.75:.42)*w*s*sin(stride)-.08*w;knee.rotation.x=(run>3?1.1:.5)*w*Math.max(0,s*cos(stride))}
// Tasche schwingen, Finger heben, ausser Atem die Hände auf die Knie
let m=clock*9;bend(oma,puff?[[-.75,.1,-.3,0],[-.75,.1,-.3,0],[.35+.08*sin(clock*6),0]]:angry?[[-2.3+.55*sin(m),.25,-.5+.4*sin(m+.7),0],[-.9+.5*sin(stride),.2,-1.5,0],[.05*sin(m),0]]:[[-.25,.12,-1.1,0],[-.3+.3*w*sin(stride),.08,-.9,0],[0,.2*sin(clock*.5)]],dt,10)
oma.group.rotation.x=puff?.28:0
ghost.group.visible=oma.group.visible;ghost.group.position.copy(oma.group.position)}
// Gemurmel als Stimme, bis echte Aufnahmen da sind
function scold(n){if(typeof sayVoice=='function'&&mustard.voice?.(n))return;if(!playing())return;let v=nearness(oma.x,oma.z,45);if(v<.01)return;let t=audio.currentTime;for(let i=0;i<n*2;i++)tone(sfxBus,'sawtooth',270+Math.random()*120,t+i*.13,.07,.07*v,{lp:1500+Math.random()*900,q:5,to:230+Math.random()*90})}
let clockLast=null
function tick(){requestAnimationFrame(tick);if(typeof cityTime=='undefined')return
let dt=clockLast===null?0:Math.max(0,Math.min(.1,(cityTime-clockLast)/1000));clockLast=cityTime;clock+=dt
try{let best=STANDS.reduce((p,q)=>far(p,{x,z})<far(q,{x,z})?p:q);if(best!==stand&&!chase)stand=best
for(let s of STANDS){let on=far(s,{x,z})<220;s.group.visible=on;s.seller.group.visible=far(s,{x,z})<70;if(!on)continue;s.group.position.y=ground(s.x,s.z);if(!s.seller.group.visible)continue;s.seller.group.position.y=ground(s.seller.x,s.seller.z)
// Würste wenden
let w=clock*2.2;bend(s.seller,[[-.95+.1*sin(w),.1,-.45+.18*sin(w*1.3),0],[-.7,.15,-.8,0],[.28,far(s,{x,z})<7?.25*sin(atan2(x-s.x,z-s.z)-s.group.rotation.y):.1*sin(clock*.4)]],dt)}
if(far(stand,{x,z})<400)omaStep(dt);else if(chase)chase=null,oma.group.visible=false
let busy=drive||!big.hidden||starting||archive.open||info.open||settings.open||eating>18||chase&&chase.state!='home';ask.hidden=!(!busy&&hypot(stand.front.x-x,stand.front.z-z)<1.7&&document.getElementById('stutz')?.hidden!==false)
if(eating>0){eating-=dt;if(!drive){let l=hero.limbs[0];if(held.parent!==l.arm)l.arm.add(held);let bite=Math.max(0,sin(eating*1.6)-.4)/.6;l.arm.rotation.x=-1.15-.75*bite;l.arm.rotation.z=-.1-.35*bite}if(eating<=0||drive){held.visible=false;hero.limbs[0].arm.rotation.z=0;if(drive)eating=0}}
}catch(e){console.error(e)}}
requestAnimationFrame(tick)
mustard={stands:STANDS,oma,buy,get chase(){return chase},LINES}
}
