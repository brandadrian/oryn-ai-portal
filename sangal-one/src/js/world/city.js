// SANGAL ONE · Gebäude, Strassen und Wiesen aus den OSM-Daten (Stadt mit geschätzten Höhen)
const inArea=p=>!p.every(([x,z])=>x< -385||x>255||z< -460||z>295)
// Umrisse und Wege vorab, um Nachbarmauern und Strassenseiten zu erkennen
const outlines=data.filter(([,p,b])=>b&&b!='roof'&&inArea(p)).map(([id,p])=>{let X=p.map(q=>q[0]),Z=p.map(q=>q[1]);return [Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z),p,id]})
const ways=data.filter(([,p,b,h])=>!b&&h&&h!='platform'&&h!='corridor'&&inArea(p)).flatMap(([,p])=>p.slice(1).map((q,i)=>[...p[i],...q]))
function within(X,Z,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [u,w]=p[i],[r,t]=p[j];if((w>Z)!=(t>Z)&&X<(r-u)*(Z-w)/(t-w)+u)c=!c}return c}
function sideOf(x,z,u,v,dir,id){
let a=atan2(z-v,u-x),nx=sin(a)*dir,nz=cos(a)*dir,at=(t,d)=>[x+(u-x)*t+nx*d,z+(v-z)*t+nz*d]
let party=[.2,.5,.8].filter(t=>{let [X,Z]=at(t,.5);return outlines.some(([l,r,t,b,p,i])=>X>l&&X<r&&Z>t&&Z<b&&within(X,Z,p))}).length>1
let [X,Z]=at(.5,3),street=!party&&ways.some(([x,z,u,v])=>{let dx=u-x,dz=v-z,t=Math.max(0,Math.min(1,((X-x)*dx+(Z-z)*dz)/(dx*dx+dz*dz||1)));return hypot(x+dx*t-X,z+dz*t-Z)<8})
return {party,street}}
for(let [id,p,b,h,n,levels,height,area] of data){
if(!inArea(p))continue
if(b&&b!='roof'){
blocks.push(p)
if(id==310560133)continue
let [X,Z]=p[0],cat=b=='cathedral',church=b=='church',cl=X>-75&&X<125&&Z>40&&Z<215,scale=id==99877754,st=houseStyle(id,cl||scale)
let fl=cl?3:Math.min(7,+levels||Math.floor(3+st.r()*3)),H=cat?23:church?19:cl?12:scale?8.2:id==729386769?12.9:id==404569239?13.5:Math.min(29,parseFloat(height)||fl*3.45)
if(p.some((_,j)=>SHOP_SIGNS[id+':'+j]))H=Math.max(H,11.4)
let cx=0,cz=0;for(let [x,z] of p){cx+=x/p.length;cz+=z/p.length}
fill(p,H,roof)
let dir=p.reduce((sum,[a,b],i)=>i?sum+p[i-1][0]*b-p[i-1][1]*a:sum,0)>0?-1:1
for(let j=1;j<p.length;j++){
let [x,z]=p[j-1],[u,v]=p[j],l=hypot(x-u,z-v),a=atan2(z-v,u-x)
if(l<.01)continue
if(cat||church){churchFacade(x,z,u,v,H,dir);wallShadow(x,z,u,v,dir)}
else{let side=sideOf(x,z,u,v,dir,id);facade(x,z,u,v,H,dir,st,side,id+':'+j,!cl&&!scale);if(!side.party)wallShadow(x,z,u,v,dir)}
if(!cl&&!cat&&!church&&!scale)tri(roof,[x,H,z],[u,H,v],[cx,H+4,cz],[0,0,l/4,0,l/8,1.6])
// Fahnen in der Multergasse, Laternen in der Spisergasse
let midX=(x+u)/2,midZ=(z+v)/2
if(!cat&&!cl&&!church&&!scale&&l>6&&l<18&&Math.abs(x)<235&&z<50&&z>-310){
function stud(xx,y,zz,w,h,d,col){box(midX+xx*cos(a)+zz*sin(a),y,midZ-xx*sin(a)+zz*cos(a),w,h,d,col,a)}
if(midX<-49&&midX>-178&&Math.abs(midZ+.85*midX+72)<10){
for(let side of [-1,1]){stud(0,6,side*1,.09,.09,2.3,0x43413d);stud(0,5.1,side*1.15,.055,1.75,1.7,0xb01620);stud(0,5.1,side*1.15,.077,1.08,.33,0xfffdf0);stud(0,5.1,side*1.15,.077,.33,1.08,0xfffdf0)}}
if(Math.abs(midZ+40)<12&&midX>0&&midX<130&&j%2){
for(let side of [-1,1]){stud(0,4.5,side*.72,.1,.09,1.5,0x232829);stud(0,4.05,side*1.25,.44,.75,.44,0x30302e);stud(0,4.03,side*1.25,.46,.55,.46,0xffe3a6)}}
}}
}else if(h){if(n)roads.push([p,n]);if(['pedestrian','footway','steps','path','cycleway','corridor','platform'].includes(h))continue
if(h=='service'&&p.some(([x,z])=>x>-78&&x<96&&z>65&&z<151))continue;let w=h=='service'?2.1:h=='residential'?3:4
for(let j=1;j<p.length;j++){let [x,z]=p[j-1],[u,v]=p[j],a=atan2(v-z,u-x),dx=sin(a)*w,dz=-cos(a)*w;quad(street,[x+dx,0,z+dz],[u+dx,0,v+dz],[u-dx,0,v-dz],[x-dx,0,z-dz],hypot(x-u,z-v)/4,1)}
}else if(!b)fill(p,.012,grass)
}
