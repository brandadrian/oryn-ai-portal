// SANGAL ONE · Gebäude, Ladenfronten, Strassen und Wiesen aus den OSM-Daten

function surface(x,z,u,v,H,id,dir){
let a=atan2(z-v,u-x),l=hypot(u-x,v-z)
function pt(t,y,d){return [x+(u-x)*t+d*sin(a)*dir,y,z+(v-z)*t+d*cos(a)*dir]}
if(l>1.6){quad(shade,pt(0,.031,.01),pt(1,.031,.01),pt(1,.031,2.1),pt(0,.031,2.1),1,1)
quad(shade,pt(0,0,.025),pt(1,0,.025),pt(1,2,.025),pt(0,2,.025),1,1)}
if(id<0)return
let count=Math.max(1,Math.round(l/10))
for(let j=0;j<count;j++){
let k=(id*7+j*3)%8,lo=j/count,hi=(j+1)/count
let base=Math.min(4.1,H*.35)
patch(unbranded,pt,id==404569239?0:k,2,4,lo,hi,0,base,.008,dir<0,.007)
patch(summerMat[2],pt,(id+j*5)%8,4,2,lo,hi,base,H,.005,dir<0)
let [mx,,mz]=pt((lo+hi)*.5,base,.12);box(mx,base,mz,l/count,.135,.385,0xbbaa99,a)
for(let f of [lo,hi]){let [xx,_,zz]=pt(f,H/2,.065);box(xx,H/2,zz,.095,H,.105,0x73685c,a)}
let [xx,_,zz]=pt((hi+lo)/2,H,.14);box(xx,H,zz,l/count,.19,.56,0x554b40,a)
}
}
let unbranded=mat(picture('generic'))
const storeIDs={'311107303:2':0,'404569227:1':1,'311107328:7':2,'311107322:1':3,'311107322:3':3,'310025499:2':6,'396666851:2':7,'311107310:3':8,'311107333:2':9,'404569192:1':10,'404569179:1':11,'404569178:2':12,'311107327:1':13,'404569224:1':14}
let summerMat=['shops','shops2','upper','produce'].map(k=>mat(picture(k)))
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
function shopFront(x,z,u,v,H,dir,kind){
let a=atan2(z-v,u-x),l=hypot(u-x,v-z),rot=a+(dir<0?PI:0)
function pt(q,h,d){return [x+(u-x)*q+d*sin(rot),h,z+(v-z)*q+d*cos(rot)]}
function part(q,y,f,w,h,d,c){let [X,_,Z]=pt(q,y,f);box(X,y,Z,w,h,d,c,rot)}
let h=Math.min(H*.42,Math.max(3.85,Math.min(l*.46,5.36))),top=[0,1,2,2,5,5,4,0,5,2,1,2,7,4,0][kind]
let mrg=Math.max(0,(1-10/l)*.5)
patch(summerMat[kind>>3],pt,kind%8,2,4,mrg,1-mrg,0,h,.025,dir<0,.006)
if(mrg)for(let end of [0,1-mrg]){
patch(unbranded,pt,kind==6?4:1,2,4,end,end+mrg,0,h,0,dir<0)
part(end==0?mrg:1-mrg,h/2,.05,.21,h,.18,0xaea692)}
let N=Math.max(1,Math.round(l/9))
for(let j=0;j<N;j++)patch(summerMat[2],pt,top,4,2,j/N,(j+1)/N,h,H,0,dir<0)
for(let t of [0,1])part(t,H/2,.06,.11,H,.14,0x6d6760)
part(.5,H,.08,l+.24,.24,.48,0x554c44)
part(.5,h,.08,l,.16,.34,0xcbbfaa)
part(.5,.08,.12,l,.15,.26,0x857a6c)
if([0,1,7,10,11,8].includes(kind)){
for(let j=0;j<3*N;j++){let [X,_,Z]=pt((j+.5)/(3*N),h+(H-h)*.072,.03);floral(X,Z,h+(H-h)*.072,rot,Math.min(1.45,l/5))}
}
if([1,7,8,10,14].includes(kind)){
let c=kind==8?0x174e3c:kind==1?0x8a2131:0xe9d7ac
let y=h-.79
quad(awning(c),pt(.01,y-.27,1.08),pt(.99,y-.27,1.08),pt(.99,y,.03),pt(.01,y,.03),1,1)
part(.5,y-.34,1.07,.98*l,.15,.05,c)
}
if(kind==0||kind==8||kind==9){
let [X,Y,Z]=pt(.78,h+.28,.55)
part(.78,Y+.52,.55,.05,.065,1.18,0x292b2d)
let label=kind==0?'Kuhn':kind==8?'★':'H&M'
let mm=mat(tex(256,256,(g,f)=>{f(0,0,256,256,kind==8?'#004833':kind==0?'#b51c26':'#fceddd');g.fillStyle=kind==9?'#bc1b2a':'white';g.font='italic bold 87px Georgia';g.textAlign='center';g.fillText(label,128,160)}))
for(let i of [-1,1]){let o=mesh(new T.PlaneGeometry(.94,.94),mm,X+i*.05*cos(rot),Y,Z-i*.05*sin(rot));o.rotation.y=rot+i*PI/2}
}}
let covers=new Map
function awning(c){if(!covers.has(c))covers.set(c,mat(null,c));return covers.get(c)}
let blocks=[],roads=[],paths=[],trim=0xc4b59e
for(let [id,p,b,h,n,levels,height,area] of data){
if(p.every(([x,z])=>x< -385||x>255||z< -460||z>295))continue
if(b&&b!='roof'){
let [X,Z]=p[0],cat=b=='cathedral',church=b=='church',cl=X>-75&&X<125&&Z>40&&Z<215,fl=cl?3:Math.min(7,+levels||Math.floor(3+rand()*3)),H=cat?23:church?19:cl?12:Math.min(29,parseFloat(height)||fl*3.45),m=cat||church?nave:cl?abbey:pick(fac),s=pick(shops),shop=!cl&&!cat&&!church&&rand()<.73
if(id==310560133){blocks.push(p);continue}
if(id==99877754){H=8.2;shop=false;m=abbey;fl=2}
if(id==310560133){H=3.4;shop=true;fl=1}
if(id==729386769)H=12.9;if(id==404569239)H=13.5
blocks.push(p)
let cx=0,cz=0;for(let [x,z] of p){cx+=x/p.length;cz+=z/p.length}
fill(p,H,roof)
for(let j=1;j<p.length;j++){
let [x,z]=p[j-1],[u,v]=p[j],l=hypot(x-u,z-v),a=atan2(z-v,u-x),w=Math.max(1,Math.round(l/(cat?5:3.1))),y=shop?H/fl:0
if(l<.01)continue
let normal=p.reduce((sum,[a,b],i)=>i?sum+p[i-1][0]*b-p[i-1][1]*a:sum,0)>0?-1:1
let kind=storeIDs[id+':'+j]
if(kind!==undefined){
H=Math.max(H,10.2)
shopFront(x,z,u,v,H,normal,kind)
tri(roof,[x,H,z],[u,H,v],[cx,H+4,cz],[0,0,l/4,0,l/8,1.6]);continue}
let usePhoto=!cat&&!cl&&!church&&id!=99877754&&id!=310560133&&id!=729386769&&(id!=404569239||j!=2)&&l>3.0&&H>7&&H<30
surface(x,z,u,v,H,usePhoto?(id==404569239?5:+id):-1,normal)
if((id==309961308&&j>=3&&j<=5)||(id==310025500&&(j==1||j==12))){
let mc=id==309961308
let [X,Z]=mc?p[5]:p[1],[U,V]=mc?p[2]:p[11]
if(j==(mc?5:1)){
let ax=mc?1:-1
let point=(q,y)=>[X+q*(U-X),y,Z+q*(V-Z)+ax*.45]
let x1=mc?22:1158,x2=mc?462:1660,by=mc?724:670,ey=mc?682:726
for(let i=0;i<15;i++){
let vert=(q,h)=>point(q,h*H),uv=(q,h)=>[(x1+(x2-x1)*q)/1672,1-((1-h)*(by+(ey-by)*q)+h*(mc?45+111*q:165-115*q))/941]
let l=i/15,r=(i+1)/15
tri(shopsBohl,vert(l,0),vert(r,0),vert(r,1),[...uv(l,0),...uv(r,0),...uv(r,1)])
tri(shopsBohl,vert(l,0),vert(r,1),vert(l,1),[...uv(l,0),...uv(r,1),...uv(l,1)])}
}
continue}
let falk=id==729386769&&j==3,book=id==404569239&&j==2
if(falk||book){
let B=(s,y)=>[x+(u-x)*s,y,z+(v-z)*s]
if(falk)panel(16,B(0,0),B(1,0),B(1,H),B(0,H),[7,774,493,758,448,200,27,172])
else{for(let q=0;q<3;q++){panel(3,B(q/3,0),B((q+1)/3,0),B((q+1)/3,5.6),B(q/3,5.6),[594,361,700,361,697,257,583,257]);panel(3,B((q+1)/3,5.6),B(q/3,5.6),B(q/3,H),B((q+1)/3,H),[419,230,550,222,555,6,429,9])}
function rail(t,h,d,w,height,depth,c){let [X,_,Z]=B(t,h);box(X+normal*d*sin(a),h,Z+normal*d*cos(a),w,height,depth,c,a)}
rail(.5,5.5,.29,l+.3,.28,.77,0xb6a898)
rail(.5,6.54,.64,l,.069,.066,0x272728)
for(let j=0;j<54;j++)rail(j/54,6,.64,.034,1.04,.04,0x343336)
for(let j=0;j<4;j++)rail(j/3,2.7,.08,.23,5.4,.25,0xb9ac94)
}
continue}
if(cat&&l>5){let k=Math.round(l/4.8),B=(q,y)=>[x+(u-x)*q/k,y,z+(v-z)*q/k];for(let s=0;s<k;s++)panel(2,B(s,0),B(s+1,0),B(s+1,H),B(s,H),[569,418,630,418,619,224,556,237]);continue}
if(id!=99877754&&!cat&&!cl&&!church&&l>6&&l<18&&Math.abs(x)<235&&z<50&&z>-310){
let midX=(x+u)/2,midZ=(z+v)/2
function stud(xx,y,zz,w,h,d,col){box(midX+xx*cos(a)+zz*sin(a),y,midZ-xx*sin(a)+zz*cos(a),w,h,d,col,a)}
if(!usePhoto&&(+id+j)%3===0&&id!=404569239){
stud(0,6.9,0,2.16,5.8,1.8,0xa48c6c)
for(let side of [-1,1]){
for(let y of [5.7,8.22])for(let i of [-1,0,1]){stud(i*.65,y,side*.92,.53,1.79,.1,0x30404a);stud(i*.65,y,side*.99,.54,.06,.06,0xebe4cc);stud(i*.65,y,side*.99,.05,1.8,.06,0xebe4cc)}
for(let y of [4.15,6.94,9.64])stud(0,y,side*.91,2.46,.23,.37,0x66503d)
stud(0,9.95,side*.51,2.64,.34,1.5,0x424b46)
for(let i of [-1,1])stud(i*.78,3.82,side*.5,.3,.58,.84,0x836751)
}}
if(midX<-49&&midX>-178&&Math.abs(midZ+.85*midX+72)<10){
for(let side of [-1,1]){stud(0,6,side*1,.09,.09,2.3,0x43413d);stud(0,5.1,side*1.15,.055,1.75,1.7,0xb01620);stud(0,5.1,side*1.15,.077,1.08,.33,0xfffdf0);stud(0,5.1,side*1.15,.077,.33,1.08,0xfffdf0)}}
if(Math.abs(midZ+40)<12&&midX>0&&midX<130&&j%2){
for(let side of [-1,1]){stud(0,4.5,side*.72,.1,.09,1.5,0x232829);stud(0,4.05,side*1.25,.44,.75,.44,0x30302e);stud(0,4.03,side*1.25,.46,.55,.46,0xffe3a6)}}
}
if(usePhoto){tri(roof,[x,H,z],[u,H,v],[cx,H+4,cz],[0,0,l/4,0,l/8,1.6]);continue}
if(y&&l>4.5){
let dir=p.reduce((sum,[a,b],i)=>i?sum+p[i-1][0]*b-p[i-1][1]*a:sum,0)>0?-1:1
let midX=(x+u)/2+dir*.08*sin(a),midZ=(z+v)/2+dir*.08*cos(a),W=Math.min(l-.2,5.4)*dir/2
let pt=(t,k)=>[midX+t*W*cos(a),y-k,midZ-t*W*sin(a)]
quad(signs[+id%12],pt(-1,.55),pt(1,.55),pt(1,.08),pt(-1,.08),1,1)}
if(y)quad(s,[x,0,z],[u,0,v],[u,y,v],[x,y,z],w,1)
quad(m,[x,y,z],[u,y,v],[u,H,v],[x,H,z],l<1.6?.12:w,cat||church?1:fl-(shop?1:0))
if(l>1.4){for(let k of [.38,H-.2])box((x+u)/2,k,(z+v)/2,l+.1,k<1?.76:.4,k<1?.16:.54,k<1?0x978d80:trim,a)
if(shop)box((x+u)/2,y,(z+v)/2,l,.22,.5,trim,a)}
if(id!=99877754&&id!=310560133&&!cl&&!cat&&!church)tri(roof,[x,H,z],[u,H,v],[cx,H+4,cz],[0,0,l/4,0,l/8,1.6])
}
}else if(h){if(n)roads.push([p,n]);if(['pedestrian','footway','steps','path','cycleway','corridor','platform'].includes(h))continue
if(h=='service'&&p.some(([x,z])=>x>-78&&x<96&&z>65&&z<151))continue;let w=h=='service'?2.1:h=='residential'?3:4
for(let j=1;j<p.length;j++){let [x,z]=p[j-1],[u,v]=p[j],a=atan2(v-z,u-x),dx=sin(a)*w,dz=-cos(a)*w;quad(street,[x+dx,0,z+dz],[u+dx,0,v+dz],[u-dx,0,v-dz],[x-dx,0,z-dz],hypot(x-u,z-v)/4,1)}
}else if(!b)fill(p,.012,grass)
}
