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
}
