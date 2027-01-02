// SANGAL ONE · Brunnen, Bänke, Marktstände, Velos; am Ende alles auf das Gelände stellen und bündeln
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
cityFurniture();marketFurniture()

buildFacades()
// Alles auf das Gelände stellen und zu Instanzen zusammenfassen
for(let [geo,list] of batches){let o=new T.InstancedMesh(geo,mat(null),list.length);list.forEach(([m,c],i)=>{m.elements[13]+=ground(m.elements[12],m.elements[14]);o.setMatrixAt(i,m);o.setColorAt(i,new T.Color(c))});o.castShadow=o.receiveShadow=true;S.add(o)}
for(let [m,[v,t]] of groups){if(!m.userData.placed)[v,t]=drape(v,t,m===street||m===grass||m===shade||m===abbeyPaving||!!m.userData.ground)
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.computeVertexNormals();let o=mesh(g,m);if(m===grass||m===street||m===shade||m===abbeyPaving||m.userData.ground)o.castShadow=false}
