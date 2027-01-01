// SANGAL ONE · Geschäfte-Guide und Ziele
let archive=document.createElement('dialog');archive.id='guide'
archive.innerHTML=`<button id="exitGuide">Schliessen　L</button><small>ST. GALLEN　 /　 SOMMER</small><h2>Unterwegs in der Altstadt</h2><p>Wähle ein Ziel. Du startest auf der Strasse vor dem Geschäft.</p><nav></nav>`
document.body.append(archive)
let trigger=document.createElement('button');trigger.id='guideTrigger';trigger.textContent='Geschäfte　L';document.body.append(trigger)
function guide(){
if(archive.open){archive.close();return}
if(restaurant)return
big.hidden=true;sources.open=false;keys={};archive.showModal()
}
trigger.onclick=guide;exitGuide.onclick=guide
archive.onclose=()=>keys={}
const guideStops=[]
function stopShop(name,area,X,Z,tx,tz){
let b=document.createElement('button')
b.innerHTML=name+'<small>'+area+'</small>';guideStops.push({name,X,Z,tx,tz})
b.onclick=()=>{archive.close();exploring=true;drive=false;v=0;keys={};x=X;z=Z;a=atan2(tx-x,z-tz);pitch=.108;lastUI=-999;contact=true;swing=-2000}
archive.querySelector('nav').append(b)}
stopShop('McDonald’s','Bohl · Eintreten mit E',-6,-222.9,-6,-228)
stopShop('Coop City','Bohl',-7,-200,-5,-191)
stopShop('Stadt Kebap','Marktplatz · Eintreten mit E',-146.66,-130.87,-144.5,-128.14)
stopShop('Rondelle','Marktplatz',-84,-167,-81,-182)
stopShop('Läderach','Marktplatz',-65,-178,-56,-179)
stopShop('Orell Füssli Rösslitor','Marktgasse / Spitalgasse',-53,-121,-45,-122)
stopShop('Starbucks','Marktgasse',-51,-108,-44,-112)
stopShop('H&M','Marktgasse',-45,-72,-35,-75)
stopShop('Blue Tomato','Marktgasse',-40,-54,-32,-58)
stopShop('Bäckerei Kuhn','Bärenplatz / Spisergasse',-28,-37.9,-24,-43)
stopShop('ONLY','Marktgasse',-34,-33,-27,-29)
stopShop('Praliné Scherrer','Marktgasse',-16,26,-21,28)
stopShop('Dosenbach','Multergasse',-59,-30,-58,-23)
stopShop('Rituals','Multergasse',-65,-19,-69,-13)
stopShop('Bucherer','Multergasse',-97,10,-98,17)
stopShop('Confiserie Roggwiller','Multergasse',-109,15.9,-105,22)
stopShop('Sprüngli','Multergasse',-124,29,-120,33)
