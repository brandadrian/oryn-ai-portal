// SANGAL ONE · Autoradio: vier erfundene Sender mit eigener Musik, die im Spiel fortlaufend erzeugt wird
const hz=n=>440*2**((n-69)/12)
let radioAt=+(localStorage.getItem('sangal.radio')??1),radioNext=0,radioStep=0,radioLive=null,tune={}
// Melodie als Motiv über acht Takte: A B A C, Töne aus der Leiter, auf schweren Zeiten aus dem Akkord
function newTune(st){let r=Math.random,make=()=>Array.from({length:st.steps},(_,i)=>r()<(i%4==0?st.dense:st.dense*(i%2?.25:.62))?Math.floor(r()*5)-2:null),A=make(),B=make(),c=make();return {bars:[A,B,A,c,A,B,c,A],at:Math.floor(r()*3)+2,walk:0}}
function melody(st,bar,i,chord){let m=tune.bars[bar%8][i%st.steps];if(m===null)return 0
tune.walk=Math.max(-3,Math.min(5,tune.walk+m));let n=st.scale[((tune.at+tune.walk)%st.scale.length+st.scale.length)%st.scale.length]+12*Math.floor((tune.at+tune.walk)/st.scale.length)+st.root
if(i%4==0){let best=n,d=9;for(let c of chord)for(let o=-24;o<=36;o+=12){let q=Math.abs(c+o-n);if(q<d){d=q;best=c+o}}n=best}return n}
const kick=(t,v=.5)=>{tone(radioLive,'sine',130,t,.2,v,{to:44,slide:.12});burst(radioLive,t,.012,v*.2,'lowpass',1800)},snare=(t,v=.2)=>{burst(radioLive,t,.15,v,'bandpass',1900,.6);tone(radioLive,'triangle',210,t,.07,v*.6,{to:140})},hat=(t,v=.06,d=.035)=>burst(radioLive,t,d,v,'highpass',7500)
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
let m=melody(this,bar,i,ch);if(m&&bar%8>1)for(let to of [radioLive,echo2])tone(to,'square',hz(m+12),t,len*2.4,.035,{r:.3,a:.03,lp:1700})}}]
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
