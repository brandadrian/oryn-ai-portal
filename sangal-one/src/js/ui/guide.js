// SANGAL ONE · Hotspots: Orte und Läden zum Hinspringen
let archive=document.createElement('dialog');archive.id='guide'
archive.innerHTML=`<button id="exitGuide">Schliessen　L</button><small>ST. GALLEN　 /　 SOMMER</small><h2>Hotspots</h2><p>Wähle einen Ort und du stehst davor.</p><nav></nav>`
document.body.append(archive)
let trigger=document.createElement('button');trigger.id='guideTrigger';trigger.textContent=document.documentElement.classList.contains('touch')?'Hotspots':'Hotspots　L';document.body.append(trigger)
function guide(){
if(archive.open){archive.close();return}
if(info.open)return
big.hidden=true;sources.open=false;keys={};archive.showModal()
}
trigger.onclick=guide;exitGuide.onclick=guide
archive.onclose=()=>keys={}
const guideStops=[]
function spot(name,area,X,Z,tx,tz){
let b=document.createElement('button')
b.innerHTML=name+'<small>'+area+'</small>';guideStops.push({name,X,Z,tx,tz})
b.onclick=()=>{archive.close();exploring=true;drive=false;v=0;keys={};jumpTo(X,Z,()=>{a=atan2(tx-x,z-tz);pitch=.108;lastUI=-999})}
archive.querySelector('nav').append(b)}
// Bekannte Orte zuerst: [Name, Gegend, Standort, Blickziel]
for(let p of [['Kathedrale','Stiftsbezirk',...(typeof measured!='undefined'&&measured?[92,98,40,128]:[60,112,81,62])],['Klosterplatz','Stiftsbezirk',85,88,40,120],['Karlstor','Stiftsbezirk',132,98,146,104],['Spisergasse','Erkerhäuser',38,-40,80,-26],['Bärenplatz','Altstadt',-36,-49,-30,-90],['Multergasse','Einkaufsgasse',-114,22,-60,-20],['Marktplatz','Altstadt',-151,-153,-100,-180],['Waaghaus und Bohl','Bohl',-33,-214,20,-212],['Goliathgasse','Nördliche Altstadt',-66,-230,-100,-222],['Blumenbergplatz','Nördliche Altstadt',-245,-203,-200,-222]])spot(...p)
spot('Coop City','Bohl',-7,-200,-5,-191)
spot('Rondelle','Marktplatz',-84,-167,-81,-182)
spot('Läderach','Marktplatz',-65,-178,-56,-179)
spot('Orell Füssli Rösslitor','Marktgasse / Spitalgasse',-53,-121,-45,-122)
spot('Starbucks','Marktgasse',-51,-108,-44,-112)
spot('H&M','Marktgasse',-45,-72,-35,-75)
spot('Blue Tomato','Marktgasse',-40,-54,-32,-58)
spot('Bäckerei Kuhn','Bärenplatz / Spisergasse',-28,-37.9,-24,-43)
spot('ONLY','Marktgasse',-34,-33,-27,-29)
spot('Praliné Scherrer','Marktgasse',-16,26,-21,28)
spot('Dosenbach','Multergasse',-59,-30,-58,-23)
spot('Rituals','Multergasse',-65,-19,-69,-13)
spot('Bucherer','Multergasse',-97,10,-98,17)
spot('Confiserie Roggwiller','Multergasse',-109,15.9,-105,22)
spot('Sprüngli','Multergasse',-124,29,-120,33)
