// SANGAL ONE · Szene, Kamera, Licht, Hilfsfunktionen und Grundmaterialien
const T=THREE,S=new T.Scene,C=new T.PerspectiveCamera(70,1,.07,1050),R=new T.WebGLRenderer({antialias:true}),PI=Math.PI,{sin,cos,hypot,atan2}=Math
R.domElement.id='game';document.body.append(R.domElement)
onresize=()=>{C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();R.setPixelRatio(Math.min(1.5,window.devicePixelRatio));R.setSize(innerWidth,innerHeight)};onresize()
let seed=98,rand=()=>((seed=seed*16807%2147483647)/2147483647),pick=a=>a[Math.floor(rand()*a.length)]
function tex(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');fn(g,(x,y,u,v,col)=>{g.fillStyle=col;g.fillRect(x,y,u,v)},w,h);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function grain(g,k){let m=g.getImageData(0,0,g.canvas.width,g.canvas.height),a=m.data;for(let j=0;j<a.length;j+=4){let f=(rand()-.5)*k;for(let l=0;l<3;l++)a[j+l]+=f}g.putImageData(m,0,0)}
function mat(map,color=0xffffff){return new T.MeshStandardMaterial({map,color,side:T.DoubleSide})}
function mesh(geo,m,x=0,y=0,z=0,parent=S){let o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);o.castShadow=o.receiveShadow=true;return o}
let sky=mesh(new T.SphereGeometry(870,48,36),new T.MeshBasicMaterial({side:T.BackSide,map:tex(2048,1024,(g,f)=>{
let grad=g.createLinearGradient(0,130,0,525);grad.addColorStop(0,'#285891');grad.addColorStop(.68,'#90b9de');grad.addColorStop(1,'#fff3dc');f(0,0,2048,1024,grad)
for(let i=0;i<80;i++){let x=rand()*2048,y=rand()*360+130;for(let j=0;j<90;j++){let a=x+rand()*160,b=y+rand()*24,r=rand()*45+4,l=g.createRadialGradient(a,b,0,a,b,r);l.addColorStop(0,'#fffdf524');l.addColorStop(1,'#ffffff00');f(a-r,b-r,r*2,r*2,l)}}})}));sky.castShadow=false
S.fog=new T.FogExp2(0xe7e3dc,.0034);sky.material.fog=false
S.add(new T.HemisphereLight(0xe3ecff,0xeadcc6,1.65))
let sun=new T.DirectionalLight(0xfff0de,2.42);S.add(sun,sun.target);sun.castShadow=true;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-100,right:100,top:100,bottom:-100,far:400});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.048;sun.shadow.bias=-.00012
const stone=mat(tex(512,512,(g,f)=>{f(0,0,512,512,'#827a70');for(let y=0;y<32;y++)for(let x=-1;x<24;x++){let v=155+rand()*48;f((x+y%2*.5)*512/24,y*16,20.3,15,'rgb('+v+','+(v-6)+','+(v-15)+')')}grain(g,52)}))
stone.map.repeat.set(330,330);let floor=mesh(new T.PlaneGeometry(1600,1600),stone,-200,-.025);floor.rotation.x=-PI/2;floor.castShadow=false
let grass=mat(tex(512,512,(g,f)=>{f(0,0,512,512,'#91a74e');grain(g,98)})),street=mat(tex(256,256,(g,f)=>{f(0,0,256,256,'#686662');grain(g,48)}))
let roof=mat(tex(256,256,(g,f)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){f(16*x,16*y,16,16,pick(['#904b35','#854430','#894c38','#874936']));f(16*x,16*y,16,2,'#432818')}grain(g,30)}))
function wall(c,sh,church=false,shop=false){return mat(tex(256,320,(g,f)=>{
f(0,0,256,320,c);f(0,0,256,23,'#45352633');f(0,312,256,8,'#45352622')
if(sh)for(let x of [20,188]){f(x,57,48,174,sh);for(let i=0;i<25;i++)f(x+3,60+i*6.6,42,2,'#0003')}
if(church){g.fillStyle='#cfc4af';g.beginPath();g.arc(128,75,61,Math.PI,2*Math.PI);g.fill();g.fillStyle='#34404a';g.beginPath();g.arc(128,75,46,Math.PI,2*Math.PI);g.fill()}
let w=shop?216:98,x=128-w/2
f(x-9,59,w+18,184,'#62534277');f(x-6,51,w+12,181,'#e7dfcc');f(x,57,w,169,'#39332d')
let l=g.createLinearGradient(0,60,0,226);l.addColorStop(0,'#202732');l.addColorStop(.24,'#74848d');l.addColorStop(.65,'#3c464b');l.addColorStop(1,'#262625');f(x+5,64,w-10,158,l)
for(let i=0;i<4;i++)f(x+6+w*i/5,66,rand()*16,152,'#fff1')
for(let i=1;i<4;i++){f(x,60+40*i,w,3,'#cec7b7');f(x+w*i/4,60,3,166,'#cec7b7')}
f(125,60,6,166,'#ece4d3');f(x-14,236,w+28,10,'#36281f66');f(x-14,229,w+28,9,'#fff4df')
if(shop){f(0,0,256,52,'#303637');g.fillStyle='#fff4dc';g.font='bold 19px Georgia';g.textAlign='center';g.fillStyle='#c5ab78';g.fillRect(0,45,256,2);f(0,241,256,79,'#786f64')}
grain(g,17)}))}
let fac=['#efe3ca','#f4eedf','#d4c9b6','#d9a98d','#e7ca99','#bec6c1','#ead2bf','#f4f0e5'].map((c,i)=>wall(c,['#334a40',null,'#693431'][i%3])),abbey=wall('#f7f1df'),nave=wall('#efe9dd',null,true),shops=Array.from({length:4},()=>wall('#c3b399',null,false,true))
let loader=new T.TextureLoader
function picture(n){let t=loader.load(images[n],()=>R.shadowMap.needsUpdate=true);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
sky.material.map=picture('sky');sky.rotation.y=2.6
stone.map=picture('patterned_cobblestone');stone.map.repeat.set(548,548);stone.color.setRGB(2,2.03,2.08)
stone.normalMap=picture('patterned_cobblestone-n');stone.normalMap.colorSpace=T.NoColorSpace;stone.normalMap.repeat.copy(stone.map.repeat);stone.normalScale.set(.48,.48);stone.roughness=.76
grass.map=picture('leafy_grass');grass.color.setRGB(.74,1.42,.58)
let abbeyPaving=mat(picture('cobblestone_square'));abbeyPaving.normalMap=picture('cobblestone_square-n');abbeyPaving.normalMap.colorSpace=T.NoColorSpace;abbeyPaving.normalScale.set(.54,.54)
let square=mesh(new T.PlaneGeometry(199,85),abbeyPaving,19,-.012,112);abbeyPaving.color.setRGB(1.23,1.2,1.16);square.rotation.x=-Math.PI/2;square.castShadow=false;abbeyPaving.map.repeat.set(94,40);abbeyPaving.normalMap.repeat.set(94,40)
roof.map=picture('roof_tiles_14');roof.color.set(0xdf9c7a)
let shopsBohl=mat(picture('bohl'));shopsBohl.color.setRGB(1.14,1.14,1.14);let photos={};for(let n of [1,2,3,10,16]){photos[n]=mat(picture(n));photos[n].color.setRGB(1.26,1.24,1.2)}
function panel(n,a,b,c,d,pts){let [w,h]=({1:[450,600],2:[720,540],3:[720,480],10:[500,465],16:[500,827],18:[350,233]})[n],u=pts.map((v,i)=>i%2?1-v/h:v/w)
tri(photos[n],a,b,c,u.slice(0,6));tri(photos[n],a,c,d,[...u.slice(0,2),...u.slice(4)])}
function face(n,x,z,A,w,y,Y,uv){let f=(i,h)=>[x+i*w*.5*cos(A),h,z-i*w*.5*sin(A)];panel(n,f(-1,y),f(1,y),f(1,Y),f(-1,Y),uv)}
let groups=new Map
function tri(m,a,b,c,u=[0,0,1,0,1,1]){if(!groups.has(m))groups.set(m,[[],[]]);let [v,t]=groups.get(m);v.push(...a,...b,...c);t.push(...u)}
function quad(m,a,b,c,d,w,h){tri(m,a,b,c,[0,0,w,0,w,h]);tri(m,a,c,d,[0,0,w,h,0,h])}
function fill(p,y,m){for(let t of T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])){let q=t.map(i=>p[i]);tri(m,...q.map(([x,z])=>[x,y,z]),q.flat().map(v=>v/5))}}
let cube=new T.BoxGeometry(),batches=new Map
function box(x,y,z,w,h,d,color,a=0,geo=cube){if(!batches.has(geo))batches.set(geo,[]);let o=new T.Object3D;o.position.set(x,y,z);o.rotation.y=a;o.scale.set(w,h,d);o.updateMatrix();batches.get(geo).push([o.matrix,color])}
let signs=['CAFÉ','BOUTIQUE','U H R E N','BÄCKEREI','ATELIER','BÜCHER','TEXTIL','APOTHEKE','CHOCOLATERIE','KONDITOREI','KAFFEEHAUS','BRASSERIE'].map((n,i)=>mat(tex(512,64,(g,f)=>{f(0,0,512,64,['#273334','#452933','#2d373b','#233f36'][i%4]);g.fillStyle='#fff2d3';g.font='bold 32px Georgia';g.textAlign='center';g.fillText(n,256,44)})))
const cells=Array.from({length:8},(_,i)=>[(i%4)*.25+.004,i<4?.005:.507,(i%4+1)*.25-.004,i<4?.493:.995])
let shade=mat(tex(64,128,(g,f)=>{let k=g.createLinearGradient(0,0,0,128);k.addColorStop(0,'#1c141000');k.addColorStop(.65,'#21171222');k.addColorStop(1,'#20171498');f(0,0,64,128,k)}))
shade.transparent=true;shade.depthWrite=false;shade.map.wrapT=T.ClampToEdgeWrapping
