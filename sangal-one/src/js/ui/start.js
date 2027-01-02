// SANGAL ONE · Startbildschirm: Spielfigur und Startort wählen. Dahinter steht die Figur schon am gewählten Ort
// [Name, Gegend, Standort, Blickziel]
const START_PLACES=[['Marktplatz','Altstadt',-151,-153,-143,-157.5],['Bahnhof','Bahnhofplatz',-488,120,-562,125],['Olma','Messegelände',480,-800,440,-822],['Drei Weieren','Mannenweier',598,406,594,466],['Stadion','FC St. Gallen, Winkeln',-5320,1890,-5372,1810]]
let starting=false,showStart,beginGame,startCamera
{
const root=document.documentElement,panel=document.createElement('main');panel.id='start';panel.hidden=true
panel.innerHTML='<h1>SANGAL <i>ONE</i></h1><p class=lead>St. Gallen im Sommer, zu Fuss und auf Rädern.</p><h2>Wer bist du?</h2><div class=figures>'+Object.entries(CHARACTERS).map(([k,c])=>'<button data-figure='+k+'><b>'+c.name+'</b><span>'+c.text+'</span></button>').join('')+'</div><h2>Wo geht es los?</h2><div class=spots>'+START_PLACES.map((p,i)=>'<button data-place='+i+'><b>'+p[0]+'</b><span>'+p[1]+'</span></button>').join('')+'</div><button id=go>Los gehts</button><footer>Karte: © <a href="https://www.openstreetmap.org/copyright" target=_blank rel=noopener>OpenStreetMap-Mitwirkende</a>, ODbL. Gelände und Gebäude: © swisstopo. Stadt St.Gallen. Alle Nachweise im Infosymbol.</footer>'
document.body.append(panel)
let place=0,moving=0
let mark=()=>{for(let b of panel.querySelectorAll('[data-figure]'))b.setAttribute('aria-pressed',b.dataset.figure==character);for(let b of panel.querySelectorAll('[data-place]'))b.setAttribute('aria-pressed',+b.dataset.place==place)}
function goTo(i){place=i;mark();let [,,X,Z,u,w]=START_PLACES[i],turn=++moving;go.disabled=true
jumpTo(X,Z,()=>{if(turn!=moving)return;a=atan2(u-x,z-w);pitch=.065;lastUI=-999;go.disabled=false})}
panel.onclick=e=>{let b=e.target.closest('button');if(!b)return
if(b.dataset.figure){chooseCharacter(b.dataset.figure);mark()}else if(b.dataset.place){goTo(+b.dataset.place)}else if(b.id=='go')beginGame()}
showStart=()=>{if(starting)return;if(drive)toggleRide(true);big.hidden=true;keys={};exploring=true;starting=true;panel.hidden=false;root.classList.add('starting');goTo(0);go.focus({preventScroll:true})}
beginGame=()=>{if(!starting||go.disabled)return;starting=false;panel.hidden=true;root.classList.remove('starting');keys={};lastUI=-999;go.blur()}
addEventListener('keydown',e=>{if(starting&&(e.code=='Enter'||e.code=='NumpadEnter')&&e.target.tagName!='BUTTON')beginGame()})
// Kamera vor der Figur: sie steht neben der Tafel, auf dem Hochformat darüber
startCamera=now=>{let wide=innerWidth>innerHeight,sway=.16*sin(now*.00022),yaw=a+sway,d=wide?2.55:3.3,shift=wide?-Math.min(.5,.28*innerWidth/innerHeight*.62):0
C.position.set(x-sin(yaw)*d,feet()+1.42,z+cos(yaw)*d);C.rotation.set(wide?-.06:-.36,-(yaw+shift),0,'YXZ');sky.position.copy(C.position);leafClear.value=d;hero.group.visible=true}
// Mit Ort in der Adresse oder nach dem Umschalten der Qualität geht es direkt weiter
if(!savedSpot&&!/^#-?\d/.test(location.hash))showStart()
}
