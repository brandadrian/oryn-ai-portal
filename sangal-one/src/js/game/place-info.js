// SANGAL ONE · Infotexte: wer bei einem bekannten Ort ankommt, liest kurz, was er sieht
{
const card=document.createElement('article');card.id='placeCard';card.hidden=true;card.setAttribute('role','status');document.body.append(card)
const seen=new Map,RADIUS=38,PAUSE=240,SHOWN=11
let list=[],next=0,hide=0,now=null
fetch('data/2027/place-texts.json').then(r=>r.ok?r.json():[]).then(l=>list=l).catch(()=>{})
card.onclick=()=>{card.hidden=true}
setInterval(()=>{let t=performance.now()/1000
if(!card.hidden&&(t>hide||now&&hypot(now[1]-x,now[2]-z)>RADIUS*2.5))card.hidden=true
if(t<next||!big.hidden||archive.open||info.open||drive&&Math.abs(v)>6)return
let best=null,d=RADIUS
for(let p of list){let q=hypot(p[1]-x,p[2]-z);if(q<d&&!(t-(seen.get(p)??-1e9)<PAUSE)){best=p;d=q}}
if(!best)return
seen.set(best,t);now=best;card.innerHTML='<b></b><p></p>';card.firstChild.textContent=best[0];card.lastChild.textContent=best[3];card.hidden=false;hide=t+SHOWN;next=t+SHOWN+4},600)
// Bekannte Orte der ganzen Stadt stehen in der Liste zuoberst: [Name, Gegend, Standort, Blickziel]
let nav=archive.querySelector('nav'),first=nav.firstChild,n=nav.children.length
for(let p of [['Hauptbahnhof','Bahnhofplatz',-505,95,-560,140],['Roter Platz','Bleicheli',-235,205,-270,205],['Mühleggbahn','Talstation',38,254,48,262],['Drei Weieren','Mannenweier',640,395,614,436],['St. Georgen','Dorfzentrum',440,935,408,922],['Stadion','FC St. Gallen, Winkeln',-5290,1795,-5417,1788],['Espenmoos','Altes Stadion',1410,-1440,1498,-1493],['Universität','Rosenberg',-150,-740,-178,-805],['Olma','Messegelände',600,-745,641,-800],['Tonhalle und Theater','Museumstrasse',190,-318,217,-350]])spot(...p)
for(let b of [...nav.children].slice(n))nav.insertBefore(b,first)
}
