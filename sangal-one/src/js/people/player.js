// SANGAL ONE · Spielerzustand, Kollision, Minikarte
let x=-151,z=-153,a=1.06,pitch=.065,drive=false,v=0,keys={},cx=-155,cz=-154,ca=1.45,idx=5,targets=[[85,88,'Klosterplatz',2,-2.18,.286],[-36,-49,'Bärenplatz',3,-2.99,.116],[38,-40,'Spisergasse',13,1.83,.16],[-114,22,'Multergasse',15,1.61,.1],[-151,-153,'Marktplatz',17,1.06,.059],[-245,-203,'Blumenbergplatz',0,2.76,.09],[-66,-230,'Goliathgasse',16,-1.27,.32],[-33,-214,'Bohl',17,1.59,.13],[1,-208,'Waaghaus',10,1.87,.26],[81,81,'Stiftskirche',1,-2.26,.3]],sx=999,sz=999
function inside(x,z,p){let inP=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [u,w]=p[i],[r,t]=p[j];if((w>z)!=(t>z)&&x<(r-u)*(z-w)/(t-w)+u)inP=!inP}return inP}
let bounds=blocks.map(p=>{let xx=p.map(q=>q[0]),zz=p.map(q=>q[1]);return [Math.min(...xx),Math.max(...xx),Math.min(...zz),Math.max(...zz),p]})
const MONUMENTS=[[46.81,75.71,3],[-14.42,94,1.6]],BIGMAP={u:400,w:431,k:1.08}
const wide=!!measured?.index
// Höhe der Füsse: auf Brücken und in Unterführungen anders als der Boden (decks.js)
function standY(){return wide?feet():ground(x,z)}
function hit(X,Z){if(wide)return outside(X,Z)||solid(X,Z);return X< -283||X>158||Z< -354||Z>191||solid(X,Z)}
function solid(X,Z){let l=wide?levelSolid(X,Z):null;if(l!==null)return l;return measured?MONUMENTS.some(([u,v,k])=>hypot(X-u,Z-v)<k)||(wide&&!inCore(X,Z)?districtSolid(X,Z):footprint(X,Z)):MONUMENTS.some(([u,v,k])=>hypot(X-u,Z-v)<k)||bounds.some(([l,r,t,b,p])=>X>=l&&X<=r&&Z>=t&&Z<=b&&inside(X,Z,p))}
function blocked(X,Z){let r=drive?.9:.27;if(collisions.some(([u,v,k])=>hypot(u-X,v-Z)<k+r&&hypot(u-X,v-Z)<hypot(u-x,v-z)&&(!wide||sameLevel(u,v)))||!drive&&vehicleHit(X,Z,r))return true;for(let i of [-1,1])for(let j of [-1,1])if(hit(X+r*i,Z+r*j))return true;return hit(X,Z)}
let atlas=document.createElement('canvas');atlas.width=2000;atlas.height=1364;let g=atlas.getContext('2d');g.scale(2,2);g.translate(760,400);g.fillStyle='#35474a';g.fillRect(-760,-400,1000,682)
for(let [,p,b,h,n] of data){g.beginPath();for(let q of p)g.lineTo(...q);if(!b&&h){g.strokeStyle='#829193';g.lineWidth=h=='footway'?1:4;g.stroke()}else{g.fillStyle=b?'#1a292e':'#507448';g.fill()}}
function drawMap(c,large){if(large&&wide)return drawCityMap(c);let g=c.getContext('2d'),{u,w,k}=large?BIGMAP:{u:79-x*1.1,w:79-z*1.1,k:1.1};g.fillStyle='#293940';g.fillRect(0,0,c.width,c.height);g.save();g.translate(u,w);g.scale(k,k);if(wide)mapPieces(g,x-80,x+80,z-80,z+80,1);else g.drawImage(atlas,-760,-400,1000,682)
if(large){g.strokeStyle='#cafa7699';g.lineWidth=2;g.strokeRect(-283,-354,441,545);g.font='bold 15px Arial';g.fillStyle='white';for(let [i,[X,Z,N]] of targets.entries()){if(i==9)continue;g.shadowBlur=4;g.shadowColor='black';g.fillText((i+1)+' '+N,X+(i==1?-81:i==2?1:-30),Z+(i==7?19:i==6?-9:0))}g.fillText(document.documentElement.classList.contains('touch')?'Ort antippen und hinspringen':'Klick   Hinspringen       1 – 9   Ort besuchen       M   Zurück',-275,-360)}
function dot(X,Z,col){g.fillStyle=col;g.beginPath();g.arc(X,Z,6,0,7);g.fill()}
if(!exploring&&idx<targets.length){let [X,Z]=targets[idx],s=large?1:Math.min(1,62/hypot(X-x,Z-z));dot(x+(X-x)*s,z+(Z-z)*s,'#cafa76')}
if(!drive)dot(cx,cz,'#6bd8ff');g.translate(x,z);g.rotate(a);g.fillStyle='white';g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(0,5);g.lineTo(-7,8);g.fill();g.restore()}
