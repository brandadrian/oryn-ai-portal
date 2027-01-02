// SANGAL ONE · Spielerzustand, Kollision, Minikarte
let x=-151,z=-153,a=1.06,pitch=.065,drive=false,v=0,keys={},cx=-155,cz=-154,ca=1.45,idx=5,targets=[[85,88,'Klosterplatz',2,-2.18,.286],[-36,-49,'Bärenplatz',3,-2.99,.116],[38,-40,'Spisergasse',13,1.83,.16],[-114,22,'Multergasse',15,1.61,.1],[-151,-153,'Marktplatz',17,1.06,.059],[-245,-203,'Blumenbergplatz',0,2.76,.09],[-66,-230,'Goliathgasse',16,-1.27,.32],[-33,-214,'Bohl',17,1.59,.13],[1,-208,'Waaghaus',10,1.87,.26],[81,81,'Stiftskirche',1,-2.26,.3]],sx=999,sz=999
function inside(x,z,p){let inP=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [u,w]=p[i],[r,t]=p[j];if((w>z)!=(t>z)&&x<(r-u)*(z-w)/(t-w)+u)inP=!inP}return inP}
const MONUMENTS=[[46.81,75.71,3],[-14.42,94,1.6]]
// Höhe der Füsse: auf Brücken und in Unterführungen anders als der Boden (decks.js)
function standY(){return feet()}
function hit(X,Z){return outside(X,Z)||solid(X,Z)}
function solid(X,Z){let l=levelSolid(X,Z);if(l!==null)return l;return MONUMENTS.some(([u,v,k])=>hypot(X-u,Z-v)<k)||(inCore(X,Z)?footprint(X,Z):districtSolid(X,Z))}
function blocked(X,Z){let r=drive?.9:.27;if(collisions.some(([u,v,k])=>hypot(u-X,v-Z)<k+r&&hypot(u-X,v-Z)<hypot(u-x,v-z)&&sameLevel(u,v))||!drive&&vehicleHit(X,Z,r))return true;for(let i of [-1,1])for(let j of [-1,1])if(hit(X+r*i,Z+r*j))return true;return hit(X,Z)}
function drawMap(c,large){if(large)return drawCityMap(c);let g=c.getContext('2d');g.fillStyle='#293940';g.fillRect(0,0,c.width,c.height);g.save();g.translate(79-x*1.1,79-z*1.1);g.scale(1.1,1.1);mapPieces(g,x-80,x+80,z-80,z+80,1)
function dot(X,Z,col){g.fillStyle=col;g.beginPath();g.arc(X,Z,6,0,7);g.fill()}
if(!exploring&&idx<targets.length){let [X,Z]=targets[idx],s=Math.min(1,62/hypot(X-x,Z-z));dot(x+(X-x)*s,z+(Z-z)*s,'#cafa76')}
rentalScooters.drawOnMap(g);if(!drive)dot(cx,cz,'#6bd8ff');g.translate(x,z);g.rotate(a);g.fillStyle='white';g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(0,5);g.lineTo(-7,8);g.fill();g.restore()}
