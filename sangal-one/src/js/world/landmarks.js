// SANGAL ONE · Kathedrale, Türme und Waaghaus von Hand
let gold=0xe4b85e,copper=0x394c4c
let angle=.31
function front(u,y,depth){return [31.55+u*sin(angle)+depth*cos(angle),y,132.9+u*cos(angle)-depth*sin(angle)]}
const frontRot=angle+PI/2
function frontBand(y,Y,w,d){quad(churchWall,front(w,y,d),front(-w,y,d),front(-w,Y,d),front(w,Y,d),w/2,(Y-y)/4)}
frontBand(0,21,15,3.15);frontBand(21,30,5.7,2.4);frontBand(30,34,5.4,2.4)
for(let k=0;k<8;k++)frontBand(34+k,35+k,5.3-k*.6,2.4)
churchWindow(...front(0,13.5,3.15),frontRot,2.8,8);churchWindow(...front(0,25.5,2.4),frontRot,2.2,5.6)
for(let u of [-10,10]){churchWindow(...front(u,14,3.15),frontRot,2.1,7.5);churchWindow(...front(u,5.2,3.15),frontRot,1.7,4.2)}
// Hauptportal
put('part',...front(0,3.2,3.3),frontRot,4.6,6.4,.5,0xcdbf9f);put('part',...front(0,2.5,3.42),frontRot,2.6,5,.4,0x4f3826);put('part',...front(0,6.6,3.5),frontRot,5.4,.5,1,0xd9ccae)
for(let u of [-1.9,1.9])put('part',...front(u,3,3.7),frontRot,.5,6,.5,0xe3d8bf)
for(let u of [-15,-5.1,5.1,15]){let [x,y,z]=front(u,10.5,3.13);box(x,y,z,.52,21,.46,0xae9d83,angle)}
for(let y of [.35,20.7,21.3]){let [x,_,z]=front(0,y,3.2);box(x,y,z,.8,.5,30.8,0xbaa78d,angle)}
for(let r of [-1,1]){
let [x,y,z]=front(5.1*r,28,1.5);box(x,y,z,1.4,14,2.1,0x9a846d,angle)}
let [tx,_,tz]=front(0,43,2);box(tx,43,tz,2.7,4,2.7,trim,angle);box(tx,45,tz,3,3,3,copper,angle,ball);box(tx,47,tz,.14,3,.14,gold)
function tower(x,z,A,goth=false){
function part(y,w,h,d,col,X=0,Z=0,geo=cube){box(x+X*cos(A)+Z*sin(A),y,z-X*sin(A)+Z*cos(A),w,h,d,col,A,geo)}
part(20,9.3,40,9.3,0xcbbca3);part(47,8,14,8,0xd1bea3)
for(let i of [-1,1])for(let j of [-1,1]){part(20,.84,40,.84,trim,i*4.44,j*4.44);part(47,.9,14,.9,trim,i*3.85,j*3.85)}
for(let y of [2,5,18,19,21,26,37,38,39,40,53,54])part(y,y>41?9.4:10.3,.58,y>41?9.4:10.3,y%2?0xb4a58e:0xe1d4bc)
for(let k=0;k<4;k++){let a=A+k*PI/2;if(!goth){
let at=(y,d)=>[x+d*sin(a),y,z+d*cos(a)]
churchWindow(...at(28.5,4.66),a,2.5,9);churchWindow(...at(11,4.66),a,1.9,6);churchWindow(...at(46,4.01),a,2.6,8)
let o=mesh(new T.CircleGeometry(1.7,40),clock,...at(35.4,4.72));o.rotation.y=a
continue}
let o=mesh(new T.CircleGeometry(2.54,48),clock,x+4.71*sin(a),32,z+4.71*cos(a));o.rotation.y=a
for(let [y,r,col,depth] of [[11,5,0x52473b,4.69],[44,6,0x822f30,4.08],[50,2.8,0x863432,4.08],[60,2,0x362f2a,1.44]])box(x+depth*sin(a),y,z+depth*cos(a),2.28,r,.25,col,a,ball)}
if(!goth)part(38.9,10.7,1.2,10.7,0xab9983);if(goth)part(63,10,23,10,copper,0,0,cone)
else{part(54.6,9.9,7.2,9.9,copper,0,0,ball);part(57.3,7,4,7,copper,0,0,cone);part(59.5,2.8,4,2.8,trim);part(61.6,3.5,3.8,3.5,copper,0,0,ball)}
let y=goth?75:65;part(y,.16,5,.16,gold);part(y+1,1.6,.14,.14,gold);part(y-1,.78,.78,.78,gold,0,0,ball)}
tower(22.8,124.6,.303);tower(30,144,.303);tower(14.4,.9,.34,true)
function ridge(x,z,L,W,H,a,r){function pt(u,v,y){return [x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a)]}
for(let i of [-1,1]){quad(roof,pt(-L/2,i*W/2,H),pt(L/2,i*W/2,H),pt(L/2-W*.22,0,H+r),pt(-L/2+W*.22,0,H+r),L/4,W/6);tri(roof,pt(i*L/2,W/2,H),pt(i*L/2,-W/2,H),pt(i*(L/2-W*.22),0,H+r),[0,0,W/4,0,W/8,r/3])}}
ridge(-21,152,96,32,23,.297,10);ridge(4,15,36,31,19,.34,9);ridge(70,142,68,13,12,.31,6);ridge(107,87,96,14,12,-1.26,6);ridge(51,58,78,13,12,.31,6)
box(-25,23,152,46,22,46,0x784335,0,ball)
// Waaghaus
let A=-.299
function waag(u,y,v=0){return [21.98+u*sin(A)+v*cos(A),y,-202.45+u*cos(A)-v*sin(A)]}
function step(y,Y,w){quad(whiteWall,waag(-w,y,-.16),waag(w,y,-.16),waag(w,Y,-.16),waag(-w,Y,-.16),w/2,(Y-y)/3);let [x,h,z]=waag(0,(y+Y)/2,.13);box(x,h,z,.42,Y-y,w*2,0xd5cabb,A)}
step(0,8.2,7.58)
for(let i=0;i<11;i++)step(8.2+i*.69,8.89+i*.69,7.36-i*.65)
for(let u of [-4.6,0,4.6]){let [X,Y,Z]=waag(u,2,-.16);churchWindow(X,Y,Z,A-PI/2,2.5,3.9)}
for(let [y,us] of [[6.2,[-5.4,-2.7,0,2.7,5.4]],[9.6,[-3.9,-1.3,1.3,3.9]],[12.1,[-1.4,1.4]]])for(let u of us){let [X,Y,Z]=waag(u,y,-.17);put('pane',X,Y,Z,A-PI/2,1,1.5,1);put('frame',X,Y,Z,A-PI/2,1,1.5,1,0xc9b68f);put('frameFar',X,Y,Z,A-PI/2,1,1.5,1,0xc9b68f)
for(let s of [-1,1]){let [X,Y,Z]=waag(u+s*.9,y,-.18);for(let k of ['shutter','shutterFar'])put(k,X,Y,Z,A-PI/2,.5,1.55,1,0x8c2b2b)}}
ridge(39,-197,36,15.5,8.2,A,7.4)
box(44,15,-196,3,6,3,0xcfba9a,A);box(44,18,-196,3.6,3.5,3.6,0x638378,A,ball);box(44,20,-196,1.7,5,1.7,0x557767,A,cone)
for(let [X,Z] of [[22.8,124.6],[30,144]]){
let pts=[[0,5.45],[.3,5.32],[1.5,5.06],[2.4,4.45],[2.87,3.76],[3.26,2.64],[3.74,1.87],[4.42,1.46]]
let dome=mesh(new T.LatheGeometry(pts.map(([y,r])=>new T.Vector2(r,y)),48),mat(null,0x374649),X,54.2,Z)
for(let k=0;k<16;k++)for(let j=1;j<pts.length;j++){
let a=k*PI/8,[h,r]=pts[j],[l,q]=pts[j-1],d=(q+r)/2
let o=mesh(cube,mat(null,0x697168),X+cos(a)*d,54.2+(l+h)/2,Z-sin(a)*d)
o.rotation.order='YXZ';o.rotation.y=a;o.rotation.z=atan2(q-r,h-l);o.scale.set(.1,hypot(q-r,h-l),.1)}
}
