// SANGAL ONE · Wahrzeichen im Westen, Norden und Osten: Universität, Olma, Kantonsspital, Theater, Museum, Kirchen
// Farben kommen aus QUARTER_HOUSES, Raster und Schilder aus landmark()
{
// Sichtbeton der 1960er Jahre: Stützen, Brüstungsbänder, dunkle Fensterfelder; ersetzt die Standardfassade
function dress(t,id,st){
let h=t.houses.find(h=>h.id==id);if(!h)return
let {bay=4.2,fh=3.8,pier=0xb7b5ad,band=0xaaa8a0,glass=0x3b4650,pierW=.55,bandH=.9,depth=.4,sill=true,top=band,cap=.6}=st
h.s='small'
for(let w of h.p){let [X,Z,U,V,base,eave,ridge,f]=w.map((v,k)=>k<4?v/100+(k%2?t.cz:t.cx):k<7?v/100:v),l=hypot(U-X,V-Z),H=eave-base
if(l<4||H<fh*.8||f&2&&base>eave-3)continue
let rot=atan2(Z-V,U-X),at=(m,y,d)=>[(X+U)/2+m*cos(rot)+d*sin(rot),base+y,(Z+V)/2-m*sin(rot)+d*cos(rot)],add=(k,m,y,d,w2,hh,tt,c)=>put(k,...at(m,y,d),rot,w2,hh,tt,c)
let n=Math.max(1,Math.round(l/bay)),s=l/n,floors=Math.max(1,Math.round(H/fh)),g=H/floors
for(let i=0;i<=n;i++)add('part',i*s-l/2,H/2,depth*.5,pierW,H,depth,pier)
for(let fl=0;fl<floors;fl++){let y=fl*g
for(let i=0;i<n;i++){let m=(i+.5)*s-l/2
add('pane',m,y+g*.5+bandH*.3,.05,s-pierW-.1,g-bandH-.25,1,glass)}
add('part',0,y+bandH/2,depth*.6,l,bandH,depth*1.2,band)}
add('part',0,H+cap/2-.05,depth*.7,l+.3,cap,depth*1.6,top)}}
// Schild auf der längsten Strassenfront
function sign(t,id,text,bg,fg,w=9,y=5){let h=t.houses.find(h=>h.id==id);if(!h)return
let best=null,bl=0;for(let q of h.p)if(q[7]&1){let l=hypot(q[0]-q[2],q[1]-q[3]);if(l>bl){bl=l;best=q}}if(!best)return
let [X,Z,U,V,base]=best.map((v,k)=>k<4?v/100+(k%2?t.cz:t.cx):k<7?v/100:v),rot=atan2(Z-V,U-X),at=(m,yy,d)=>[(X+U)/2+m*cos(rot)+d*sin(rot),base+yy,(Z+V)/2-m*sin(rot)+d*cos(rot)]
quad(signMat(text,bg,fg),at(-w/2,y,.25),at(w/2,y,.25),at(w/2,y+w/8,.25),at(-w/2,y+w/8,.25),1,1)}
const key=(x,z)=>Math.floor((x+345)/200)+','+Math.floor((z+415)/200)
function on(x,z,fn){landmark(key(x,z),(t,g)=>fn(t,g))}
const BETON={pier:0xb9b7af,band:0xa7a59d,glass:0x38434c},HELL={pier:0xeceae4,band:0xf3f1ea,glass:0x6f8795,bay:3.3,fh:3.6,pierW:.18,bandH:.95,depth:.22}
// Universität St. Gallen auf dem Rosenberg
QUARTER_HOUSES['77480283']={wall:0xb3b1a9,roof:0x6e6d69}  // Hauptgebäude
QUARTER_HOUSES['43334440']={wall:0xb0aea6,roof:0x6e6d69}  // Bibliothek
QUARTER_HOUSES['56915671']={wall:0x4a5256,roof:0x6e7a6a}  // Institutsgebäude
QUARTER_HOUSES['452838094']={wall:0xb3b1a9,roof:0x6e6d69} // Aula
QUARTER_HOUSES['77480247']={wall:0xb6b4ac,roof:0x6e6d69}  // Mensa
QUARTER_HOUSES['916392204']={wall:0xc9cccc,roof:0x7b7e80} // Learning Center
QUARTER_HOUSES['253800885']={wall:0xb6b4ac,roof:0x6e6d69}
on(-177,-806,(t)=>{dress(t,'77480283',{...BETON,bay:4.4,fh:4,pierW:.7,depth:.5,bandH:1.1});dress(t,'452838094',{...BETON,bay:5,fh:5,pierW:.9,bandH:1.6,depth:.5});dress(t,'77480247',{...BETON,bay:4.2,fh:3.8});dress(t,'253800885',{...BETON,bay:3.6,fh:3.4})})
on(-139,-914,(t)=>{dress(t,'43334440',{...BETON,bay:3.8,fh:3.7,pierW:.5,bandH:1.2,depth:.45});dress(t,'916392204',{...BETON,pier:0x9fa3a3,band:0x8f9395,glass:0x4d6270,bay:3,fh:3.6,pierW:.2,bandH:.6,depth:.2})})
// Zentrales Institutsgebäude: dunkle Stahlrahmen, grünlich-graues Glas
on(-47,-928,(t)=>dress(t,'56915671',{pier:0x2f353a,band:0x2a3034,glass:0x6f9a98,bay:3.4,fh:3.4,pierW:.16,bandH:.55,depth:.3,top:0x30363a}))
// Olma Messen: helle Hallen mit grünem Schild
for(let id of ['42956419','421083099','421083104','421083105','125286600'])QUARTER_HOUSES[id]={wall:0xcfd1cd,roof:0x8d9093}
on(561,-838,(t)=>sign(t,'42956419','OLMA MESSEN','#1e5b3a','#ffffff',14,6))
on(411,-794,(t)=>sign(t,'421083099','OLMA MESSEN','#1e5b3a','#ffffff',12,6))
// Kantonsspital St. Gallen: helle Bänder
for(let id of ['480275859','1309121837','480275863','480275862','480275861','480275864','125286605','220600265','480275860','125286570','1329719837'])QUARTER_HOUSES[id]={wall:0xe0ddd3,roof:0x9a9c98}
QUARTER_HOUSES['89580409']={wall:0xe2dccb,roof:0x8f5a48}
on(752,-770,(t)=>{dress(t,'480275859',HELL);dress(t,'1309121837',HELL)})
on(722,-660,(t)=>{dress(t,'480275863',HELL);dress(t,'480275861',HELL)})
on(779,-702,(t)=>{dress(t,'480275864',HELL);dress(t,'480275862',HELL)})
on(758,-573,(t)=>dress(t,'1329719837',HELL))
// Konzert und Theater (Stadttheater, 1968, Sichtbeton) und Kunstmuseum
QUARTER_HOUSES['33118383']={wall:0xbab8b1,roof:0x6e6d69}
QUARTER_HOUSES['125066644']={wall:0xd9c9a3,roof:0x6c7a72}
on(264,-278,(t)=>dress(t,'33118383',{pier:0xbdbbb4,band:0xb6b4ad,glass:0x2a3338,bay:9,fh:6.5,pierW:6.2,bandH:3.4,depth:.35,cap:1.2}))
// Kirchen
QUARTER_HOUSES['89585097']={wall:0xcfc2a3}       // St. Leonhard
QUARTER_HOUSES['125286545']={wall:0xe8dfc9}      // Sankt Fiden
QUARTER_HOUSES['94840664']={wall:0xdcd4c4,roof:0x8a6a58} // St. Maria Neudorf
}
