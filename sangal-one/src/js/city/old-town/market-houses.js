// SANGAL ONE · Häuser am Marktplatz und Bohl: Angaben für den Baukasten (face: Lage der Hauptseite), HAND: Häuser mit eigener Fassade aus market.js
Object.assign(HOUSES,{
// Nordseite Bohl
'729386769':{color:0xc3d0b8,stone:0xe9e5d6,axis:2.1,shops:['Falken Drogerie'],signColor:'#2f5f46',signText:'#f6ecd2',dormers:1,face:[-73.6,-233.3]},
'311107335':{color:0xe9e5d9,stone:0xc9c3b4,shutter:0x7e949f,axis:2.7,shops:['Scala','Hecht'],signColor:'#54595c',face:[-51.6,-225.3]}, // Hecht
'309961308':{color:0xdcdad4,stone:0xa9a7a1,axis:3.9,group:3,shops:['Markt am Bohl'],signColor:'#2a2c2a',face:[-5,-225.7]},
'309961306':{color:0xe4e3de,stone:0xb9b7b0,axis:2.5,shops:['Holy Cow!'],signColor:'#3b3f42',face:[29,-225]},
// Nordseite Marktplatz
'311104310':{color:0xd5cdbb,stone:0xbfb6a3,axis:2.15,shops:['House of Jeans'],signColor:'#33363a',face:[-94,-214]},
'311104322':{color:0xc6cec6,stone:0xa9afa6,shutter:0x5a6b66,axis:2.4,shops:[''],signColor:'#3f4a46',face:[-115.7,-201]},
'311104323':{color:0xece9df,stone:0xb9b4a6,shutter:0x6f7f7a,axis:2.6,dormers:2,shops:['Kiosk-shop'],awning:0xd8d2c4,face:[-125.7,-193.8]},
'311104318':{color:0xb9c7b5,stone:0xe2ddcd,axis:2.3,dormers:1,shops:['Löwen Apotheke'],signColor:'#2f6a4a',face:[-132,-189]},
'311073801':{color:0xe5decc,stone:0xbab19c,axis:2.5,hood:true,dormers:3,shops:['Frischknecht'],signColor:'#2f3f46',face:[-147.5,-179.6]},
// Ecke Metzgergasse und Goliathgasse
// Südseite Bohl
'310025500':{color:0xb7b8b6,stone:0x8e9092,axis:3.4,group:3,shops:['Coop City'],signColor:'#2b2d30',signText:'#f0562a',awning:0x3c4043,face:[-14,-192]},
'310025494':{color:0xe4dccb,stone:0xcfc5b0,axis:2.2,shops:['US-MEX'],signColor:'#3a3532',signText:'#e2553a',face:[-33,-190.5]},
'310025499':{color:0x8f979b,stone:0x6c7377,axis:3.6,group:3,shops:['Läderach'],signColor:'#3b2417',signText:'#ecd9b0',face:[-53.5,-177]},
'314260161':{color:0xd6c296,stone:0xc4b088,axis:2.4,shops:[''],signColor:'#4a463c',face:[-117,-138.5]},
// Beim Karlstor: helle Bauten mit Schieferdach
'131608045':{color:0xf1efe8,stone:0xb7b4a6,axis:3,shop:false,face:[146,67]},
'131608040':{color:0xefede6,stone:0xb7b4a6,axis:3.2,shop:false,face:[136,107]},
'131608047':{color:0xefece2,stone:0xb7b4a6,axis:2.6,shop:false,face:[145,135]},
'131608033':{color:0xf1efe8,stone:0xb7b4a6,axis:3,shop:false},
'131608031':{color:0xf1efe8,stone:0xb7b4a6,axis:3,shop:false,face:[145,91]},
// Roter Platz: Restaurant mit blauen Läden, Eckhaus Schreinerstrasse, Warenhaus
'145470773':{color:0xe8d5a6,stone:0xa39b90,shutter:0x8399c2,axis:2.6,shops:['Rubens'],signColor:'#a8242a',awning:0xe9e6de,face:[-292.4,256.5]},
'145470794':{color:0xe3d6cd,stone:0xcfc0b5,axis:2.5,hood:true,shop:false,face:[-307,230]},
'145470814':{color:0xe3d6cd,stone:0xcfc0b5,axis:2.5,hood:true,shops:['Cler Bank'],signColor:'#2b2d30',face:[-328,200]},
'145470783':{color:0xcbc2b6,stone:0xb7ada0,axis:3,hood:true,shops:['Globus'],signColor:'#3d4042',face:[-310.5,197.7]},
// Kantonsschule am Burggraben, Altbau
'33121719':{color:0xe9e4d6,stone:0xbab4a4,axis:3.1,w:1.25,h:2.1,hood:true,kind:'city',shop:false,floors:3}
})
// Bruchstein mit warmen und grauen Steinen, lagig gemauert
const rubble=placed(tex(512,512,(g,f)=>{let r=dice(4711);f(0,0,512,512,'#6f6a60')
for(let y=0;y<512;){let h=13+r()*21;for(let x=-r()*40;x<512;){let w=18+r()*52,l=92+r()*74,k=r(),d=h*(r()*.3);g.fillStyle=`rgb(${l*(k<.25?1.14:1)|0},${l*(k<.25?1:.98)|0},${l*(k<.25?.78:.9)|0})`
for(let X of [x,x-512]){g.beginPath();g.moveTo(X+2,y+2+d*.4);g.lineTo(X+w*.5,y+1);g.lineTo(X+w-2,y+3);g.lineTo(X+w-1,y+h-3-d*.5);g.lineTo(X+w*.45,y+h-1);g.lineTo(X+1,y+h-2);g.fill()}
f(x+4,y+3,w-9,2,'#ffffff18');x+=w}y+=h}grain(g,26)}),0xf0e6d2)
const slateRoof=mat(roof.map,0x6a6360),sandstone=placed(plasterTex(22,true),0xdcc69b);slateRoof.userData.placed=true
const schiefer=placed(plasterTex(30),0x686b6d)
// own: Fassade kommt aus market.js. Schlüssel: Haus oder Haus:X-Mitte
const HAND={'33118382':{wall:placed(plasterTex(12),0xf1eadb),roof:slateRoof,own:true},'99877754':{wall:whiteWall,own:true},'131608031:147':{wall:rubble,roof:slateRoof,own:true},'131608031':{roof:slateRoof},'131608045':{roof:slateRoof},'131608040':{roof:slateRoof},'314260160':{wall:sandstone,own:true},'309961305':{wall:placed(plasterTex(14),0xf1ebdc),own:true},
// Aus oldtown-details.js: UBS-Palast, Geschäftshaus am Broderbrunnen, Textilmuseum; St. Mangen mit grüngrauem Helm
'290512542':{wall:placed(plasterTex(20,true),0xb9b1a1),roof:schiefer,own:true},'295062461':{wall:placed(null,0xd9dcdc),own:true},'295062463':{wall:placed(plasterTex(16),0xbd7c5e),roof:schiefer,own:true},'109648925':{wall:placed(plasterTex(14),0xf1eee6),helm:placed(plasterTex(18),0x5c7268)},
 // Roter Platz und Umgebung
 '145470796':{wall:placed(plasterTex(16),0xb9b4ac),own:true},'1527':{wall:placed(plasterTex(12),0xd3d4d5),own:true}}
