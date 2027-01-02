// SANGAL ONE · Infobutton mit allen Tastenkürzeln, auf dem Handy mit den Knöpfen
const info=document.createElement('dialog'),infoTrigger=document.createElement('button');info.id='info'
{let touch=document.documentElement.classList.contains('touch'),parts=touch?[
['Zu Fuss',[['Joystick','gehen'],['Wischen','umschauen'],['Hüpfen','hüpfen'],['Sprint','ein- und ausschalten'],['Einsteigen','erscheint neben einem Fahrzeug']]],
['Im Fahrzeug',[['Joystick','Gas, Rückwärts und Lenken'],['Bremsen','bremsen'],['Hupe','hupen'],['Radio','Sender wechseln'],['Aussteigen','aussteigen']]],
['Im Bus',[['Mitfahren','einsteigen, der Bus fährt seine Linie'],['Ansicht','von aussen oder von vorne'],['Aussteigen','der Bus hält an'],['Selber fahren','ans Steuer']]],
['Überall',[['Kleine Karte','grosse Karte öffnen, Ort antippen und hinspringen'],['Hotspots','bekannte Orte'],['Ton','ein- und ausschalten']]]]:[
['Zu Fuss',[['W A S D','gehen und drehen, auch Pfeiltasten'],['Maus ziehen','umschauen'],['Shift','sprinten'],['Leertaste','hüpfen'],['E','in ein Fahrzeug einsteigen']]],
['Im Fahrzeug',[['W A S D','Gas, Rückwärts und Lenken'],['Leertaste','bremsen'],['H','hupen'],['T','Radiosender wechseln'],['E','aussteigen']]],
['Im Bus',[['E','mitfahren, der Bus fährt seine Linie'],['F','daneben: selber fahren'],['F','unterwegs: Ansicht von aussen oder vorne'],['E','aussteigen, der Bus hält an']]],
['Überall',[['M','grosse Karte, Ort anklicken und hinspringen'],['L','Hotspots'],['1 – 9','Altstadttour'],['N','Ton ein und aus'],['R','neu starten'],['I','diese Übersicht']]]]
info.innerHTML='<button id=closeInfo>Schliessen'+(touch?'':'　I')+'</button><h2>Steuerung und Bild</h2><article id=levels><h3>Bildqualität</h3>'+Object.entries(LEVELS).map(([n,l])=>'<button data-level='+n+(n==LEVEL?' class=on aria-pressed=true':' aria-pressed=false')+'>'+l.name+'</button>').join('')+'<p>Gut zeigt alle Details in voller Auflösung. Mittel und Niedrig laufen flüssiger. Das Spiel lädt kurz neu, du bleibst am gleichen Ort.</p></article>'+'<div>'+parts.map(([n,l])=>'<article><h3>'+n+'</h3><dl>'+l.map(([k,t])=>'<dt>'+k+'</dt><dd>'+t+'</dd>').join('')+'</dl></article>').join('')+'</div>'
infoTrigger.id='infoTrigger';infoTrigger.textContent='i';infoTrigger.title='Steuerung und Bildqualität';infoTrigger.setAttribute('aria-label','Steuerung und Bildqualität anzeigen')
document.body.append(info,infoTrigger)}
function showInfo(){if(info.open){info.close();return}if(archive.open)return;big.hidden=true;sources.open=false;keys={};info.showModal()}
infoTrigger.onclick=()=>{infoTrigger.blur();showInfo()};closeInfo.onclick=()=>info.close()
info.onclick=e=>{if(e.target===info)info.close();else if(e.target.dataset.level)chooseLevel(e.target.dataset.level)}
info.onclose=()=>keys={}
