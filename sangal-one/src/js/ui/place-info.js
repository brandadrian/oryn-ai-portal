// SANGAL ONE · Infotexte: wer bei einem bekannten Ort ankommt, liest kurz, was er sieht
{
const card=document.createElement('article');card.id='placeCard';card.hidden=true;card.setAttribute('role','status');document.body.append(card)
const seen=new Map,RADIUS=38,PAUSE=240,SHOWN=11
let list=[],next=0,hide=0,now=null
fetch('data/2027/place-texts.json').then(r=>r.ok?r.json():[]).then(l=>list=l).catch(()=>{})
card.onclick=()=>{card.hidden=true}
setInterval(()=>{let t=performance.now()/1000
if(!card.hidden&&(t>hide||now&&hypot(now[1]-x,now[2]-z)>RADIUS*2.5))card.hidden=true
if(t<next||!big.hidden||archive.open||info.open||starting||settings.open||drive&&Math.abs(v)>6)return
let best=null,d=RADIUS
for(let p of list){let q=hypot(p[1]-x,p[2]-z);if(q<d&&!(t-(seen.get(p)??-1e9)<PAUSE)){best=p;d=q}}
if(!best)return
seen.set(best,t);now=best;card.innerHTML='<b></b><p></p>';card.firstChild.textContent=best[0];card.lastChild.textContent=best[3];card.hidden=false;hide=t+SHOWN;next=t+SHOWN+4},600)
// Bekannte Orte der ganzen Stadt stehen in der Liste zuoberst: [Name, Gegend, Standort, Blickziel]
let nav=archive.querySelector('nav'),first=nav.firstChild,n=nav.children.length
for(let p of [['Hauptbahnhof','Bahnhofplatz',-488,120,-562,125],['Roter Platz','Bleicheli',-300,262,-301,290],['Mühleggbahn','Talstation',38,254,48,262],['Drei Weieren','Mannenweier',598,406,594,466],['St. Georgen','Dorfzentrum',368,908,392,904],['Stadion','FC St. Gallen, Winkeln',-5320,1890,-5372,1810],['Espenmoos','Altes Stadion',1500,-1475,1455,-1500],['Universität','Rosenberg',-120,-740,-162,-790],['Olma','Messegelände',480,-800,440,-822],['Tonhalle und Theater','Museumstrasse',190,-318,217,-350]])spot(...p)
for(let b of [...nav.children].slice(n))nav.insertBefore(b,first)
}
