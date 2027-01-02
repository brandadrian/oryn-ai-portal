// SANGAL ONE · Klang: Motor, Hupe, Stadt, Schritte und Glocken, alles mit WebAudio erzeugt (keine Tondateien)
// Lautstärke 0 bis 100, 70 ist normal laut
const volume={all:70,sfx:70,radio:70}
try{Object.assign(volume,JSON.parse(localStorage.getItem('sangal.laut')||'{}'))}catch{}
const loudness=k=>(volume[k]/70)**1.6
function setVolume(k,n){volume[k]=n;localStorage.setItem('sangal.laut',JSON.stringify(volume));if(audio){let t=audio.currentTime;master.gain.setTargetAtTime(masterBase*loudness('all'),t,.05);sfxBus.gain.setTargetAtTime(loudness('sfx'),t,.05)}}
const phone=document.documentElement.classList.contains('touch')
const masterBase=phone?1.5:.8
let audio=null,soundOn=localStorage.getItem('sangal.ton')!=='aus',master,sfxBus,radioBus,echo,hiss,engine=null,others=null,bellNext=0,birdNext=0,stepMark=0
const soundButton=document.createElement('button');soundButton.id='soundTrigger';document.body.append(soundButton)
function soundLabel(){soundButton.textContent=(soundOn?'Ton an':'Ton aus')+(document.documentElement.classList.contains('touch')?'':'　N')}soundLabel()
// Erst nach einer Eingabe starten, wie es die Browser verlangen
function startAudio(){
if(!soundOn)return
if(audio){if(audio.state!='running'&&!document.hidden)audio.resume();return}
let A=window.AudioContext||window.webkitAudioContext;if(!A)return
// iPhone: als Medienton abspielen, sonst bleibt das Spiel bei umgelegtem Stummschalter still
if(navigator.audioSession)navigator.audioSession.type='playback'
audio=new A;audio.resume();master=audio.createGain();let limit=audio.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=6;master.gain.value=masterBase*loudness('all');master.connect(limit);limit.connect(audio.destination)
sfxBus=gainNode(loudness('sfx'),master);radioBus=gainNode(0,master)
// Zwei Sekunden Rauschen und ein Hall aus abklingendem Rauschen
let n=audio.sampleRate*2,soft=0;hiss=audio.createBuffer(1,n,audio.sampleRate);let h=hiss.getChannelData(0);for(let i=0;i<n;i++)h[i]=Math.random()*2-1
let tail=audio.createBuffer(2,audio.sampleRate*1.8|0,audio.sampleRate);for(let c=0;c<2;c++){let d=tail.getChannelData(c);for(let i=0;i<d.length;i++){soft+=(Math.random()*2-1-soft)*.35;d[i]=soft*(1-i/d.length)**2.6}}
echo=audio.createConvolver();echo.buffer=tail;echo.connect(master)
engine=engineVoice();others=engineVoice()
// Stadtrauschen: tief gefiltertes Rauschen, langsam auf- und abschwellend. Bewusst kaum hörbar, lautes Rauschen stört
let city=noiseLoop('lowpass',phone?480:300,.5),air=noiseLoop('bandpass',900,.4),lfo=audio.createOscillator(),depth=gainNode(.005);city.g.gain.value=.02;air.g.gain.value=.002;lfo.frequency.value=.07;lfo.connect(depth);depth.connect(city.g.gain);lfo.start()
tyreHum=noiseLoop('bandpass',1150,5);tyreHum.g.gain.value=0;roadHum=noiseLoop('lowpass',500,.3);roadHum.g.gain.value=0}
let tyreHum=null,roadHum=null
function gainNode(v,to){let g=audio.createGain();g.gain.value=v;if(to)g.connect(to);return g}
function noiseLoop(type,f,q,to=sfxBus){let s=audio.createBufferSource(),b=audio.createBiquadFilter(),g=gainNode(0,to);s.buffer=hiss;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b);b.connect(g);s.start(0,Math.random()*2);return {s,b,g}}
// Motor: Sägezahn und Rechteck eine Oktave tiefer durch einen Tiefpass, dazu Rütteln im Leerlauf
function engineVoice(){let g=gainNode(0,sfxBus),b=audio.createBiquadFilter(),o=audio.createOscillator(),u=audio.createOscillator(),k=gainNode(.5,b),w=gainNode(.42,b),trem=audio.createOscillator(),td=gainNode(.0,g.gain)
b.type='lowpass';b.Q.value=1.2;b.connect(g);o.type='sawtooth';u.type='square';o.connect(k);u.connect(w);trem.connect(td);for(let q of [o,u,trem])q.start();return {g,b,o,u,trem,td}}
function setEngine(e,t,speed,push,vol){let at=audio.currentTime,s=Math.abs(speed),gears=t.key=='bus'?4:5,r=s/t.top*gears,gear=Math.min(gears-1,Math.floor(r)),f=Math.min(1.1,r-gear),rev=s<.3?0:.25+f*.55+gear*.05
let hz=(38+rev*78)*(.55+t.tone*.5)
e.o.frequency.setTargetAtTime(hz*2,at,.06);e.u.frequency.setTargetAtTime(hz,at,.06);e.b.frequency.setTargetAtTime((190+rev*620+push*260)*(phone?2.2:1),at,.08);e.g.gain.setTargetAtTime(vol*(.045+rev*.05+push*.03),at,.08);e.trem.frequency.setTargetAtTime(hz/3,at,.1);e.td.gain.setTargetAtTime(vol*.014,at,.1)}
function hush(e){if(e){e.g.gain.setTargetAtTime(0,audio.currentTime,.08);e.td.gain.setTargetAtTime(0,audio.currentTime,.05)}}
// Einzelner Ton mit Hüllkurve, auch für die Musik
function tone(to,type,f,at,dur,vol,o={}){let s=audio.createOscillator(),g=audio.createGain(),end=at+dur+(o.r||.06);s.type=type;s.frequency.setValueAtTime(f,at);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,at+(o.slide||dur));if(o.det)s.detune.value=o.det
g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+(o.a||.006));if(o.hold)g.gain.setValueAtTime(vol,at+Math.max(o.a||.006,dur));g.gain.exponentialRampToValueAtTime(.0004,end);g.gain.linearRampToValueAtTime(0,end+.01)
if(o.lp){let b=audio.createBiquadFilter();b.type='lowpass';b.Q.value=o.q||.8;b.frequency.setValueAtTime(o.lp,at);if(o.lpTo)b.frequency.exponentialRampToValueAtTime(o.lpTo,at+dur);s.connect(b);b.connect(g)}else s.connect(g)
g.connect(to);s.start(at);s.stop(end+.02)}
function burst(to,at,dur,vol,type,f,q=.8){let s=audio.createBufferSource(),b=audio.createBiquadFilter(),g=audio.createGain();s.buffer=hiss;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0004,at+dur);s.connect(b);b.connect(g);g.connect(to);s.start(at,Math.random()*1.8,dur+.02)}
const playing=()=>audio&&soundOn&&audio.state=='running'
function nearness(X,Z,range){return Math.max(0,1-hypot(X-x,Z-z)/range)**2}
function sfxHorn(ve){if(!playing())return;if(ve.type.standing)return rentalScooters.ring();let own=ve===ride,vol=own?.16:.13*nearness(ve.x,ve.z,70),t=audio.currentTime,d=own?.42:.3,k=ve.type.key,f=k=='bus'?[185,233]:k=='van'?[311,392]:k=='klein'?[466,587]:[392,494];if(vol<.004)return
for(let q of f){tone(sfxBus,'sawtooth',q,t,d,vol*.5,{hold:1,lp:2100,a:.015});tone(sfxBus,'square',q,t,d,vol*.28,{hold:1,lp:1500,a:.015})}}
function sfxDoor(){if(!playing())return;let t=audio.currentTime;burst(sfxBus,t,.12,.3,'lowpass',420);tone(sfxBus,'sine',110,t,.1,.25,{to:55});burst(sfxBus,t+.03,.05,.08,'highpass',2500)}
let bumpLast=0
function sfxBump(s){let now=performance.now();if(!playing()||now-bumpLast<350)return;bumpLast=now;let t=audio.currentTime,w=Math.min(1,s/12);burst(sfxBus,t,.18,.2+.4*w,'lowpass',500);tone(sfxBus,'sine',95,t,.14,.3*w+.1,{to:42})}
// Kirchenglocke: unharmonische Teiltöne mit langem Ausklang
function bell(f,at,vol){for(let [r,w,d] of [[.5,.5,5],[1,.55,3.6],[1.19,.4,2.8],[1.5,.25,2.2],[2,.42,2],[2.66,.16,1.1],[3.01,.12,.8]]){tone(sfxBus,'sine',f*r,at,.02,vol*w,{r:d,a:.004});}burst(sfxBus,at,.04,vol*.25,'bandpass',f*5,2)}
function chirp(){let t=audio.currentTime,f=2600+Math.random()*1700,n=2+Math.floor(Math.random()*5),w=.006+Math.random()*.01;for(let i=0;i<n;i++)tone(sfxBus,'sine',f*(1+Math.random()*.12),t+i*.11,.05,w,{to:f*(.75+Math.random()*.5),r:.03})}
// Zehnmal je Sekunde die Klänge dem Spiel anpassen
function soundTick(){
if(!audio)return
let still=archive.open||starting||settings.open||!big.hidden,at=audio.currentTime
if(audio.state!='running')return
let quiet=!!ride?.type.standing;rentalScooters.hum(quiet&&!still)
if(ride&&!still&&!quiet)setEngine(engine,ride.type,v,key('KeyW','ArrowUp','KeyS','ArrowDown')?1:0,1);else hush(engine)
tyreHum.g.gain.setTargetAtTime(ride&&!still?Math.min(.06,Math.max(0,Math.abs(slide)-1.6)*.03):0,at,.06);roadHum.g.gain.setTargetAtTime(ride&&!still?Math.min(.03,Math.abs(v)*.002):0,at,.1)
// Das nächste fremde Fahrzeug leise mitbrummen lassen
let best=null,loud=0;if(!still)for(let ve of fleet)if(ve.ai&&!ve.rail){let l=nearness(ve.x,ve.z,55);if(l>loud){loud=l;best=ve}}
if(best)setEngine(others,best.type,best.v*1.3,0,loud*(ride?.4:.85));else hush(others)
// Schritte im Takt der Beine
if(!ride&&!still&&!hop&&swingLeg>.2){let m=Math.floor(stride/PI);if(m!==stepMark){stepMark=m;burst(sfxBus,at,.06,.05+swingLeg*.05,'bandpass',500+Math.random()*350,1.1);burst(sfxBus,at+.02,.03,.018,'highpass',2400)}}
// Glocken im Stiftsbezirk, Vögel am Tag
let far=hypot(x-66,z-112);if(far<175&&at>bellNext&&!still){let vol=.17*(1-far/190)**1.5+.012,n=6+Math.floor(Math.random()*5),low=Math.random()<.5;for(let i=0;i<n;i++)bell(low?[147,175][i%2]:[175,220,147][i%3],at+.4+i*(low?1.5:1.05),vol*(.8+Math.random()*.2));bellNext=at+n*1.5+40+Math.random()*35}
if(at>birdNext&&!still){birdNext=at+2+Math.random()*9;chirp()}
if(typeof radioTick==='function')radioTick(still||quiet)}
setInterval(soundTick,70)
function setSound(on){soundOn=on;localStorage.setItem('sangal.ton',on?'an':'aus');soundLabel();if(on)startAudio();if(audio)on?audio.resume():audio.suspend()}
soundButton.onclick=()=>{setSound(!soundOn);say(soundOn?'Ton an':'Ton aus');soundButton.blur()}
for(let e of ['pointerdown','pointerup','touchend','click','keydown'])addEventListener(e,startAudio,true)
addEventListener('keydown',e=>{if(e.code=='KeyN'&&!e.repeat)soundButton.onclick()})
document.addEventListener('visibilitychange',()=>{if(audio)document.hidden||!soundOn?audio.suspend():audio.resume().catch(()=>{})})
