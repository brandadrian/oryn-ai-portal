// SANGAL ONE · Autoradio: sechs erfundene Sender mit eigener Musik, die im Spiel fortlaufend erzeugt wird
const hz=n=>440*2**((n-69)/12)
let radioAt=+(localStorage.getItem('sangal.radio')??1),radioNext=0,radioStep=0,radioLive=null,tune={}
// Melodie als Motiv über acht Takte: A B A C, Töne aus der Leiter, auf schweren Zeiten aus dem Akkord
function newTune(st){let r=Math.random,make=()=>Array.from({length:st.steps},(_,i)=>r()<(i%4==0?st.dense:st.dense*(i%2?.25:.62))?Math.floor(r()*5)-2:null),A=make(),B=make(),c=make();return {bars:[A,B,A,c,A,B,c,A],at:Math.floor(r()*3)+2,walk:0}}
function melody(st,bar,i,chord){let m=tune.bars[bar%8][i%st.steps];if(m===null)return 0
tune.walk=Math.max(-3,Math.min(5,tune.walk+m));let n=st.scale[((tune.at+tune.walk)%st.scale.length+st.scale.length)%st.scale.length]+12*Math.floor((tune.at+tune.walk)/st.scale.length)+st.root
if(i%4==0){let best=n,d=9;for(let c of chord)for(let o=-24;o<=36;o+=12){let q=Math.abs(c+o-n);if(q<d){d=q;best=c+o}}n=best}return n}
const kick=(t,v=.5)=>{tone(radioLive,'sine',130,t,.2,v,{to:44,slide:.12});burst(radioLive,t,.012,v*.2,'lowpass',1800)},snare=(t,v=.2)=>{burst(radioLive,t,.15,v,'bandpass',1900,.6);tone(radioLive,'triangle',210,t,.07,v*.6,{to:140})},hat=(t,v=.06,d=.035)=>burst(radioLive,t,d,v,'highpass',7500)
// Fest geschriebene Lieder (Balkan-Blasmusik, Polka): Noten als Text "d5/2 eb5 r/2" = Name, Oktave, /Länge in Sechzehnteln (ohne Angabe 1), r = Pause
const NOTE={c:0,d:2,e:4,f:5,g:7,a:9,b:11}
function score(s){let at=0,o=[];for(let w of s.trim().split(/\s+/)){let [nm,d='1']=w.split('/'),m=/^([a-g])([#b]?)(\d)$/.exec(nm);if(m)o.push([at,NOTE[m[1]]+(m[2]=='#')-(m[2]=='b')+12*(+m[3]+1),+d]);at+=+d}return {o,len:at}}
// Abschnitte nach st.order zu Takten ausrollen: Akkord, Noten, Stimme (T Blech, C Klarinette), Wiederholung
function compile(st){st.bars=[];let seen={};for(let L of st.order.split(' ')){let sc=st.sec[L],rep=seen[L]=(seen[L]??-1)+1,cs=sc.ch.split(' ');cs.forEach((c,k)=>{let tx=(rep&&sc.alt&&sc.alt[k])||sc.m[k],v=tx.startsWith('C:')?'C':'T';st.bars.push({ch:c,n:score(tx.replace(/^[TC]:/,'')).o,v,sec:L,k,rep,last:k==cs.length-1})})}}
const songBar=(st,bar)=>{if(!st.bars)compile(st);return [st.bars[bar%st.bars.length],Math.floor(bar/st.bars.length)]}
const bassOf=pc=>38+((pc-38)%12+12)%12,fifth=r=>r>43?r-5:r+7
// Terz unter der Melodie, die in der Leiter bleibt
const third=(n,st,tr)=>[-3,-4].find(d=>st.pcs.includes(((n+d-tr)%12+12)%12))-0||-4
const tuba=(n,t,d,v=1)=>{tone(radioLive,'sawtooth',hz(n),t,d,.17*v,{lp:560,lpTo:220,a:.01,r:.06});tone(radioLive,'triangle',hz(n),t,d,.22*v,{a:.01,r:.06})}
const stab=(st,c,tr,t,d,v)=>{for(let k of c[1])tone(radioLive,'sawtooth',hz(57+((c[0]+tr+k-57)%12+12)%12),t,d,v,{lp:1900,lpTo:900,a:.008,r:.04,det:k%2?6:-6})}
const crash=(t,v=.07)=>burst(radioLive,t,.7,v,'highpass',5500),roll=(t,v,n=1)=>{snare(t,v);if(n>1)snare(t+.03,v*.7)}
// Hauptstimme: style 0 Klarinette mit Akkordeon, 1 Blech in Terzen
function lead(st,n,t,d,v,style,tr){if(style){tone(radioLive,'sawtooth',hz(n),t,d,v,{lp:3300,lpTo:1700,a:.012,r:.05});tone(radioLive,'sawtooth',hz(n+third(n,st,tr)),t,d,v*.85,{lp:3000,lpTo:1500,a:.014,r:.05})}
else{tone(radioLive,'square',hz(n),t,d,v,{lp:2300,lpTo:1500,a:.01,r:.05});for(let k of [-11,11])tone(radioLive,'sawtooth',hz(n),t,d,v*.3,{lp:2600,a:.015,r:.05,det:k})}}
const STATIONS=[
{name:'Welle Bratwurst',mood:'Sommer-House',bpm:120,vol:1.5,steps:16,dense:.55,root:60,scale:[0,2,4,7,9],chords:[[53,57,60,64],[55,59,62,64],[57,60,64,67],[52,55,60,64]],
play(t,i,bar,ch,len){
if(i%4==0&&bar%8!=7)kick(t,.48);if(i%8==4){snare(t,.13);burst(radioLive,t+.012,.1,.1,'bandpass',1300,.8)}hat(t,i%4==2?.09:.025,i%4==2?.07:.025)
if(i%4==2||i%8==7)tone(radioLive,'sawtooth',hz(ch[0]-12),t,len*1.1,.2,{lp:700,lpTo:180,q:3})
if([0,3,6,10,13].includes(i))for(let n of ch)tone(radioLive,'sawtooth',hz(n+12),t,len*.9,.035,{lp:2600,lpTo:600,det:n%2?7:-7,r:.12})
let m=melody(this,bar,i,ch);if(m&&bar%16>3){tone(radioLive,'square',hz(m+12),t,len*.8,.045,{lp:3200,lpTo:900,r:.1});tone(echo2,'square',hz(m+12),t,len*.6,.03,{lp:1800})}}},
{name:'Stickerei FM',mood:'Lo-Fi zum Cruisen',bpm:76,steps:16,swing:.3,dense:.42,root:60,scale:[0,3,5,7,10],chords:[[56,60,63,67],[55,58,62,65],[53,56,60,63],[58,62,65,68]],
play(t,i,bar,ch,len){
if(i==0||i==7||i==10)kick(t,i?.3:.42);if(i%8==4)snare(t,.13);if(i%2==0)hat(t,.03+Math.random()*.02)
if(i==0||i==6)for(let [k,n] of ch.entries()){let s=t+k*.012,d=len*(i?8:5);tone(radioLive,'sine',hz(n),s,d,.085,{r:.5,a:.01});tone(radioLive,'triangle',hz(n+12),s,d*.5,.022,{r:.3,lp:1800})}
if(i==0||i==10)tone(radioLive,'triangle',hz(ch[0]-24),t,len*(i?4:7),.28,{hold:1,a:.02,lp:500})
let m=melody(this,bar,i,ch);if(m)for(let to of [radioLive,echo2])tone(to,'sine',hz(m+12),t,len*1.5,.06,{r:.35,a:.012,det:-6})
if(Math.random()<.3)burst(radioLive,t+Math.random()*len,.008,.035,'highpass',3500)}},
{name:'Alpstein Takt',mood:'Ländler vom Säntis',bpm:176,vol:2,steps:6,bar:3,dense:.95,root:67,scale:[0,2,4,5,7,9,11],form:[0,0,1,0,2,0,1,0],chords:[[55,59,62],[50,54,57],[48,52,55]],
play(t,i,bar,ch,len){let reed=(n,s,d,v)=>{for(let k of [-9,9])tone(radioLive,'sawtooth',hz(n),s,d,v,{hold:1,lp:2300,a:.02,det:k,r:.05});tone(radioLive,'square',hz(n),s,d,v*.5,{hold:1,lp:1500,a:.02})}
if(i==0){tone(radioLive,'triangle',hz((bar%2?ch[2]-24:ch[0]-12)),t,len*1.7,.3,{r:.15,lp:900});burst(radioLive,t,.03,.05,'lowpass',300)}
else if(i%2==0)for(let n of ch)reed(n+12>70?n:n+12,t,len*.8,.02)
// Melodie in Dreiklängen und Läufen, Schluss auf langem Ton
let end=bar%8==7;if(end&&i>0)return;if(bar%2==1&&i%2)return
let m;if(end)m=ch[0]+24;else if(bar%4<2)m=ch[[0,1,2,1,2,0][(i+bar)%6]]+24+(i==5?12:0);else m=melody(this,bar,i,ch)+12
if(m>12){let d=end?len*4:bar%2?len*1.7:len*.85;reed(m,t,d,.05);if(bar%16>7&&i%2==0)reed(ch.reduce((a,c)=>Math.abs(c+12-m+4)<Math.abs(a-m+4)?c+12:a,ch[0]+12),t,d,.025)}}},
{name:'Nebelmeer Nacht',mood:'Synthesizer und Nebel',bpm:96,vol:1.9,steps:16,dense:.3,root:57,scale:[0,3,5,7,10],chords:[[57,60,64,71],[53,57,60,64],[48,55,60,64],[55,59,62,69]],
play(t,i,bar,ch,len){
if(i%8==0)kick(t,.42);if(i==4||i==12){snare(t,.14);burst(echo2,t,.12,.14,'bandpass',1500,.5)}if(i%2==0)hat(t,.028)
if(i%2==0)tone(radioLive,'sawtooth',hz(ch[0]-24+(i%8==6?12:0)),t,len*1.2,.17,{lp:900,lpTo:220,q:4})
if(i==0)for(let n of ch)for(let k of [-8,8])tone(radioLive,'sawtooth',hz(n),t,len*15,.02,{hold:1,a:.5,r:.7,lp:700,lpTo:1500,det:k})
tone(echo2,'triangle',hz(ch[[0,2,1,3,2,1,3,2][i%8]]+12),t,len*.7,.035,{r:.1})
let m=melody(this,bar,i,ch);if(m&&bar%8>1)for(let to of [radioLive,echo2])tone(to,'square',hz(m+12),t,len*2.4,.035,{r:.3,a:.03,lp:1700})}},
{name:'Olma Orkestar',mood:'Blechgewitter im Siebenachtel',bpm:200,vol:1.25,steps:14,dense:.5,root:62,scale:[0,2,4],chords:[[50]],pcs:[2,3,6,7,9,10,0],order:'A A B B C C',
CH:{d:[2,[0,4,7]],eb:[3,[0,4,7]],gm:[7,[0,3,7]],am:[9,[0,3,7]]},
sec:{
A:{ch:'d d eb d d gm am d',m:['d5/2 d5 eb5 f#5/2 g5/2 a5/3 g5 f#5 eb5','d5/2 eb5 d5 c5/2 d5/2 eb5/2 d5/2 r/2','C:g5 f#5 g5 a5 bb5/2 a5 g5 f#5/2 g5/2 a5/2','C:a5/2 g5 f#5 eb5/2 d5/2 d5/6','d5/2 d5 eb5 f#5/2 g5/2 a5/2 bb5/2 a5/2','bb5/2 a5 g5 a5/2 bb5/2 c6/3 bb5 a5 g5','C:a5 g5 f#5 eb5 d5 eb5 f#5 g5 a5/2 g5/2 f#5/2','C:d5/2 eb5 d5 f#5/2 eb5 d5 d5/4 r/2'],
alt:{1:'d5/2 eb5 d5 c5 d5 eb5 d5 c5/2 d5/2 r/2',3:'C:a5/2 g5 f#5 eb5 d5 eb5 f#5 g5 a5 g5 f#5 d5/2',7:'C:d5 eb5 f#5 g5 a5 g5 f#5 eb5 d5/2 d5/2 d5/2'}},
B:{ch:'gm gm d d gm eb d d',m:['g5/4 bb5/2 a5 g5 c6/6','bb5/2 a5 g5 f#5/2 g5 a5 bb5/2 a5/2 g5/2','C:a5/2 f#5 a5 d6/2 c6/2 bb5/2 a5/2 g5/2','C:f#5/2 g5 a5 bb5/2 a5/2 a5/6','g5 a5 bb5 c6 d6/2 c6 bb5 a5/2 bb5/2 c6/2','bb5/2 g5 bb5 eb6/2 d6/2 c6/2 bb5/2 g5/2','C:a5/2 f#5 g5 a5/2 c6/2 bb5 a5 g5 f#5 g5 a5','C:a5/2 g5 f#5 eb5/2 d5/2 d5/4 r/2'],
alt:{0:'g5/2 g5 a5 bb5/2 a5 g5 c6/2 bb5/2 a5/2',2:'C:a5/2 f#5 a5 d6 c6 bb5 a5 bb5 a5 g5 f#5 g5 a5',6:'C:a5/2 f#5 g5 a5 bb5 c6 d6 c6 bb5 a5 g5 f#5 g5'}},
C:{ch:'d d eb eb d gm am d',m:['C:d5 eb5 f#5 g5 a5 g5 f#5 eb5 d5/2 eb5/2 f#5/2','C:g5 f#5 eb5 d5 eb5 f#5 g5 a5 bb5/2 a5/2 g5/2','bb5/2 bb5 c6 d6/2 c6 bb5 eb6/2 d6/2 c6/2','bb5/2 g5 bb5 g5/2 eb5/2 g5/2 bb5/2 g5/2','C:a5 g5 f#5 eb5 d5 eb5 f#5 a5 d6/2 c6/2 a5/2','C:bb5 a5 g5 a5 bb5 c6 d6 c6 bb5/2 a5/2 g5/2','a5/2 c6 a5 c6/2 a5/2 g5/2 f#5/2 eb5/2','f#5/2 eb5 d5 d5/2 d5/2 d5/4 r/2'],
alt:{0:'C:d5 eb5 f#5 g5 a5 bb5 a5 g5 f#5/2 eb5/2 d5/2',4:'C:a5 g5 f#5 eb5 d5 eb5 f#5 a5 d6 c6 bb5 a5 g5 a5',7:'d5 eb5 d5 c5 d5/2 eb5/2 d5/2 d5/2 d5/2'}}},
play(t,i,bar,ch,len){let [b,p]=songBar(this,bar),tr=[0,0,2][p%3],c=this.CH[b.ch],r=bassOf(c[0]+tr),fill=b.last&&i>=(b.rep?6:8),style=(b.v=='C')==(p%3==1)?1:0
if(i==0||i==8){kick(t,i?.42:.52);tuba(i?fifth(r):r,t,len*3.2)}
if(i==4||i==10||i==12)stab(this,c,tr,t,len*2,.028);if(!fill){if(i==4||i==12)snare(t,.11);if(i==10)snare(t,.08);if(i==2||i==6)snare(t,.035)}
else snare(t,.05+(i-5)*.018)
if(p&&i%2==0)hat(t,.03,.03)
if(i==0&&b.k==0&&!b.rep)crash(t)
for(let [at,n,d] of b.n)if(at==i)lead(this,n+tr,t,d*len*.92,.055,style,tr)}},
{name:'Biberli-Kapelle',mood:'Polka mit Zuckerguss',bpm:126,vol:1.35,steps:8,dense:.5,root:65,scale:[0,2,4],chords:[[53]],pcs:[5,7,9,10,0,2,4,3],order:'I A A B B T T U U A',
CH:{f:[5,[0,4,7]],f7:[5,[0,4,7,10]],c7:[0,[0,4,7,10]],bb:[10,[0,4,7]],dm:[2,[0,3,7]],gm:[7,[0,3,7]],eb:[3,[0,4,7]]},
sec:{
I:{ch:'c7 c7 c7 c7',m:['r/8','g4/2 c5 e5 g5/2 r/2','bb5/2 g5/2 e5/2 c5/2','c5 d5 e5 f5 g5 a5 bb5 c6']},
A:{ch:'f c7 f c7 f bb c7 f',m:['f5/2 a4 c5 f5/2 c5/2','e5/2 c5 bb4 c5/2 e5/2','f5/2 a4 c5 f5/2 a5/2','g4 c5 e5 g5 g5/4','a5/2 f5 a5 c6/2 a5/2','bb5/2 d5 f5 bb5/2 f5/2','a5 g5 f5 e5 d5 e5 f5 g5','c5/2 a4 c5 f5/2 r/2'],
alt:{1:'e5 c5 bb4 c5 e5 g5 e5 c5',3:'g4 c5 e5 g5 bb5 g5 e5 c5',6:'a5 g5 f5 e5 d5 c5 bb4 c5',7:'c5/2 a4 c5 f5/2 f5/2'}},
B:{ch:'f dm gm c7 f dm c7 f',m:['a5/2 a5 g5 f5/2 a5/2','d6/2 c6 bb5 a5/2 f5/2','bb5/2 a5 g5 bb5/2 d6/2','c6/2 bb5 g5 e5/2 c5/2','f5/2 a5 c6 a5/2 f5/2','d5/2 f5 a5 d6/2 a5/2','g5 bb5 g5 e5 c5/2 e5/2','f5/2 a5 g5 f5/4'],
alt:{0:'a5 a5 g5 f5 a5 c6 a5 f5',2:'bb5 a5 g5 bb5 d6 bb5 g5 bb5',7:'f5/2 a5 g5 f5/2 f5/2'}},
T:{ch:'bb bb f7 f7 bb eb f7 bb',m:['d5/2 f5 bb5 d6/2 bb5/2','c6/2 bb5 a5 bb5/2 f5/2','a5/2 c6 a5 f5/2 a5/2','g5/2 a5 g5 f5/4','bb5/2 d6 c6 bb5/2 a5/2','g5/2 bb5 g5 eb5/2 g5/2','a5 bb5 c6 a5 f5/2 a5/2','f5/2 d5 c5 bb4/4'],
alt:{0:'f5/2 d5/2 bb4/2 f5/2',1:'d6/2 c6/2 bb5/2 a5/2',2:'a5/2 c6/2 a5/2 g5/2',3:'bb5/2 a5/2 g5/2 f5/2',4:'f5/3 d5 bb4/2 d5/2',5:'bb4/2 c5/2 d5/2 eb5/2',6:'f5/2 a5/2 c6/2 bb5/2',7:'d6/2 c6/2 bb5/2 bb5/2'}},
U:{ch:'bb gm c7 f7 bb gm f7 bb',m:['bb5/2 bb5 a5 bb5/2 d6/2','d6/2 c6 bb5 g5/2 bb5/2','e5 g5 c6 bb5 g5/2 e5/2','a5/2 c6 a5 f5/4','d6/2 c6 bb5 a5/2 bb5/2','g5/2 bb5 d6 bb5/2 g5/2','a5 bb5 a5 g5 f5/2 a5/2','bb5/2 d5 f5 bb5/4'],
alt:{1:'d6 c6 bb5 a5 g5 a5 bb5 d6',3:'a5/2 c6 a5 f5/2 r/2',7:'bb5/2 d5 f5 bb5/2 bb5/2'}}},
play(t,i,bar,ch,len){let [b,p]=songBar(this,bar),tr=[0,0,2][p%3],c=this.CH[b.ch],r=bassOf(c[0]+tr),fill=b.last&&i>=4||b.sec=='I'&&b.k==0
if(i==0||i==4){kick(t,i?.3:.4);tuba(i?fifth(r):r,t,len*1.8)}
if(i==2||i==6){stab(this,c,tr,t,len*1.3,.03)}
if(fill)snare(t,.05+i*.015);else if(i%4==2)snare(t,.07)
if(i==0&&b.k==0&&(b.sec=='T'||b.sec=='A')&&!b.rep)crash(t)
for(let [at,n,d] of b.n)if(at==i)lead(this,n+tr,t,d*len*.9,.06,p%3==1?1:0,tr)}}]
let echo2=null
// Musik ein kleines Stück vorausplanen; läuft nur im Fahrzeug
function radioTick(still){
let on=ride&&radioAt&&!still,now=audio.currentTime
radioBus.gain.setTargetAtTime(on?.5*loudness('radio'):0,now,on?.15:.08)
if(!on){radioNext=0;if(radioLive){let old=radioLive;radioLive=null;setTimeout(()=>{old.disconnect();old.send.disconnect()},400)}return}
let st=STATIONS[radioAt-1],len=60/st.bpm/(st.bar?2:4)
if(!radioLive){
// Kleiner Lautsprecher: unten und oben etwas beschnitten
let hp=audio.createBiquadFilter(),lp=audio.createBiquadFilter(),loud=st.vol||1,send=gainNode(.55*loud);hp.type='highpass';hp.frequency.value=55;lp.type='lowpass';lp.frequency.value=7800;radioLive=gainNode(loud,hp);hp.connect(lp);lp.connect(radioBus);echo2=send;radioLive.send=send
let wet=audio.createConvolver();wet.buffer=echo.buffer;send.connect(wet);wet.connect(radioBus)
tune=newTune(st);radioStep=0;radioNext=now+.12;burst(radioBus,now,.16,.12,'bandpass',2600,.7)}
if(radioNext<now-.3)radioNext=now+.05
while(radioNext<now+.3){let bar=Math.floor(radioStep/st.steps),i=radioStep%st.steps;if(i==0&&bar%16==0&&bar)tune=newTune(st)
let ch=st.chords[st.form?st.form[bar%8]:bar%4];st.play(radioNext+(st.swing&&i%2?len*st.swing:0),i,bar,ch,len);radioStep++;radioNext+=len}}
function setStation(n){radioAt=n;localStorage.setItem('sangal.radio',n);if(audio&&radioLive){let old=radioLive;radioLive=null;old.gain.setTargetAtTime(0,audio.currentTime,.03);setTimeout(()=>{old.disconnect();old.send.disconnect()},300)}
say(n?'Radio  ·  '+STATIONS[n-1].name+'  ·  '+STATIONS[n-1].mood:'Radio aus')}
if(!(radioAt>=0&&radioAt<=STATIONS.length))radioAt=1
addEventListener('keydown',e=>{if(e.code=='KeyT'&&!e.repeat&&drive&&!archive.open&&big.hidden)setStation((radioAt+1)%(STATIONS.length+1))})
