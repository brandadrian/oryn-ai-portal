// SANGAL ONE · Szene, Kamera, Licht, Hilfsfunktionen und Grundmaterialien
const T=THREE,S=new T.Scene,C=new T.PerspectiveCamera(70,1,.14,1050),R=new T.WebGLRenderer({antialias:true}),PI=Math.PI,{sin,cos,hypot,atan2}=Math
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
let sun=new T.DirectionalLight(0xfff0de,2.42);S.add(sun,sun.target);sun.castShadow=true;R.shadowMap.enabled=true;const TOUCH=document.documentElement.classList.contains('touch');R.shadowMap.type=TOUCH?T.PCFShadowMap:T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;sun.shadow.mapSize.setScalar(TOUCH?1024:2048);Object.assign(sun.shadow.camera,{left:-100,right:100,top:100,bottom:-100,far:400});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=TOUCH?.08:.048;sun.shadow.bias=-.00012
const stone=mat(tex(512,512,(g,f)=>{f(0,0,512,512,'#827a70');for(let y=0;y<32;y++)for(let x=-1;x<24;x++){let v=155+rand()*48;f((x+y%2*.5)*512/24,y*16,20.3,15,'rgb('+v+','+(v-6)+','+(v-15)+')')}grain(g,52)}))
stone.map.repeat.set(330,330);let floor=mesh(new T.PlaneGeometry(1600,1600),stone,-200,-.025);floor.rotation.x=-PI/2;floor.castShadow=false
let grass=mat(tex(512,512,(g,f)=>{f(0,0,512,512,'#91a74e');grain(g,98)})),street=mat(tex(256,256,(g,f)=>{f(0,0,256,256,'#686662');grain(g,48)}))
let roof=mat(tex(256,256,(g,f)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){f(16*x,16*y,16,16,pick(['#904b35','#854430','#894c38','#874936']));f(16*x,16*y,16,2,'#432818')}grain(g,30)}))
let loader=new T.TextureLoader
function picture(n){let t=loader.load(images[n],()=>R.shadowMap.needsUpdate=true);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=document.documentElement.classList.contains('touch')?2:8;return t}
sky.material.map=picture('sky');sky.rotation.y=2.6
stone.map=picture('patterned_cobblestone');stone.map.repeat.set(548,548);stone.color.setRGB(2,2.03,2.08)
stone.normalMap=picture('patterned_cobblestone-n');stone.normalMap.colorSpace=T.NoColorSpace;stone.normalMap.repeat.copy(stone.map.repeat);stone.normalScale.set(.48,.48);stone.roughness=.76
grass.map=picture('leafy_grass');grass.color.setRGB(.74,1.42,.58)
let abbeyPaving=mat(picture('cobblestone_square'));abbeyPaving.normalMap=picture('cobblestone_square-n');abbeyPaving.normalMap.colorSpace=T.NoColorSpace;abbeyPaving.normalScale.set(.54,.54)
let square=mesh(new T.PlaneGeometry(199,85),abbeyPaving,19,-.012,112);abbeyPaving.color.setRGB(1.23,1.2,1.16);square.rotation.x=-Math.PI/2;square.castShadow=false;abbeyPaving.map.repeat.set(94,40);abbeyPaving.normalMap.repeat.set(94,40)
roof.map=picture('roof_tiles_14');roof.color.set(0xdf9c7a)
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
