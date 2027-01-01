// SANGAL ONE · Lieferaufträge in der Altstadt und kurze Ortsinfos
// Auftrag: Ware, Abholort [x,z,Name], Ziel [x,z,Name], Lohn in CHF, Text beim Angebot, Text nach der Lieferung
const JOBS=[
['Bratwurst',[-30,-211,'Bohl'],[30,100,'Klosterplatz'],14,'Heiss, hell und in ein Bürli gebettet. Senf? In St. Gallen wird die Bratwurst OHNE Senf gegessen.','Noch warm! Und niemand hat nach Senf gefragt. Gut so.'],
['Bücher',[-56,97,'Gallusstrasse'],[45,-38,'Spisergasse'],13,'Drei Bücher, ein Lesezeichen, null Eselsohren. So soll es bleiben.','Alle Seiten sind noch da, sogar in der richtigen Reihenfolge.'],
['Stickereistoff',[-70,-176,'Marktplatz'],[-72,-13,'Multergasse'],12,'Feine Spitze. Die Löcher gehören so, bitte nicht flicken.','Die Löcher wurden gezählt: Es sind genau so viele wie vorher.'],
['Biber',[95,-21,'Spisergasse'],[10,-207,'Waaghaus'],13,'Lebkuchen mit Mandelfüllung. Das Tier gleichen Namens ist nicht beteiligt.','Der Biber ist ganz angekommen. Respekt, das schafft nicht jede und jeder.'],
['Blumen',[-112,-151,'Marktplatz'],[-22,10,'St. Laurenzen'],11,'Ein Strauss frisch vom Markt. Nicht schütteln, auch nicht vor Freude.','Die Blumen stehen noch. Du hoffentlich auch.'],
['Filzpantoffeln',[-95,-116,'Neugasse'],[-20,112,'Klosterhof'],13,'Für das Parkett der Stiftsbibliothek. Anprobieren verzögert die Lieferung.','Das Parkett bedankt sich leise.'],
['Käse',[-45,-46,'Bärenplatz'],[-60,-262,'Goliathgasse'],12,'Ein kräftiges Stück. Wer dir ausweicht, meint es nicht persönlich.','Man hat dich schon gerochen, bevor du geklopft hast.'],
['Notenblätter',[13,-262,'Katharinengasse'],[-60,31,'Schmiedgasse'],14,'Der Chor wartet. Summen ist erlaubt, Singen auf eigene Gefahr.','Gerade rechtzeitig zum Einsatz. Der Tenor war schon nervös.'],
['Dringende Akten',[10,-207,'Waaghaus'],[90,90,'Regierungsgebäude'],15,'Dringend seit drei Wochen. Jetzt aber wirklich.','Abgegeben, gestempelt, abgelegt. Der Kanton kann weitermachen.'],
['Gipfeli',[-150,54,'Multergasse'],[-112,-151,'Marktplatz'],12,'Zwölf Stück, noch warm. Beim Ziel wird nachgezählt.','Zwölf Gipfeli bestellt, zwölf geliefert. Vorbildlich.'],
['Regenschirm',[126,84,'Karlstor'],[-96,-231,'Metzgergasse'],17,'Liegen geblieben. Weiter Weg, aber die nächste Wolke kommt bestimmt.','Kaum ist der Schirm da, scheint natürlich die Sonne.']
].map(([ware,from,to,pay,text,thanks])=>({ware,from:[...nearestWalkable(from[0],from[1]),from[2]],to:[...nearestWalkable(to[0],to[1]),to[2]],pay,text,thanks}))
const ZONE=3,CREAM=0xffe9b8,LIME=0xb9f25a
const store={get(k){try{return localStorage.getItem('sangal.'+k)}catch{return null}},set(k,v){try{localStorage.setItem('sangal.'+k,v)}catch{}}}
let run=null,lastJob=null,delivered=+store.get('lieferungen')||0,field=null,fieldJob=null,seenX=x,seenZ=z,missionUI=-999,cards=[],cardLeft=0

// Rosette aus St. Galler Spitze für den Ring am Boden
const lace=tex(512,512,g=>{
g.translate(256,256);g.strokeStyle=g.fillStyle='#fff';g.lineWidth=5
let round=(n,r,draw)=>{for(let i=0;i<n;i++){g.save();g.rotate(i*2*PI/n);g.translate(0,-r);draw();g.restore()}},circle=(r,f)=>{g.beginPath();g.arc(0,0,r,0,7);f?g.fill():g.stroke()}
g.globalAlpha=.2;circle(222,1);g.globalAlpha=1
circle(212);circle(150);g.lineWidth=3;circle(203);circle(158)
round(28,224,()=>{g.lineWidth=5;g.beginPath();g.arc(0,0,24,PI,2*PI);g.stroke();circle(7)})
round(14,180,()=>{g.lineWidth=4;g.beginPath();g.ellipse(0,0,11,19,0,0,7);g.stroke();circle(4,1)})
round(14,180,()=>{g.translate(40,0);circle(6,1)})
round(8,82,()=>{g.lineWidth=4;g.beginPath();g.ellipse(0,0,20,50,0,0,7);g.stroke();for(let y of [-26,0,26])circle(5,1)})
round(16,128,()=>circle(6,1));circle(18)})
lace.wrapS=lace.wrapT=T.ClampToEdgeWrapping;lace.center.set(.5,.5)
const glow=tex(4,128,g=>{let k=g.createLinearGradient(0,0,0,128);k.addColorStop(0,'#fff0');k.addColorStop(.6,'#ffffff55');k.addColorStop(1,'#ffffffdd');g.fillStyle=k;g.fillRect(0,0,4,128)})
glow.wrapT=T.ClampToEdgeWrapping
// Lichtsäule mit Spitzenring, der Ring liegt auf dem Gelände
function beacon([X,Z],color,height){
let o=new T.Group,ring=new T.PlaneGeometry(6,6,12,12).rotateX(-PI/2),p=ring.attributes.position,base=ground(X,Z)
for(let i=0;i<p.count;i++)p.setY(i,ground(X+p.getX(i),Z+p.getZ(i))-base+.12)
let m=(map,opacity)=>new T.MeshBasicMaterial({map,color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8})
let beam=new T.Mesh(new T.CylinderGeometry(.85,.85,height,28,1,true).translate(0,height/2,0),m(glow,.5))
o.add(new T.Mesh(ring,m(lace,.95)),beam);o.position.set(X,base,Z);o.userData.beam=beam;S.add(o);return o}
for(let j of JOBS)j.mark=beacon(j.from,CREAM,11)
function removeBeacon(o){S.remove(o);for(let m of o.children){m.geometry.dispose();m.material.dispose()}}

// Fussweg zum Ziel auf dem Raster aus travel.js, in Dezimetern (Diagonalen zählen 7 statt 5)
function walkField([X,Z]){
reachable||=findReachable()
let f=new Uint16Array(COLS*ROWS).fill(65535),lanes=Array.from({length:8},()=>[]),n=Math.round((Z-NORTH)/CELL)*COLS+Math.round((X-WEST)/CELL)
f[n]=0;lanes[0].push(n)
for(let d=0,empty=0;empty<8;d++){let lane=lanes[d&7];if(!lane.length){empty++;continue}empty=0
for(let n of lane)if(f[n]===d)for(let [s,l] of STEPS){let m=n+s;if(reachable[m]&&d+l<f[m]){f[m]=d+l;lanes[(d+l)&7].push(m)}}
lane.length=0}
return f}
const STEPS=[[1,5],[-1,5],[COLS,5],[-COLS,5],[COLS+1,7],[COLS-1,7],[1-COLS,7],[-1-COLS,7]]
function walkCell(f,X,Z){let I=Math.round((X-WEST)/CELL),J=Math.round((Z-NORTH)/CELL),best=-1
for(let j=Math.max(0,J-3);j<=Math.min(ROWS-1,J+3);j++)for(let i=Math.max(0,I-3);i<=Math.min(COLS-1,I+3);i++){let n=j*COLS+i;if(f[n]<65535&&(best<0||f[n]+10*hypot(i-I,j-J)<f[best]+10*hypot(best%COLS-I,Math.floor(best/COLS)-J)))best=n}
return best}
// Zeit: reicht zu Fuss mit etwas Sprinten (Gehen 3,6 m/s, Sprint 7 m/s)
function plan(j){if(fieldJob!==j){field=walkField(j.to);fieldJob=j}
if(!j.time){let n=walkCell(field,...j.from);j.way=n<0?hypot(j.to[0]-j.from[0],j.to[1]-j.from[1])*1.4:field[n]/10;j.time=Math.ceil((j.way/4.5+15)/5)*5}
return j}
// Restweg und Richtung: zum fernsten Punkt des Fusswegs, den man geradeaus erreicht, statt durch die Häuser
function course([X,Z]){
let d=hypot(X-x,Z-z),n=d>6?walkCell(field,x,z):-1
if(n<0)return [d,atan2(X-x,z-Z)]
let l=field[n]/10,I=n%COLS,J=Math.floor(n/COLS),aim=n
let free=m=>{let u=m%COLS-I,w=Math.floor(m/COLS)-J,k=Math.max(Math.abs(u),Math.abs(w));for(let i=1;i<k;i++)if(!reachable[Math.round(J+w*i/k)*COLS+Math.round(I+u*i/k)])return false;return true}
for(let i=0;i<90&&field[n];i++){let m=n;for(let [s] of STEPS)if(field[n+s]<field[m])m=n+s;n=m;if(i<4||free(n))aim=n}
return [Math.max(d,l),atan2(aim%COLS*CELL+WEST-x,z-(Math.floor(aim/COLS)*CELL+NORTH))]}

// Anzeige oben, Angebot und Karte
let missionBox=document.createElement('div');missionBox.id='missions'
missionBox.innerHTML=`<div id=jobBar hidden><svg viewBox="-12 -12 24 24"><path d="M0-10 7 8 0 4-7 8Z"/></svg><div><b></b><span></span></div><button aria-label="Auftrag abbrechen">✕<kbd>C</kbd></button></div><div id=jobCard role=status hidden><button aria-label=Schliessen>✕</button><small></small><h3></h3><p></p><p class=note></p><p class=sum></p></div><div id=jobOffer hidden><small></small><h3></h3><p></p><strong></strong></div>`
document.body.append(missionBox)
const [jobBar,jobCard,jobOffer]=missionBox.children,part=(box,sel,text)=>{let o=box.querySelector(sel);if(o.textContent!==text)o.textContent=text;return o}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
for(let b of missionBox.querySelectorAll('button')){b.tabIndex=-1;b.onpointerdown=e=>e.preventDefault()}
jobBar.querySelector('button').onclick=()=>cancelJob()
jobCard.querySelector('button').onclick=()=>closeCard()
function card(c){cards.push(c);if(cards.length===1)openCard()}
function openCard(){let c=cards[0];jobCard.hidden=!c;if(!c)return
cardLeft=c.secs||8;part(jobCard,'small',c.top);part(jobCard,'h3',c.title);part(jobCard,'p',c.text);part(jobCard,'.note',c.note||'');part(jobCard,'.sum',c.sum||'')}
function closeCard(){cards.shift();openCard()}

// Angebot an dieser Stelle; Ladentür und Auto gehen vor, wenn sie näher sind. Erst die Ergebniskarte lesen lassen
function missionOffer(){
if(run||restaurant||cards[0]&&!cards[0].place||drive&&Math.abs(v)>3)return null
let j=null,d=ZONE;for(let k of JOBS){let l=hypot(x-k.from[0],z-k.from[1]);if(k!==lastJob&&l<d){d=l;j=k}}
if(!j||drive)return j
// nearVehicle und rectDistance kommen aus vehicles.js, sobald es mehrere Fahrzeuge gibt
let shop=nearShop(),ve=typeof nearVehicle=='function'&&nearVehicle(),car=ve?rectDistance(ve,x,z):typeof nearVehicle=='function'?Infinity:hypot(x-cx,z-cz)
return shop&&hypot(x-shop.X,z-shop.Z)<d||car<6&&car<d?null:j}
function acceptJob(j){
plan(j);exploring=true;cards=[];openCard()
run={job:j,left:j.time,mark:beacon(j.to,LIME,38)};missionUI=-999}
function endJob(){removeBeacon(run.mark);run=null;missionUI=-999}
function cancelJob(jumped){
if(!run)return
let {ware}=run.job;endJob()
card(jumped?{top:'AUFTRAG ZURÜCKGEGEBEN',title:'Gesprungen statt gelaufen',text:ware+' und Kartensprünge vertragen sich nicht. Kein Problem: Es kostet nichts, der Auftrag liegt wieder am Abholort.'}
:{top:'AUFTRAG ABGEBROCHEN',title:'Alles gut',text:'Es kostet nichts. Der Auftrag liegt wieder am Abholort.',secs:5})}
function finishJob(){
let j=run.job,bonus=Math.min(5,Math.round(run.left/j.time*8))
cash+=j.pay+bonus;delivered++;store.set('lieferungen',delivered);lastJob=j;endJob()
card({top:'GELIEFERT　·　'+j.to[2].toUpperCase(),title:'+'+(j.pay+bonus)+' CHF',text:j.thanks,note:'Lohn '+j.pay+' CHF'+(bonus?'  ·  Zeitbonus '+bonus+' CHF':''),sum:'Kasse '+cash+' CHF　·　'+delivered+(delivered===1?' Lieferung':' Lieferungen')})}
function failJob(){
let {ware}=run.job;endJob()
card({top:'ZU SPÄT',title:'Knapp daneben',text:ware+': Die Zeit ist um. Es kostet nichts, und der Auftrag wartet wieder am Abholort.'})}
// Aus input.js: true, wenn die Taste hier verbraucht wurde
function missionKey(e){
if(e.code==='KeyC'&&(run||cards.length)){run?cancelJob():closeCard();return true}
if(e.code!=='KeyE'||!big.hidden||sources.open)return false
let j=missionOffer();if(!j)return false
acceptJob(j);return true}

// Aus loop.js in jedem Bild; dt ist 0, solange das Spiel steht (Karte, Lokal, Bildnachweise)
function missionTick(dt){
let jumped=hypot(x-seenX,z-seenZ)>8;seenX=x;seenZ=z
if(jumped)cancelJob(true)
missionBox.hidden=!!restaurant
if(restaurant)return
if(run&&dt){run.left-=dt
if(hypot(x-run.job.to[0],z-run.job.to[1])<(drive?ZONE+1.5:ZONE))finishJob();else if(run.left<=0)failJob()}
if(cards.length&&dt&&(cardLeft-=dt)<=0)closeCard()
lace.rotation=cityTime*.00012
// Sanftes Atmen; aus der Nähe tritt die Säule zurück, damit sie nicht im Bild steht
let pulse=(o,d)=>o.userData.beam.material.opacity=(.46+.08*sin(cityTime*.0016))*Math.min(1,Math.max(.25,(d-3)/9))
for(let j of JOBS){let d=hypot(x-j.from[0],z-j.from[1]);j.mark.visible=!run&&j!==lastJob&&d<170;pulse(j.mark,d)}
if(run)pulse(run.mark,hypot(x-run.job.to[0],z-run.job.to[1]))
visitPlace(dt)
let now=performance.now();if(now-missionUI<100)return
missionUI=now
let offer=big.hidden&&!sources.open?missionOffer():null,target=null,way=0,turn=0
if(run){target=run.job;[way,turn]=course(target.to)}
else for(let j of JOBS){let l=hypot(x-j.from[0],z-j.from[1]);if(j!==lastJob&&(!target||l<way)){target=j;way=l;turn=atan2(j.from[0]-x,z-j.from[1])}}
jobBar.hidden=!!offer||!big.hidden||!run&&cards.length>0
jobBar.classList.toggle('run',!!run);jobBar.classList.toggle('late',!!run&&run.left<15)
jobBar.querySelector('svg').style.transform=`rotate(${turn-a-carLook}rad)`
part(jobBar,'b',run?target.ware+' → '+target.to[2]:'Auftrag: '+target.ware)
part(jobBar,'span',Math.round(way)+' m'+(run?'　·　'+mmss(run.left):''))
jobOffer.hidden=!offer;jobCard.hidden=!cards.length||!!offer
if(offer){plan(offer)
part(jobOffer,'small','LIEFERUNG　·　'+Math.round(offer.way)+' M');part(jobOffer,'h3',offer.ware+' → '+offer.to[2]);part(jobOffer,'p',offer.text)
part(jobOffer,'strong','E  Annehmen  ·  '+offer.pay+' CHF  ·  '+mmss(offer.time))}}

// Aus drawMap in player.js: Abholorte und Ziel, auf der kleinen Karte am Rand festgehalten
function missionMarks(g,large){
let mark=([X,Z],color,r,edge)=>{let d=hypot(X-x,Z-z);if(!large&&d>62&&!edge)return
let s=large?1:Math.min(1,60/(d||1));g.beginPath();g.arc(x+(X-x)*s,z+(Z-z)*s,r,0,7);g.fillStyle='#101b20';g.fill();g.lineWidth=3;g.strokeStyle=color;g.stroke();g.beginPath();g.arc(x+(X-x)*s,z+(Z-z)*s,r*.36,0,7);g.fillStyle=color;g.fill()}
g.save();g.shadowBlur=0
if(run){mark(run.job.to,'#b9f25a',large?9:8,true)
if(large){g.font='bold 15px Arial';g.fillStyle='#b9f25a';g.shadowBlur=4;g.shadowColor='black';let right=run.job.to[0]>40;g.textAlign=right?'right':'left';g.fillText(run.job.ware+' hierher',run.job.to[0]+(right?-15:15),run.job.to[1]+20)}}
else{let near=null,l=Infinity;for(let j of JOBS){let d=hypot(j.from[0]-x,j.from[1]-z);if(j!==lastJob&&d<l){l=d;near=j}}
for(let j of JOBS)if(j!==lastJob)mark(j.from,'#ffe9b8',5,j===near)}
if(large){g.font='bold 13px Arial';g.fillStyle=run?'#b9f25a':'#ffe9b8';g.shadowBlur=4;g.shadowColor='black';g.textAlign='left';g.fillText(run?'Ein Kartensprung gibt den laufenden Auftrag zurück':'◉  Lieferaufträge zum Abholen',-275,212)}
g.restore()}

// Ortsinfos beim ersten Besuch: [Kennung, Name, Punkte, Umkreis, belegt, im Spiel angenähert]
const PLACES=[
['kathedrale','Kathedrale',[[31,119]],13,'Die barocke Stiftskirche entstand ab 1755. Mit dem Stiftsbezirk gehört sie seit 1983 zum UNESCO-Welterbe, ihre beiden Türme sind 68 Meter hoch.','Fassade und Fenster sind vereinfacht, innen war das Spiel noch nie.'],
['klosterplatz','Klosterplatz',[[5,98],[-35,105],[75,92]],26,'Der Platz ist das Herz des Stiftsbezirks. Am Anfang stand die Einsiedelei des Mönchs Gallus im frühen 7. Jahrhundert.','Wege und Wiese folgen echten Kartendaten, die Gebäude ringsum sind vereinfacht.'],
['waaghaus','Waaghaus',[[10,-205]],13,'Gebaut 1584 und 1585 als Kaufhaus mit Stadtwaage. Heute tagt hier das Stadtparlament.','Der Treppengiebel ist nachempfunden, die offene Halle im Erdgeschoss fehlt.'],
['laurenzen','St. Laurenzen',[[-20,8]],13,'Die evangelisch-reformierte Stadtkirche stammt aus dem Mittelalter. Ihr neugotisches Aussehen erhielt sie im 19. Jahrhundert.','Turm und Fenster sind vereinfacht dargestellt.'],
['bohl','Bohl',[[-35,-212]],20,'Der Bohl verbindet den Marktplatz mit dem Waaghaus. Dahinter stand bis ins 19. Jahrhundert das Brühltor, ein Tor der Stadtmauer.','Ladenfronten und Platzmöbel sind frei gestaltet.'],
['marktplatz','Marktplatz',[[-125,-150]],30,'Hier stand seit dem 16. Jahrhundert das alte Rathaus, bis es 1877 verschwand. Platz für den Markt gibt es seither umso mehr.','Stände und Ware sind erfunden, der Platz liegt am echten Ort.'],
['spisergasse','Spisergasse',[[20,-42],[45,-38],[95,-22]],11,'Mit der Multergasse und der Marktgasse bildet sie das Gassenkreuz der Altstadt. Achte auf die Erker: In der Innenstadt gibt es rund 30 davon.','Die Fassaden sind nachgebaut und nicht in jedem Detail genau.'],
['multergasse','Multergasse',[[-72,-13],[-97,10],[-126,34],[-150,54]],10,'Eine Einkaufsgasse für Fussgängerinnen und Fussgänger. Sie führt vom Bärenplatz nach Westen zum Oberen Graben.','Die Läden zeigen eine Auswahl, Schaufenster und Farben sind frei gestaltet.']]
let known=new Set((store.get('orte')||'').split(',').filter(k=>PLACES.some(p=>p[0]===k))),stay=0
function visitPlace(dt){
if(run||cards.length||!dt||known.size===PLACES.length||cityTime<3000)return
let here=PLACES.find(([k,,pts,r])=>!known.has(k)&&pts.some(([X,Z])=>hypot(x-X,z-Z)<r))
stay=here?stay+dt:0;if(stay<1.2||missionOffer())return
stay=0;known.add(here[0]);store.set('orte',[...known].join())
card({top:'ORT ENTDECKT　·　'+known.size+' / '+PLACES.length,title:here[1],text:here[4],note:'Im Spiel: '+here[5],secs:16,place:true})}
