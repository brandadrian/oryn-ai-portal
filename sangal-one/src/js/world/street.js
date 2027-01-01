// SANGAL ONE · Bohl, Brunnen, Stände, Bus, Velos, Laternen; am Ende alles auf das Gelände stellen und bündeln
// Bohl
if(!measured)quad(street,[-70,.018,-219],[19,.018,-224],[18,.018,-211],[-70,.018,-207],22,3)
let canopy=mat(null,0xf3f5ed)
if(!measured)for(let j=0;j<32;j++){
let p=(k,s)=>[-37.5+k,3.4+(s?2.45:.3)*sin(PI*k/32),-209-k*.04+s*(4.5+3*sin(PI*k/32))]
quad(canopy,p(j,0),p(j+1,0),p(j+1,1),p(j,1),1,1)
let [x,y,z]=p(j,1);let arch=3.4+4.25*sin(PI*j/32);box(x,arch,z,.35,.31,.38,0xf2f1eb)
if(j%2==0)box(x,(arch+y)/2,z,.13,Math.max(.1,arch-y),.13,0xf6f4f1)
box(x,arch,z,1.14,.31,.35,0xf2f1eb,0)
box(x,y,z,1.2,.26,.22,0xe8e8df);box(x,3.41,-208.3-j*.04,.085,.14,2.2,0xe9e8e2)
if(j%5==0)box(x,1.8,-208-j*.04,.22,3.6,.22,0xf1f2ed)}
if(!measured)for(let j of [-1,1]){for(let i=-21;i<21;i++)box(-22+(i+.5)*2*cos(.06),.07,-215+j*.75-(i+.5)*2*sin(.06),2.02,.04,.1,0xaaa9a1,.06);box(-22,6,-215+j*.76,84,.04,.04,0x303234,.06)}
if(!measured)for(let j of [-39,0,15])box(j,3.6,-211,.16,7.2,.16,0x44494a)
let banner=mat(tex(768,128,(g,f)=>{f(0,0,768,128,'#293f62');g.fillStyle='#f8eee2';g.font='56px Georgia';g.textAlign='center';g.fillText('Spisergasse.ch',384,88)}))
quad(banner,[60,5.9,-38.7],[58,5.9,-30.7],[58,7.1,-30.7],[60,7.1,-38.7],1,1)
box(59,7.15,-34.7,16,.04,.04,0x242421,1.32)
let oct=new T.CylinderGeometry(.5,.5,1,8),metal=0x2a3232
function fountain(x,z,s){
for(let [d,y,h,c] of [[6,.18,.36,0x978c78],[5.85,.49,.54,0xaea394],[6,.8,.17,0xbdb3a4],[5.57,.9,.03,0x536e67],[1.4,1.25,.68,0xb0a799],[1.55,1.63,.18,0x918574],[.67,2.67,2,0xbfb49e],[.94,3.67,.18,0x948876],[.71,3.91,.32,0xbda993],[.45,4.33,.6,0x968466]])box(x,y*s,z,d*s,h*s,d*s,c,.32,oct)
for(let j=0;j<4;j++){let a=PI*j/2;box(x+cos(a)*.63*s,1.91*s,z-sin(a)*.63*s,1*s,.08*s,.08*s,metal,a);box(x+cos(a)*1.08*s,1.36*s,z-sin(a)*1.08*s,.03,1.09*s,.03,0xa1cad0)}
}
fountain(46.81,75.71,1);fountain(-14.42,94,.54)
for(let [x,z] of [[83,128.62],[91.9,125.6],[88.74,126.48],[95.18,124.55],[98.38,123.45],[101.5,122.61],[34.66,70.97],[30.95,72.03]]){
for(let j=0;j<5;j++){box(x+.04*j,.49,z+.12*j,2,.045,.098,0x73543b,.32);box(x+.18,.63+j*.093,z+.54,2,.075,.055,0x79573c,.32)}
for(let j of [-.74,.74])box(x+j,.24,z+.22-.33*j,.09,.48,.44,metal,.32)}

plantTrees()
function planter(x,z,h=.98){
box(x,h*.34,z,.73,h*.68,.73,0x7c6350,.4,slat)
box(x,h*.66,z,.77,.08,.77,0x58483e,.4,slat)
for(let j=0;j<10;j++)box(x+rand()*.5-.25,h*.79+rand()*.3,z+rand()*.5-.25,.41,.5,.41,pick([0x497331,0x35531d,0x64892c]),0,leafGeo)
for(let j=0;j<14;j++)box(x+rand()*.76-.38,h*.88+rand()*.32,z+rand()*.76-.38,.12,.11,.12,pick([0xcb3751,0xf1e2bc,0xe3527b]),0,leafGeo)
collisions.push([x,z,.32])
}
const umbrella=new T.CylinderGeometry(.07,.5,1,10),chairMetal=0x2b3436
function terrasse(x,z,shade=true,c=0xfff7df,black=false){
let tint=black?chairMetal:0xb58862
collisions.push([x,z,.53])
box(x,.4,z,.065,.8,.065,chairMetal,0,slat)
box(x,.05,z,.47,.05,.47,chairMetal,0,slat)
box(x,.78,z,.91,.075,.91,black?chairMetal:0xe9e1cb,0,slat)
if(shade){
box(x,1.45,z,.052,2.86,.052,0xbfa075,0,slat)
box(x,2.52,z,3.42,.64,3.42,c,.28,umbrella)
box(x,2.19,z,3.42,.14,3.42,c,.28,slat)
box(x,2.89,z,.1,.11,.1,chairMetal,0,slat)}
for(let i=0;i<3;i++){
let a=i*2*PI/3+.32
function chair(p,d,y,w,h,b,c){box(x+p*cos(a)+d*sin(a),y,z-p*sin(a)+d*cos(a),w,h,b,c,a)}
chair(0,.8,.46,.45,.06,.43,tint)
for(let s of [-1,1]){chair(.19*s,.98,.46,.026,.92,.026,chairMetal);chair(.19*s,.63,.225,.026,.45,.026,chairMetal)}
for(let k=0;k<3;k++)chair(0,.98,.67+k*.093,.43,.071,.035,tint)
box(x+.32*sin(a),.86,z+.32*cos(a),.089,.102,.089,0xf7ece2,0,slat)
}}
for(let [x,z] of [[-28.4,-40.9],[-25.5,-41.5],[-22.6,-42.1],[-46.7,-109.1],[-47.4,-112.6],[-47.9,-116.1]])terrasse(x,z,false,0xffffff,true)
for(let [x,z] of [[-76,119],[-74,122.5],[-72.2,126],[-75,133],[-69.6,129.6],[-52,102],[-56.1,100],[-185,-151],[-190,-151],[-195,-151],[-92,-145],[-87,-148],[-83,-150.7]])terrasse(x,z,true,x<-150?0x984237:0xfff4d8)
for(let [x,z] of [[-18.9,-42.7],[-30.3,-40],[-37.8,-34.8],[-49.7,-29],[-48.7,-117.6],[-67,128],[-71,118],[-77,127],[-59,100],[-50,101],[-69,-10],[-101,21],[-108,27],[-117,34],[-8,42],[-175,-151],[-91,-150],[-120,-162],[-103,-173],[-29,-29],[10,-199],[5,-194],[75,132],[101,125],[-64,-175],[-40,-190]])planter(x,z)
let streetProps=[]
for(let i=0;i<8;i++){
let a=i*PI/4+.08,x=-81+6.94*sin(a),z=-182+6.94*cos(a)
function p(t,h,d){return [x+(t-.5)*5.65*cos(a)+d*sin(a),h,z-(t-.5)*5.65*sin(a)+d*cos(a)]}
quad(shopGlass,p(0,.13,.19),p(1,.13,.19),p(1,2.76,.19),p(0,2.76,.19),1.6,1)
box(x,2.94,z,5.67,.48,.18,0x365157,a)
let [xx,h,zz]=p(.01,1.55,.26);box(xx,h,zz,.15,3.1,.15,0x444a49,a)
}
box(-81,3.28,-182,16.6,.19,16.6,0x344042,.08,new T.CylinderGeometry(.5,.5,1,8))
box(-81,3.68,-182,11.4,.59,11.4,0x626969,.08,new T.CylinderGeometry(.41,.5,1,8))
function stall(x,z,a,k,col){
function p(q,y,f){return [x+(q-.5)*4.1*cos(a)+f*sin(a),y,z-(q-.5)*4.1*sin(a)+f*cos(a)]}
function part(q,y,f,w,h,d,c){let [X,_,Z]=p(q,y,f);box(X,y,Z,w,h,d,c,a)}
for(let j of [-1,1]){
let end=j==1?1:0
tri(awning(col),p(end,2.4,-1.45),p(end,3,0),p(end,2.4,1.45))
part(end,2.31,0,.055,.19,2.9,0xf9eedb)
part(end,.6,0,.09,1.1,2.14,0xa37b52)
patch(produce,(q,y)=>p(end+j*.013,y,(q-.5)*2.1),k,1,4,0,1,.61,1.12)
for(let i=0;i<4;i++)part(end,.12+i*.124,0,.124,.105,2.12,0xbf915e)
}
for(let f of [-.95,.95])for(let q of [.04,.96])part(q,1.28,f,.055,2.56,.055,0xc7b590)
for(let i of [-1,1]){
part(.5,.54,.72*i,4.05,.94,.68,0x97623a)
part(.5,.62,1.07*i,4,.63,.025,col)
for(let m of [.1,.37,.61,.9]){part(m,1.3,.9*i,.04,.53,.04,0x58442d);part(m,1.46,.9*i,.42,.27,.042,0x282a26);for(let j=0;j<3;j++)part(m,1.52-j*.06,.927*i,.21-j*.04,.009,.009,0xf5f3eb)}
for(let l=0;l<6;l++)part(l/6+.08,.78,1.092*i,.605,.03,.015,0xffedce)
patch(produce,(q,y)=>p(i>0?q:1-q,.87+y*.48,(1.14-y*.73)*i),k,1,4,0,1,0,1)
for(let j=0;j<8;j++){
let m=awning(j%2?col:0xfff3dc)
quad(m,p(j/8,2.4,1.45*i),p((j+1)/8,2.4,1.45*i),p((j+1)/8,3,0),p(j/8,3,0),1,1)
part((j+.5)/8,2.305,1.45*i,.515,.19,.026,j%2?col:0xfff3dc)
}
for(let j=0;j<5;j++){let [X,_,Z]=p(.1+.2*j,1.02,.76*i);collisions.push([X,Z,.52])}
}
}
let mcColors=[0xaa3337,0x54805c,0xb64967,0x375375]
if(!measured)for(let i=0;i<7;i++)stall(-148+i*8.45,-149-i*4.42,.48,i%4,mcColors[i%4])
if(!measured)for(let i=0;i<4;i++)stall(-135+i*8,-163-i*4.23,.48,(i+1)%4,mcColors[(i+1)%4])
function labelOutdoor(txt,bg,fg,w,h,x,y,z,a){
let m=mat(tex(512,128,(g,f)=>{f(0,0,512,128,bg);g.font='bold 64px Arial';g.textAlign='center';g.fillStyle=fg;g.fillText(txt,256,86,484)}))
let o=mesh(new T.PlaneGeometry(w,h),m,x,y+ground(x,z),z);o.rotation.y=a
}
for(let [x,z] of measured?[]:[[-35,-205],[-7,-207],[-48,-221]]){
box(x,1.92,z,.09,3.84,.09,0x4a5053)
box(x,3.35,z,1.93,.76,.13,0x303539)
for(let side of [-1,1])labelOutdoor('Marktplatz Bohl','#212c36','white',1.88,.45,x,3.46,z+side*.075,side>0?0:PI)
box(x,3.03,z,1.92,.095,.16,0xbf2031)}
const tire=new T.CylinderGeometry(.5,.5,1,24).rotateX(Math.PI/2)
function trolley(){
let a=.083,X=-94,Z=-199
function part(x,y,z,w,h,d,c,geo=cube){box(X+x*cos(a)+z*sin(a),y,Z+z*cos(a)-x*sin(a),w,h,d,c,a,geo)}
for(let [x,len] of [[-6,11.1],[4.5,9.1]]){
part(x,1.68,0,len,2.59,2.5,0xedece5)
part(x,1.94,0,len+.04,1.54,2.56,0x152229)
part(x,.995,0,len+.06,.32,2.59,0xc11c25)
part(x,3.07,0,len-.22,.32,2.29,0xe5e3d9)
for(let s of [-1,1])for(let i=0;i<6;i++){
let u=x-len/2+(i+.5)*len/6
if(s==1&&(i==1||i==4)){part(u,1.51,1.31,1.31,2.35,.04,0x151c21);for(let j of [-1,1])part(u+.31*j,1.53,1.35,.51,2,.025,0x344349)}
else{part(u,1.95,s*1.29,len/6-.09,1.31,.026,0x303d42);part(u,2.36,s*1.31,len/6-.13,.32,.03,0x425560)}
}}
for(let i=0;i<10;i++)part(-.46+i*.05,1.71,0,.042,2.4,2.48,i%2?0x414044:0x858387)
for(let x of [-9,-2.35,6.42])for(let j of [-1,1]){
part(x,.54,j*1.2,1.06,1.06,.29,0x191b1b,tire)
part(x,.54,j*1.2+.16*j,.64,.64,.05,0x898e92,tire)}
for(let j of [-1,1]){part(9.1,.65,j*.94,.1,.19,.42,0xf3ecd9);part(-11.6,.65,j*.97,.1,.23,.34,0xbd1420)}
for(let i=-11;i<=9;i++)collisions.push([X+i*cos(a),Z-i*sin(a),1.29])
labelOutdoor('1   Stephanshorn','#10181b','#ffda70',2,.4,X+9.12*cos(a),2.49,Z-9.12*sin(a),PI/2+a)
labelOutdoor('1   Stephanshorn','#10181b','#ffda70',2.45,.37,X-3.7*cos(a)+1.4*sin(a),2.37,Z+3.7*sin(a)+1.4*cos(a),a)
labelOutdoor('ST.GALLEN','#ecece7','#252927',1.94,.34,X-5.35*cos(a)+1.34*sin(a),.64,Z+5.35*sin(a)+1.34*cos(a),a)
}
if(!measured)trolley()
function cycle(X,Z,a){
let t=new T.TorusGeometry(.342,.026,6,22),rim=new T.TorusGeometry(.318,.011,4,20)
function part(x,y,z,w,h,d,c,geo=cube){box(X+x*cos(a)+z*sin(a),y,Z+z*cos(a)-x*sin(a),w,h,d,c,a,geo)}
function rod(x,y,x2,y2,d,c){
let o=new T.Object3D();o.position.set(X+(x+x2)*.5*cos(a),(y+y2)/2,Z-(x+x2)*.5*sin(a));o.rotation.order='YXZ';o.rotation.y=a;o.rotation.z=atan2(y2-y,x2-x);o.scale.set(hypot(x2-x,y2-y),d,d);o.updateMatrix();batches.get(cube).push([o.matrix,c])}
for(let i of [-.57,.57]){
part(i,.36,0,1,1,1,0x1b2225,t);part(i,.36,0,1,1,1,0xa5b1b5,rim)
for(let j=0;j<7;j++)rod(i-.31*cos(j*PI/7),.36-.31*sin(j*PI/7),i+.31*cos(j*PI/7),.36+.31*sin(j*PI/7),.004,0x6e7277)}
for(let [x,y,u,v] of [[-.57,.36,-.18,.8],[-.57,.36,0,.32],[0,.32,-.18,.92],[-.15,.77,.42,.8],[0,.32,.42,.8],[.57,.36,.35,1.01]])rod(x,y,u,v,.043,0x293f4e)
part(-.2,.955,0,.28,.055,.16,0x593c2a);part(.36,1.02,0,.04,.043,.58,0x262829)
}
cycle(-40,-34,.99);cycle(-43,-32,.98);cycle(-73,119,-1.05);cycle(-33,-197,.03);cycle(-46,-97,-1.27)
function lantern(X,Z){
box(X,1.94,Z,.079,3.89,.079,0x24282b,0,slat)
box(X,.32,Z,.19,.64,.19,0x2c3032,0,slat)
box(X,3.77,Z,.44,.07,.44,0x202427)
box(X,4.05,Z,.34,.54,.34,0xf7e3b3)
for(let i of [-1,1])for(let j of [-1,1])box(X+i*.17,4.05,Z+j*.17,.027,.57,.027,0x262829)
box(X,4.45,Z,.78,.32,.78,0x252629,PI/4,new T.CylinderGeometry(.05,.5,1,4))
box(X,4.68,Z,.1,.18,.1,0x252929,0,ball)}
if(measured){cityFurniture();marketFurniture()}
else for(let [X,Z] of [[-71,142],[-64,118],[93,95],[95,120],[6,82],[-37,-34],[-47,-83],[-49,-127.6],[-66,-157],[-93,-139]])lantern(X,Z)

buildFacades()
// Alles auf das Gelände stellen und zu Instanzen zusammenfassen
for(let [geo,list] of batches){let o=new T.InstancedMesh(geo,mat(null),list.length);list.forEach(([m,c],i)=>{m.elements[13]+=ground(m.elements[12],m.elements[14]);o.setMatrixAt(i,m);o.setColorAt(i,new T.Color(c))});o.castShadow=o.receiveShadow=true;S.add(o)}
for(let [m,[v,t]] of groups){if(measured&&!m.userData.placed)[v,t]=drape(v,t,m===street||m===grass||m===shade||m===abbeyPaving||!!m.userData.ground)
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.computeVertexNormals();let o=mesh(g,m);if(m===grass||m===street||m===shade||m===abbeyPaving||m.userData.ground)o.castShadow=false}
