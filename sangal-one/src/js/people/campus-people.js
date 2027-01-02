// SANGAL ONE · Figuren auf der Terrasse der Universität: der Sales-Typ, Jakob und drei Studierende sind frei erfunden,
// die Dame am Rednerpult ist eine freundliche Parodie auf Magdalena Martullo-Blocher. Herkunft ihrer Sätze: refs.md
// Gesprochen wird mit audio/voices.js, nie zwei miteinander
{
const fine=LEVEL!='niedrig',matt=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),glanz=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.5,side:T.DoubleSide}),seide=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.32,side:T.DoubleSide})
const SEG=fine?22:12,orb=new T.SphereGeometry(.5,fine?16:9,fine?12:7),rod=new T.CylinderGeometry(.5,.5,1,fine?10:6),O=new T.Object3D
// Netz aus Ringen: [Höhe, halbe Breite, Tiefe vorne, Tiefe hinten, Mitte z]
function loft(rings){let pos=[],ix=[],m=SEG+1,top=rings.length-1
for(let [y,w,f,b=f,z=0] of rings)for(let i=0;i<=SEG;i++){let t=i/SEG*PI*2,c=cos(t);pos.push(sin(t)*w,y,z+c*(c>0?f:b))}
for(let j=0;j<top;j++)for(let i=0;i<SEG;i++){let p=j*m+i;ix.push(p,p+1,p+m,p+1,p+m+1,p+m)}
for(let j of [0,top]){let k=pos.length/3;pos.push(0,rings[j][0],rings[j][4]||0);for(let i=0;i<SEG;i++)j?ix.push(k,j*m+i,j*m+i+1):ix.push(k,i+1,i)}
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g}
// Teile sammeln, je Material ein Netz
function kit(){let sets=new Map,k={add(geo,color,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0,m=matt){O.position.set(x,y,z);O.scale.set(w,h,d);O.rotation.set(rx,ry,rz);O.updateMatrix()
let g=geo.clone().applyMatrix4(O.matrix),s=sets.get(m);if(!s)sets.set(m,s={p:[],n:[],c:[],i:[]});let at=s.p.length/3,c=new T.Color(color),N=g.attributes.position.count
s.p.push(...g.attributes.position.array);s.n.push(...g.attributes.normal.array);for(let i=0;i<N;i++)s.c.push(c.r,c.g,c.b);for(let i of g.index.array)s.i.push(i+at);return k},
done(parent){for(let [m,s] of sets){let g=new T.BufferGeometry;for(let [n,a] of [['position',s.p],['normal',s.n],['color',s.c]])g.setAttribute(n,new T.Float32BufferAttribute(a,3));g.setIndex(s.i);let o=mesh(g,m,0,0,0,parent);o.castShadow=false}}};return k}
const mouthMat=new T.MeshBasicMaterial({color:0x5a2322})
// o: fat Bauch 0..1, wide Breite, top/legs/shoe Farben, skin, hair Farbe und Art, Zubehör
function build(o){let group=new T.Group,k=kit(),f=o.fat||0,W=o.wide||1,S2=o.suit?seide:matt,lady=o.lady
// Beine und Schuhe stehen fest
for(let s of [-1,1]){k.add(loft([[.06,.066,.07,.08],[.3,.072+f*.02,.078],[.48,.08+f*.02,.085],[.72,.098+f*.035,.105],[.9,.115+f*.05,.12+f*.03]]),o.legs,s*(.1+f*.045),0,0,1,1,1,0,0,0,S2)
k.add(orb,o.shoe,s*(.105+f*.05),.055,.045,.11,.1,.29).add(cube,o.sole||0x2b2420,s*(.105+f*.05),.012,.045,.1,.024,.27)}
let B=(y,w,a,b)=>{let q=f*Math.exp(-(((y-1.05)/.22)**2));return [y,(w+q*.13)*W,a+q*.2,b+q*.04]},waist=lady?.155:.18
k.add(loft([B(.84,.18,.12,.125),B(.92,lady?.19:.185,.13,.13),B(1.05,waist,.125,.115),B(1.2,.19,.14,.125),B(1.3,.2,.13,.125),[1.37,.19*W,.105,.11],[1.42,.13*W,.085,.095],[1.45,.075+f*.02,.068,.07]]),o.top,0,0,0,1,1,1,0,0,0,S2)
k.add(loft([B(.8,.17,.118,.122),B(.85,.188,.13,.134),B(.9,.189,.134,.134)]),o.legs,0,0,0,1,1,1,0,0,0,S2)
// Gürtel und Ausstattung des Oberkörpers
k.add(loft([B(.885,.19,.135,.135),B(.915,.191,.136,.136)]),o.belt||0x2a2320)
let front=y=>.135+f*.2*Math.exp(-(((y-1.05)/.22)**2))
if(o.gilet){// Steppgilet: etwas weiter als das Hemd, vorn offen
for(let y=.94;y<1.34;y+=.062)k.add(loft([B(y,.186,.142,.136),B(y+.031,.2,.158,.15),B(y+.062,.186,.142,.136)]),y*100%2<1?o.gilet:o.gilet);k.add(loft([[1.34,.2,.14,.135],[1.41,.15,.1,.105],[1.475,.1,.085,.095],[1.48,.085,.07,.08]]),o.gilet)
k.add(cube,o.shirt,0,1.2,.15,.075,.44,.022,-.04).add(cube,o.shirt,0,1.42,.085,.09,.1,.03,-.5);for(let i=0;i<4;i++)k.add(orb,0xffffff,0,1.0+i*.11,.164-i*.004,.014,.014,.01)}
if(o.suit){// Hemd, Revers und Krawatte über dem Bauch
for(let i=0;i<20;i++){let y=1.02+i*.0185,z=front(y),n=Math.atan((front(y+.01)-front(y-.01))/.02);k.add(cube,0xf4f1ea,0,y,z-.005,.05+i*.0055,.032,.03,n).add(cube,o.tie,0,y,z+.012,.052-i*.001,.032,.016,n)}
for(let s of [-1,1])k.add(cube,o.lapel,s*.082,1.26,front(1.26)-.01,.055,.27,.02,-.45*f,s*.3,s*-.3,seide);k.add(orb,0xe0b24c,0,.95,front(.95)+.01,.025,.025,.015,0,0,0,glanz)
k.add(cube,0xe0b24c,-.12,1.27,front(1.27)-.03,.05,.03,.012,-.3,-.3,0,glanz)}
if(o.rolli){let hell=new T.Color(o.top).multiplyScalar(1.5).getHex();for(let i=0;i<4;i++)k.add(loft([[1.43+i*.021,.07,.066,.066,.006],[1.441+i*.021,.083-i*.003,.082-i*.002,.08,.006],[1.452+i*.021,.07,.066,.066,.006]]),i==3?hell:o.top)}
if(o.pack){k.add(orb,o.pack,0,1.17,-.19,.32,.48,.2);for(let s of [-1,1])k.add(cube,o.pack,s*.12,1.24,.12,.045,.36,.03,-.1)}
k.done(group)
// Kopf: Kugel mit Kiefer, Gesicht nach vorn
let head=new T.Group;head.position.set(0,1.47,.005);group.add(head);k=kit();let H=.135,jaw=1+f*.25,skin=o.skin,dark=new T.Color(skin).multiplyScalar(.82).getHex()
k.add(loft([[-.05,.062+f*.03,.06+f*.03,.064+f*.02],[.03,.056+f*.035,.056+f*.035,.06+f*.02],[.09,.055+f*.03,.055+f*.03,.06]]),o.rolli?o.top:skin)
k.add(loft([[H-.15,.045*jaw,.07,.05,.012],[H-.13,.072*jaw,.1,.07,.006],[H-.08,.093*jaw,.112,.1],[H-.02,.104*(1+f*.1),.116,.116],[H+.05,.106,.116,.124],[H+.1,.094,.1,.112],[H+.135,.065,.07,.08],[H+.15,.02,.02,.025]]),skin)
if(f)k.add(orb,skin,0,H-.14,.035,.17,.07,.15)
for(let s of [-1,1]){k.add(orb,skin,s*.109,H-.005,-.005,.022,.058,.036)
if(!o.shades)k.add(orb,0xf6f2ea,s*.041,H+.02,.1,.036,.024,.022).add(orb,o.iris||0x4a3a2a,s*.041,H+.02,.109,.017,.018,.01).add(orb,0x0d0b0a,s*.041,H+.02,.1125,.008,.009,.006).add(orb,dark,s*.041,H+.031,.1,.042,.012,.022)
k.add(rod,o.brow||o.hair,s*.043,H+.049,.108,.009,.046,.01,0,s*.35,PI/2+s*(o.brows??.02));if(lady)k.add(orb,0xd98f80,s*.056,H-.03,.093,.038,.026,.016)}
k.add(orb,skin,0,H-.004,.118,.024,.056,.032,-.25).add(orb,dark,0,H-.024,.125,.033,.022,.026)
// Mund: leichtes Lächeln
for(let i=-3;i<=3;i++)k.add(orb,lady?0xb8463f:0xa85c4e,i*.0085,H-.071+i*i*.0011,.11-i*i*.0009,.014,lady?.013:.009,.014)
if(o.shades){for(let s of [-1,1])k.add(orb,0x14171a,s*.043,H+.02,.112,.066,.046,.024,0,s*.22,0,glanz).add(rod,0x1b1d20,s*.096,H+.03,.05,.008,.12,.008,PI/2,0,s*-.12);k.add(rod,0x1b1d20,0,H+.03,.122,.007,.03,.007,0,0,PI/2)}
if(o.style=='glatt'){// Nach hinten gegelt, mit Strähnen
k.add(loft([[H+.02,.1,-.01,.13],[H+.07,.113,.085,.136],[H+.11,.106,.115,.13],[H+.15,.08,.1,.1],[H+.17,.03,.05,.05]]),o.hair,0,0,0,1,1,1,0,0,0,glanz);for(let i=-4;i<=4;i++)k.add(orb,o.gel,i*.02,H+.145-Math.abs(i)*.008,.02,.012,.03,.2,-.1,i*.07,0,glanz);k.add(orb,o.hair,0,H-.02,-.09,.17,.16,.1,0,0,0,glanz)}
if(o.style=='kurz'){k.add(loft([[H-.02,.1,-.03,.126],[H+.05,.114,.05,.136],[H+.095,.11,.1,.13],[H+.14,.085,.09,.1],[H+.16,.03,.04,.04]]),o.hair)}
if(o.style=='bob'){// Halblang mit Seitenscheitel
k.add(loft([[H-.1,.118,-.035,.125],[H-.04,.126,-.02,.138],[H+.05,.125,.05,.142],[H+.1,.115,.105,.132],[H+.15,.085,.09,.1],[H+.17,.03,.04,.04]]),o.hair);for(let s of [-1,1])k.add(orb,o.hair,s*.106,H-.03,.045,.046,.2,.1,0,s*.3,s*.06);k.add(orb,o.hair,-.045,H+.098,.085,.13,.055,.07,.2,0,-.35).add(orb,o.hair,.06,H+.098,.08,.1,.05,.07,.2,0,.4)}
if(o.style=='zopf'){k.add(loft([[H,.1,-.02,.126],[H+.06,.113,.06,.134],[H+.11,.105,.108,.126],[H+.15,.07,.08,.085],[H+.165,.03,.03,.03]]),o.hair).add(orb,o.hair,0,H+.07,-.16,.08,.09,.09).add(orb,o.hair,0,H-.05,-.19,.075,.22,.07,.2)}
if(o.beard){for(let i=-5;i<=5;i++)k.add(orb,o.beard,i*.0165*jaw,H-.088-.035*(1-(i/5)**2)+.02,.1-i*i*.0025,.034,.062,.034);for(let s of [-1,1])k.add(orb,o.beard,s*.02,H-.049,.116,.04,.014,.018,0,0,s*-.15).add(orb,o.beard,s*.098*jaw,H-.05,.03,.026,.09,.05)}
k.done(head)
let mouth=null;if(o.talks){mouth=mesh(orb,mouthMat,0,H-.07,.1135,head);mouth.scale.set(.034,.004,.012);mouth.castShadow=false}
// Arme: Schulter und Ellbogen beweglich. Seite 1 liegt für den Betrachter rechts
let arms=[1,-1].map(s=>{let arm=new T.Group,fore=new T.Group,wide=(.205+f*.05)*W;arm.position.set(s*wide,1.375,0);fore.position.y=-.275;arm.add(fore);group.add(arm)
let sleeve=o.gilet?o.shirt:o.top,r=1+f*.35;k=kit().add(loft([[-.29,.05*r,.052*r],[-.15,.056*r,.06*r],[-.04,.063*r,.068*r],[.02,.05*r,.055*r]]),sleeve,0,0,0,1,1,1,0,0,0,S2);k.done(arm)
k=kit();let hemd=o.gilet?.1:.02;k.add(loft([[-.245+hemd,.04*r,.042*r],[-.12,.046*r,.048*r],[.01,.05*r,.052*r]]),sleeve,0,0,0,1,1,1,0,0,0,S2)
if(hemd>.05)k.add(loft([[-.25,.03,.032],[-.12,.039,.041]]),skin);if(o.suit)k.add(loft([[-.262,.038*r,.04*r],[-.244,.04*r,.043*r]]),0xf4f1ea)
// Hand mit Fingern
k.add(orb,skin,0,-.295,.004,.06,.095,.072);for(let i=0;i<4;i++)k.add(orb,skin,0,-.345,.03-i*.019,.02,.062,.019);k.add(orb,skin,-s*.028,-.3,.034,.02,.058,.022,.5)
if(s==1&&o.watch){k.add(loft([[-.25,.043*r,.045*r],[-.228,.043*r,.045*r]]),0xe0b24c,0,0,0,1,1,1,0,0,0,glanz).add(rod,0xe0b24c,.046*r,-.239,0,.075,.03,.075,0,0,PI/2,glanz).add(rod,0xf6f2e4,.056*r,-.239,0,.058,.02,.058,0,0,PI/2).add(cube,0x1c1a18,.067*r,-.234,0,.003,.022,.005).add(cube,0x1c1a18,.067*r,-.239,.008,.003,.005,.016)}
if(s==-1&&o.phone)k.add(cube,0x15181b,.02,-.33,.012,.016,.15,.075,0,0,0,glanz)
if(s==1&&o.cup)k.add(new T.CylinderGeometry(.5,.38,1,14),0xf6f4ee,-.05,-.32,.01,.078,.05,.078,PI/2).add(new T.CylinderGeometry(.5,.44,1,14),0xf6f4ee,-.05,-.32,.06,.085,.1,.085,PI/2).add(rod,0x6b4630,-.05,-.32,.055,.086,.05,.086,PI/2).add(rod,0x2a2422,-.05,-.32,.115,.09,.016,.09,PI/2)
if(s==-1&&o.case)k.add(cube,0x4a2c1c,0,-.53,.01,.13,.32,.46,0,0,0,seide).add(cube,0x3a2114,0,-.43,.01,.136,.012,.465).add(rod,0x2c1a10,0,-.35,.01,.02,.14,.02,PI/2).add(cube,0xe0b24c,-.068,-.43,.13,.01,.03,.035,0,0,0,glanz).add(cube,0xe0b24c,-.068,-.43,-.11,.01,.03,.035,0,0,0,glanz)
if(s==-1&&o.laptop)k.add(cube,0xc9cdd0,.03,-.3,.06,.018,.24,.33,0,0,0,glanz)
k.done(fore);return {arm,fore,s}})
shadow(group,1.3+f*.4,1.15+f*.3);group.scale.setScalar(o.size||1);group.visible=false;S.add(group)
return {...o,group,head,mouth,arms,yaw:0,talk:0,wink:Math.random()*9}}

// Winkel der Arme: [Schulter vor, Schulter seitlich, Drehung, Ellbogen vor, Ellbogen seitlich]
const set=(p,i,v,k)=>{let {arm,fore,s}=p.arms[i],q=[arm.rotation.x,arm.rotation.z,arm.rotation.y,fore.rotation.x,fore.rotation.z],w=[v[0],v[1]*s,(v[2]||0)*s,v[3],(v[4]||0)*s].map((e,n)=>q[n]+(e-q[n])*k);arm.rotation.set(w[0],w[2],w[1],'YXZ');fore.rotation.set(w[3],0,w[4])}
// Eigene Bewegung jeder Figur: t Zeit, r 0..1 wie stark sie gerade redet
const MOVES={
sales(p,t,r,k){set(p,1,[-1.26,.17,-.57,-2.35,-.05],k);set(p,0,r>.2?[-.75+.35*sin(t*5.1),.3+.15*sin(t*3.3),-.3,-1.25+.3*sin(t*6.3)]:sin(t*.55)>.75?[-.8,.1,-.5,-1.62]:[-.35,.12,-.25,-1.25],k);p.group.position.y+=.012*Math.abs(sin(t*2.1))
p.tilt=.06*sin(t*1.3)+(r>.2?.07*sin(t*7):0)},
martullo(p,t,r,k){let zeig=r>.2&&sin(t*1.5)>-.35;set(p,0,zeig?[-1.3+.16*sin(t*8),.12,-.1,-.5+.2*sin(t*8)]:[-.6,.1,-.3,-.95],k);set(p,1,r>.2?[-.85+.2*sin(t*4.1),.35,-.1,-1+.25*sin(t*5)]:[-.6,.1,-.3,-.95],k);p.tilt=r>.2?.09*sin(t*6):.03*sin(t*.8)},
jakob(p,t,r,k){set(p,0,r>.2?[-.9+.3*sin(t*3.4),.75+.2*sin(t*2.7),-.2,-1.1+.35*sin(t*4.4)]:sin(t*.42)>.45?[-.62,.15,-.7,-1.35]:[-.1,.3,0,-.3],k);set(p,1,[.02+.03*sin(t*1.1),.2,0,-.08],k);p.group.rotation.z=.018*sin(t*.9);p.tilt=r>.2?.06*sin(t*4.5)-.06:sin(t*.42)>.45?.28:-.04},
student(p,t,r,k){let s=p.seed;set(p,0,r>.2?[-.7+.3*sin(t*5+s),.25,-.2,-1.1+.3*sin(t*6)]:[-.12+.05*sin(t+s),.1,0,-.25],k);set(p,1,p.laptop?[-.25,.06,-.25,-1.35]:[-.1+.04*sin(t*.8+s),.1,0,-.35],k);p.tilt=.05*sin(t*.9+s)+(r>.2?.06*sin(t*6):0)}}

const FIG=[
{key:'sales',u:-8.9,v:5,face:-.15,move:'sales',talks:1,top:0xbcd3e6,shirt:0xbcd3e6,gilet:0x1d2b45,legs:0xc9b48c,shoe:0xf1efe9,sole:0xffffff,skin:0xdba886,hair:0x3a2618,gel:0x5b3d28,style:'glatt',shades:1,phone:1,cup:1,size:1.03,ring:30,
lines:[['sales_1','Ich bin mega busy, lass mal connecten!'],['sales_2','Das sind easy multiple Hundert!'],['sales_3','Sorry, i han grad en Call i de Pipeline.'],['sales_4','Mini Inbox isch voll, aber i bi im Flow!'],['sales_5','Das isch e Win-win, hundert Prozent!'],['sales_6','Mir closed da no hüt, versproche!'],['sales_7','Schick mer en Invite, i sync mi spöter.'],['sales_8','I bruuch en Kafi. Triple Shot. As soon as possible!']]},
{key:'martullo',u:-12,v:4.1,face:0,move:'martullo',talks:1,stays:1,lady:1,rolli:1,top:0x1f5f68,legs:0x23262d,shoe:0x1c1b1d,skin:0xe6b595,hair:0x5a3a26,style:'bob',iris:0x5b4630,size:.97,ring:30,
lines:[['m_6','Welcome to the management seminar!'],['m_1','You dreamer, du!'],['m_2','What do you do when the beamer breaks down?'],['m_3','Can you tell me the seven thinking steps?'],['m_4','The beamer breaks down!'],['m_5','You dream, du!']]},
{key:'jakob',u:-15.9,v:5.2,face:.25,move:'jakob',talks:1,fat:1,wide:1.14,suit:1,top:0x5b6f92,lapel:0x44567a,legs:0x566a8c,shoe:0x3a2216,tie:0xc9972f,skin:0xe0a684,hair:0x6d4327,brow:0x6d4327,style:'kurz',beard:0x7a4b2c,watch:1,case:1,size:1.05,ring:30,
lines:[['jakob_1','Ich chönt täglich Millione verdiene i dem Büsney!'],['jakob_2','Mini Uhr isch grösser als dini Wohnig!'],['jakob_3','I ha drü Jacht. Eini nume für d Badtüecher!'],['jakob_4','De Koffer? Randvoll mit Erfolg!']]},
{key:'stud1',u:-2.2,v:12.3,face:-2.4,move:'student',seed:1,top:0xe9eef2,shirt:0xe9eef2,gilet:0x2f4a3c,legs:0x2c3648,shoe:0xe9e6df,sole:0xffffff,skin:0xc98f6c,hair:0x231a15,gel:0x3c2c22,style:'glatt',laptop:1,size:1,ring:16,lines:[['stud_1','Hesch s Deck scho ready?'],['stud_2','I pitch das morn, no stress!']]},
{key:'stud2',u:-3.5,v:13.2,face:.7,move:'student',seed:3,lady:1,top:0xf0e9dc,shirt:0xf0e9dc,gilet:0x6b5a48,legs:0x39414f,shoe:0xf1efe9,sole:0xffffff,skin:0xe9bb9c,hair:0xa8794a,style:'zopf',size:.95,ring:16,lines:[['stud_3','Chasch mer d Slides quick forwarde?'],['stud_4','Mir müend das unbedingt skaliere!']]},
{key:'stud3',u:-21,v:8,face:.9,move:'student',seed:5,top:0xd6e2ee,shirt:0xd6e2ee,gilet:0x54242c,legs:0xb9a57f,shoe:0x5b3d28,skin:0xe3ae8a,hair:0x8a5a32,gel:0xa87445,style:'glatt',pack:0x2b2f36,laptop:1,size:1.02,ring:16,lines:[['stud_5','Nach de Vorlesig no en After-Work?'],['stud_6','Min Kalender isch komplett blocked.']]}]
const ROT=atan2(.772,.635),cast=[]
let speaker=null,until=0,nextTalk=0,turn=0,wake=0,built=false

// Rednerpult, Beamer und Leinwand «No signal»
landmark('0,-2',(t,group)=>{let P=campusAt,y0=70.56,B=(u,v,y,w,h,d,c,r=0)=>{let [X,Z]=P(u,v);put('part',X,y0+y,Z,ROT+r,w,h,d,c)}
B(-12,4.75,.52,.5,1.04,.34,0xa9774c);B(-12,4.75,.03,.66,.06,.5,0x7c5535);{let [X,Z]=P(-12,4.72);put('part',X,y0+1.1,Z,ROT,.68,.05,.46,0xc08f60)}B(-11.9,4.7,1.15,.22,.012,.3,0xfbfaf5);B(-12.26,4.8,1.28,.018,.34,.018,0x26292c,.2);B(-12.26,4.74,1.46,.04,.05,.09,0x26292c)
// Leinwand auf Stativ hinter dem Pult
B(-13.6,2.2,2.35,2.75,1.75,.05,0x22262a);B(-13.6,2.2,3.26,2.9,.09,.12,0x3a3f43);for(let m of [-1,1]){B(-13.6+m*1.1,2.2,.75,.05,1.5,.05,0x50565a);B(-13.6+m*1.1,2.2,.03,.08,.06,.8,0x50565a)}
let m=schirm(),c=[[-1.3,1.56],[1.3,1.56],[1.3,3.14],[-1.3,3.14]].map(([a,h])=>{let [X,Z]=P(-13.6+a,2.24);return [X,y0+h,Z]});quad(m,...c,1,1)
// Beamer auf einem Tischchen
B(-10.35,4.5,.78,.55,.04,.42,0xd8d6cf);for(let q of [-.22,.22])for(let w of [-.16,.16])B(-10.35+q,4.5+w,.39,.03,.78,.03,0x50565a);B(-10.35,4.5,.87,.34,.12,.26,0xe9e9e6);B(-10.45,4.35,.87,.09,.09,.03,0x1b2226);B(-10.23,4.64,.89,.03,.03,.02,0xe03a2e)
for(let [u,v,r] of [[-12,4.75,.4],[-10.35,4.5,.35],[-14.7,2.2,.3],[-13.6,2.2,.5],[-12.5,2.2,.3]])t.trunks.push([...P(u,v),r])
for(let f of FIG)t.trunks.push([...P(f.u,f.v),f.fat?.42:.3])})
let schirmMat=null
function schirm(){return schirmMat||=new T.MeshBasicMaterial({side:T.DoubleSide,map:tex(512,320,(g,f)=>{f(0,0,512,320,'#1b4fb0');g.fillStyle='#fff';g.textAlign='center';g.font='bold 54px Arial';g.fillText('No signal',256,165);g.font='20px Arial';g.fillText('HDMI 1',256,205);g.strokeStyle='#ffffff88';g.lineWidth=3;g.strokeRect(14,14,484,292)})})}

const world=f=>campusAt(f.u,f.v),off=()=>starting||!big.hidden||archive.open||settings.open||info.open
// Blase so lange zeigen wie die Stimme dauert; ohne Ton genügt die Lesezeit
function bubble(p,text,sec){let b=bubbles.find(b=>b.p===p);if(!b){speak(p,text);b=bubbles.find(b=>b.p===p)}if(b)b.end=performance.now()+sec*1000;return !!b}
function quiet(){for(let b of bubbles)if(cast.includes(b.p))b.end=0;speaker=null;nextTalk=performance.now()+700}
async function say1(p){let my=++turn,[id,text]=p.lines[p.at=((p.at??-1)+1)%p.lines.length];speaker=p;until=performance.now()+6000
let sec=await sayVoice(id,p.group.position.x,p.group.position.z,p.ring)
if(my!=turn||speaker!==p)return
sec||=1.3+text.length*.055;if(!bubble(p,text,sec+.45)){speaker=null;nextTalk=performance.now()+900;return}
until=performance.now()+sec*1000;p.talk=1}
function choose(){let list=cast.map(p=>[p,hypot(p.group.position.x-x,p.group.position.z-z)]).filter(([p,d])=>p!==last&&d<(p.ring>20?17:7.5));if(!list.length)return null
// Die drei Hauptfiguren der Reihe nach, Studierende nur, wenn man bei ihnen steht
let near=list.filter(([p,d])=>p.ring<20&&d<5),L=near.length&&Math.random()<.7?near:list.filter(([p])=>p.ring>20).sort((a,b)=>(a[0].said||0)-(b[0].said||0)).slice(0,1);return L.length?L[Math.floor(Math.random()*L.length)][0]:list[0][0]}
let last=null
function campusStep(dt){let now=performance.now(),[X,Z]=campusAt(-12,6),d=hypot(X-x,Z-z),on=d<110&&districts.tiles.get('0,-2')?.group
if(!on){if(cast.length&&cast[0].group.visible)for(let p of cast)p.group.visible=false;if(speaker)quiet();wake=0;return}
// Erst bauen, wenn jemand in die Nähe kommt
if(!built){built=true;for(let f of FIG)if(fine||f.key!='stud3')cast.push(build(f))}
let stop=off()
if(stop){if(speaker)quiet();wake=0}
else if(speaker){if(now>until){last=speaker;last.said=now;speaker=null;nextTalk=now+1100+Math.random()*1300}}
else if(d<24){if(!wake){wake=now;nextTalk=now+500;last=null;for(let f of cast.slice(0,3))f.said=Math.random();
for(let f of cast)loadVoice(f.lines[((f.at??-1)+1)%f.lines.length][0])}if(now>nextTalk){let p=choose();if(p)say1(p);else nextTalk=now+600}}
let t=now/1000,k=1-Math.exp(-dt*7)
for(let p of cast){let g=p.group,[px,pz]=world(p),l=hypot(px-C.position.x,pz-C.position.z);g.visible=l<(fine?95:60)&&l>.7;if(!g.visible)continue
let base=ROT+p.face,to=atan2(x-px,z-pz),near=hypot(x-px,z-pz),wrap=q=>atan2(sin(q),cos(q)),diff=near<9&&!stop?wrap(to-base):0,body=Math.max(-(p.stays?.35:2.6),Math.min(p.stays?.35:2.6,diff)),talking=speaker===p&&p.talk
if(starting)diff=body=0
p.yaw+=wrap(body-p.yaw)*k*.6;g.position.set(px,ground(px,pz),pz);g.rotation.set(0,base+p.yaw,0);p.loud=(p.loud||0)+((talking?1:0)-(p.loud||0))*k
MOVES[p.move](p,t+(p.seed||0),p.loud,dt?k:1)
p.head.rotation.set((p.tilt||0)+(near<4?-.04:0),Math.max(-.95,Math.min(.95,wrap(diff-p.yaw)))*.9+.06*sin(t*.7+(p.seed||0)),.03*sin(t*.9))
if(p.mouth){let o=talking?Math.abs(sin(t*13)*.6+sin(t*21.7)*.4):0;p.mouth.scale.y=.004+.026*o;p.mouth.visible=o>.08}
if(speaker!==p)p.talk=0}}
// Läuft mit der Spielfigur mit, einmal je Bild
const before=heroStep;heroStep=dt=>{before(dt);campusStep(dt)}
window.campusCast=()=>({cast,speaker})
}
