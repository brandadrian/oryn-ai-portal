// SANGAL ONE · Fäuste, Schlagen, Ausweichen, Verhalten der Passanten
let swing=-2000,side=1,contact=true,dodge=-1000,life=100,hurt=-10000,feedback='',until=0
const hud=document.createElement('div')
hud.style.cssText='position:absolute;inset:0;pointer-events:none;text-align:center'
hud.innerHTML='<div id="aim" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:24px Arial;text-shadow:0 1px 4px black"></div><div id="fightlabel" style="position:absolute;top:65%;width:100%;font:bold 16px Arial;text-shadow:0 2px 5px #000"></div>'
document.body.append(hud)
const hands=[]
S.add(C)
for(let s of [-1,1]){
let fist=new T.Group;C.add(fist);hands.push(fist)
function part(X,Y,Z,w,h,d,col){let o=mesh(bodyGeo,mat(null,col),X,Y,Z,fist);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=false;o.renderOrder=20;o.material.depthTest=false;o.material.depthWrite=false;return o}
part(0,-.11,.19,.15,.17,.55,0x23323a).rotation.x=.52
part(0,-.04,.077,.142,.14,.14,0x17191e)
part(0,0,0,.162,.145,.164,0x332d2a)
for(let i=0;i<4;i++)part((i-1.5)*.034,.02,-.055,.05,.107,.073,0x201f20)
part(-s*.059,-.035,-.038,.07,.073,.115,0x423732)
}
function sayFight(t,ms=560){feedback=t;until=cityTime+ms}
function startHit(){if(restaurant)return;
if(drive||!big.hidden||sources.open||cityTime-swing<390||cityTime-dodge<250)return
swing=cityTime;side*=-1;contact=false
}
let downAt=null
R.domElement.onpointerdown=e=>{if(e.button===0)downAt=[e.clientX,e.clientY]}
R.domElement.onpointerup=e=>{if(downAt&&hypot(e.clientX-downAt[0],e.clientY-downAt[1])<6)startHit();downAt=null}
function resetFight(){
life=100;swing=-2000;dodge=-1000;hurt=-10000;until=0;contact=true
for(let p of people){p.state=null;p.wait=0;p.group.rotation.set(0,0,0)}
}
function walk(now,dt){
if(key('KeyF'))startHit()
let cand=null,nearest=contact?1.95:2.16,active=false
for(let p of people){
let {group,limbs,X,Z,U,V,L,offset,speed}=p
p.wait=p.wait||0
if(p.state)p.wait+=dt
let t=((now*.001-p.wait)*speed/L+offset*2)%2,m=t>1?2-t:t,px=X+(U-X)*m,pz=Z+(V-Z)*m,step=t*L*4.8
let bend=0,fall=0,punch=0,heading=atan2(U-X,V-Z)+(t>1?PI:0)
if(p.state){
let dist=hypot(p.x-x,p.z-z),age=now-p.last
heading=atan2(x-p.x,z-p.z)
function advance(tx,tz,speed){
let d=hypot(tx-p.x,tz-p.z),r=Math.min(1,speed*dt/(d||1)),nx=p.x+(tx-p.x)*r,nz=p.z+(tz-p.z)*r
if(!hit(nx,nz)){p.x=nx;p.z=nz}
}
if(p.state==='down'){
fall=Math.min(1,age/370,Math.max(0,(5300-age)/650));heading=p.heading
if(age>5300)p.state='return'
}else if(p.state==='fight'){
if(drive||dist>6||age>6500){p.state='return'}
else{
active=true
if(age<310){bend=.29*sin(PI*age/310);advance(p.x-sin(p.heading),p.z-cos(p.heading),1.18)}
else if(dist>1.18){advance(x,z,1.85);step=now*.009}
else step=0
if(dist<1.69&&age>430){
if(!p.wind)p.wind=now
let q=now-p.wind
punch=Math.max(0,sin(PI*(q-350)/370))*(q<720&&q>=350?1:0)
if(q>=510&&!p.struck){p.struck=true;if(now-dodge>390&&now-hurt>490){life-=15;hurt=now;sayFight('−15  ·  '+Math.max(0,Math.ceil(life))+' LP')}}
if(q>1400){p.wind=0;p.struck=false}
}else{p.wind=0;p.struck=false}
}}
if(p.state==='return'){
heading=atan2(px-p.x,pz-p.z);advance(px,pz,2.4);step=now*.011
if(hypot(px-p.x,pz-p.z)<.2||dist>18)p.state=null
}
px=p.x;pz=p.z
}
let D=hypot(px-x,pz-z)
if(!p.state&&D<1.65){px=x+(px-x)*1.65/(D||.01);pz=z+(pz-z)*1.65/(D||.01);D=1.65}
group.visible=D>.71&&D<55&&!collisions.some(([u,v,k])=>Math.abs(u-px)<k&&Math.abs(v-pz)<k)&&D<60&&D>.23&&hypot(px-cx,pz-cz)>1.8
if(!group.visible)continue
for(let c of group.children)if(c.userData.detail)c.visible=D<16;group.position.set(px,.026*Math.abs(cos(step))+.22*fall,pz);group.rotation.set(-fall*1.53-bend,heading,0,'YXZ')
for(let {hip,knee,arm,s} of limbs){
hip.rotation.x=.42*s*sin(step)-.09;knee.rotation.x=.51*Math.max(0,s*cos(step));arm.rotation.x=-.34*s*sin(step)-.12
if(p.state==='fight')arm.rotation.x=-.74-(s==1?punch*.95:0)
if(fall)arm.rotation.x=-.18
}
if(!drive&&p.state!=='down'&&D<nearest&&((px-x)*sin(a)-(pz-z)*cos(a))>.68*D&&pitch<.55&&pitch>-.99&&!hit((x+px)/2,(z+pz)/2)){cand=p;nearest=D}
}
if(!contact&&now-swing>=135){
contact=true
if(cand&&!drive){
let p=cand,combo=p.state==='fight'&&now-p.last<2500?p.combo+1:1
Object.assign(p,{combo,last:now,state:combo>=3?'down':'fight',x:p.group.position.x,z:p.group.position.z,heading:atan2(x-p.group.position.x,z-p.group.position.z),wind:0,struck:false})
sayFight(combo>=3?'K. O.':combo+' × Treffer')
}}
if(life<=0){x=85;z=88;a=-2.18;pitch=0;resetFight();sayFight('K. O.  ·  Zurück am Klosterplatz',1800)}
if(now-hurt>4300)life=Math.min(100,life+dt*12)
let phase=(now-swing)/350,extend=phase>=0&&phase<1?Math.sin(PI*Math.pow(phase,.72)):0
for(let i=0;i<2;i++){let s=i*2-1,o=hands[i],q=s==side?extend:0;o.visible=!drive&&(active||now-swing<1250);o.position.set(s*(.235-.194*q),-.235+.159*q+.006*sin(now*.005+i),-.44-.4*q);o.rotation.z=-s*(.2+.9*q)}
hud.hidden=drive||!big.hidden||sources.open
hud.style.boxShadow=now-hurt<300?'inset 0 0 110px #b62323aa':'none'
aim.textContent=now-swing<260&&now<until?'×':cand?'·':''
aim.style.color=cand?'#ceff84':'white'
fightlabel.textContent=now<until?feedback:active?'Leertaste ausweichen  ·  '+Math.ceil(life)+' LP':''
}
