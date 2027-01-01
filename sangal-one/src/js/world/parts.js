// SANGAL ONE · Gemeinsame Bauteile: Mauerschatten, Blumen, Bildausschnitte, Storen
// Weicher Schatten am Fuss der Mauer
function wallShadow(x,z,u,v,dir){
let a=atan2(z-v,u-x),l=hypot(u-x,v-z)
function pt(t,y,d){return [x+(u-x)*t+d*sin(a)*dir,y,z+(v-z)*t+d*cos(a)*dir]}
if(l>1.6)quad(shade,pt(0,.031,.01),pt(1,.031,.01),pt(1,.031,2.1),pt(0,.031,2.1),1,1)
}
let produce=mat(picture('produce'))
let slat=new T.CylinderGeometry(.5,.5,1,10),leafGeo=new T.IcosahedronGeometry(.5,0)
function floral(X,Z,y,a,len,d=.15){
function part(i,h,f,w,H,D,col,geo=cube){box(X+i*cos(a)+f*sin(a),y+h,Z-i*sin(a)+f*cos(a),w,H,D,col,a,geo)}
part(0,0,d,len,.18,.24,0x88513a)
for(let j=0;j<len*7;j++){
let p=(rand()-.5)*len
part(p,.12,d+.06,.33,.3,.34,pick([0x35491c,0x536d28,0x587632]),leafGeo)
part(p,.06+rand()*.22,d+.19,.14,.13,.14,pick([0xe74457,0xa51c28,0xfaa4a5,0xf9eedb]),leafGeo)
}}
function patch(m,pt,cell,cols,rows,lo,hi,bot,top,offset=0,rev=false,pad=.005){
let l=cell%cols/cols+pad,r=(cell%cols+1)/cols-pad,t=1-Math.floor(cell/cols)/rows-pad,b=t-1/rows+pad*2
if(rev)[l,r]=[r,l]
let A=pt(lo,bot,offset),B=pt(hi,bot,offset),D=pt(lo,top,offset),C=pt(hi,top,offset)
tri(m,A,B,C,[l,b,r,b,r,t]);tri(m,A,C,D,[l,b,r,t,l,t])}
let covers=new Map
function awning(c){if(!covers.has(c))covers.set(c,mat(null,c));return covers.get(c)}
let blocks=[],roads=[],paths=[],trim=0xc4b59e
let ball=new T.SphereGeometry(.5,12,8),cone=new T.CylinderGeometry(.03,.5,1,8)
let clock=mat(tex(256,256,(g,f)=>{g.translate(128,128);g.fillStyle='#322d27';g.beginPath();g.arc(0,0,128,0,7);g.fill();for(let j=0;j<12;j++){g.rotate(PI/6);f(-5,-123,10,31,'#ffe790')}g.rotate(.9);f(-4,-97,8,103,'#fff');g.rotate(-2);f(-5,-65,10,70,'#fff')}))
