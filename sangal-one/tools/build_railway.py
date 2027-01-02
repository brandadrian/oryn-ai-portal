# Erzeugt src/legacy/traffic/railway-data.js: Mittellinien beider Gleise der Appenzeller Bahn mit Höhe, Art und Haltestellen.
# Quelle: OpenStreetMap (rail-2027.txt, Wege der Relationen S20 bis S22). Aufruf: python build_railway.py
from common import *
WAY={}
for l in open(S+'/rail-2027.txt'):
    if l.startswith('way') and 'AB' in l:
        p=l.strip().split(' | ');WAY[int(p[0].split()[1])]=[tuple(map(float,q.split(','))) for q in p[-1].split()]
def chain(ids):
    out=[];kinds=[]
    for w,k in ids:
        p=WAY[abs(w)][::1 if w>0 else -1]
        if out:
            d=math.dist(out[-1],p[0]);assert d<.3,(w,d,out[-1],p[0])
            p=p[1:]
        out+=p;kinds+=[k]*len(p)
    return np.array(out),kinds
# Art: 0 Strasse, 1 eigenes Trassee, 2 Brücke, 3 Tunnel
# Richtung Trogen (rechtes Gleis), von Lustmühle her
E_=[(-120058180,1),(-120055540,1),(-120058194,1),(-576074517,1),(-414498723,1),(-414498725,3),(-576074509,1),(-576074508,2),(-414498724,1),(-576074518,1),(-993724247,1),(-1028488559,1),(587474570,1),(1028488558,1),(-99953799,1),(490946568,1),(490946567,1),(100053220,0),(996351915,0),(743659262,0),(767904740,0),(99953835,1),(788614839,1),(-94786559,1),(100067027,1)]
W_=[(-100067027,1),(-100067025,1),(-788614839,1),(-99953835,1),(-767904740,0),(996351916,0),(225000504,0),(767876521,1),(100053215,1),(99953799,1),(-1028488558,1),(587474566,1),(1028488559,1),(993724247,1),(576074518,1),(414498724,1),(576074508,2),(576074509,1),(414498725,3),(414498723,1),(576074517,1),(120058186,1),(120055540,1),(-587477040,1)]

DATA=W+'/public/data/2027/'
core=json.load(open(DATA+'city.json'));cx0,_,cz0=core['area'][:3];CT=np.fromfile(DATA+'terrain.bin','<f4').reshape(core['nz'],core['nx'])
TILES={}
def tile(i,j):
    if (i,j) not in TILES:
        f=DATA+f'tiles/t{i}_{j}.tile'
        if not os.path.exists(f):TILES[i,j]=None
        else:
            b=open(f,'rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);g=np.frombuffer(b,'<i2',1681,4+n).reshape(41,41)/100
            TILES[i,j]=h,g.copy();fit(i,j)
    return TILES[i,j]
def tri(h,i,j):
    i=min(max(i,0),h.shape[1]-1.001);j=min(max(j,0),h.shape[0]-1.001);a,b=int(i),int(j);u,v=i-a,j-b
    return float(h[b,a]+(h[b,a+1]-h[b,a])*u+(h[b+1,a]-h[b,a])*v if u+v<=1 else h[b+1,a+1]+(h[b+1,a]-h[b+1,a+1])*(1-u)+(h[b,a+1]-h[b+1,a+1])*(1-v))
def coreG(x,z):return tri(CT,(x-cx0)/core['step'],(z-cz0)/core['step'])
def fit(i,j): # wie fitToCore in districts.js
    x0,z0=-345+200*i,-415+200*j;g=TILES[i,j][1];add=[]
    if x0>260 or x0+200<-380 or z0>290 or z0+200<-450:return
    for b in range(41):
        for a in range(41):
            X,Z=x0+a*5,z0+b*5;U,V=max(-345,min(225,X)),max(-415,min(254,Z));d=math.hypot(X-U,Z-V)
            if d<30:add.append((b,a,(coreG(U,V)-tri(g,(U-x0)/5,(V-z0)/5))*(1-d/30)))
    for b,a,h in add:g[b,a]+=h
inCore=lambda x,z:-345<=x<=225 and -415<=z<=254
def ground(x,z):
    if inCore(x,z):return coreG(x,z)
    i,j=int((x+345)//200),int((z+415)//200);t=tile(i,j)
    return None if t is None else tri(t[1],(x+345-200*i)/5,(z+415-200*j)/5)
def gauss(a,s,keep=None):
    a=np.asarray(a,float);s=np.broadcast_to(s,a.shape[:1]);o=a.copy();n=len(a)
    for i in range(n):
        r=min(int(3*s[i])+1,i,n-1-i)
        if r<1:continue
        k=np.exp(-.5*(np.arange(-r,r+1)/max(s[i],.1))**2);k/=k.sum();o[i]=(a[i-r:i+r+1].T*k).sum(-1)
    return o
def build(ids):
    p,k=chain(ids);at=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];n=int(at[-1])+1;s=np.linspace(0,at[-1],n)
    q=np.c_[np.interp(s,at,p[:,0]),np.interp(s,at,p[:,1])];kind=np.array([k[min(np.searchsorted(at,v),len(k)-1)] for v in s])
    q=gauss(q,2.2)
    ok=(q[:,0]<2254)&(q[:,1]<2984);a,b=np.where(ok)[0][[0,-1]];a=max(0,a-58);b+=58;q=q[a:b+1];kind=kind[a:b+1]
    y=np.array([np.nan if v is None else v for v in (ground(*w) for w in q)]);raw=y.copy()
    near=np.convolve(kind==3,np.ones(33),'same')>0;bad=np.isnan(y)|(kind>=2)|near # am Tunnelmund springt das Gelände
    i=np.arange(len(y));y[bad]=np.interp(i[bad],i[~bad],y[~bad])
    y=gauss(y,np.where(kind==0,2.,12.));return q,y,raw,kind
# Brücke Ruckhalde: Höhe der Fahrbahn aus deck-data.js
DK=json.JSONDecoder().raw_decode((lambda t:t[t.index('DECK_DATA=')+10:])(open(W+'/src/legacy/city/deck-data.js').read()))[0]
def bridge(q,y,kind):
    d=next(k[6] for k in DK if k[0]==14 and abs(k[6][0]+13136)<9 and abs(k[6][1]-10449)<9);z=[v/10 for v in d[1::3]];h=[v/100 for v in d[2::3]]
    y=y.copy();w=np.interp(q[:,1],[z[0]-30,z[0],z[-1],z[-1]+30],[0,1,1,0])*((np.abs(q[:,0]+1315)<16)&(q[:,1]>980)&(q[:,1]<1130)&(kind!=3));return y*(1-w)+np.interp(q[:,1],z,h)*w
# Abstand zu Häusern
from PIL import Image
FP=np.array(Image.open(DATA+'footprints.png').convert('L'))>127
def seg(a,b,c,d,x,z):
    u,w=c-a,d-b;k=max(0,min(1,((x-a)*u+(z-b)*w)/(u*u+w*w or 1)));return math.hypot(a+u*k-x,b+w*k-z)
def gap(x,z):
    if inCore(x,z):
        i,j=int((x+345)*4),int((z+415)*4);r=12;B=FP[max(0,j-r):j+r+1,max(0,i-r):i+r+1];v=np.argwhere(B);return 9 if not len(v) else float(np.hypot(*(v-[min(r,j),min(r,i)]).T).min()/4)
    best=9
    for a in {int((x+345+e)//200) for e in(-3,3)}:
        for b in {int((z+415+e)//200) for e in(-3,3)}:
            t=tile(a,b)
            if not t:continue
            X,Z=(x+245-200*a)*100,(z+315-200*b)*100
            for f in [f for h in t[0]['houses'] for f in h['f']]+t[0]['over']:
                if not(min(f[::2])-300<X<max(f[::2])+300 and min(f[1::2])-300<Z<max(f[1::2])+300):continue
                for c in range(0,len(f),2):best=min(best,seg(f[c-2],f[c-1],f[c],f[c+1],X,Z)/100)
    return best
# Haltestellen: Name, Mitte des Zuges auf beiden Gleisen, Perronseite je Gleis (1 rechts, -1 links in Fahrtrichtung), Art (0 schon gebaut, 1 Kante in der Strasse, 2 Perron)
STOPS=[('Lustmühle',(-1336,2704),1,2),('Riethüsli',(-735,1459),0,2),('Güterbahnhof',(-1101,803),1,2),('St. Gallen',(-627,268),1,0),('Marktplatz',(-21,-214),1,0),('Spisertor',(195,-34),1,1),('Schülerhaus',(786,-50),1,1),('Birnbäumen',(1210,-147),0,2),('Notkersegg',(2059,-74),0,2)]
def thin(q,y,tol=.03): # Punkte weglassen, solange die Linie stimmt
    keep=[0];P=np.c_[q,y]
    while keep[-1]<len(P)-1:
        a=keep[-1];b=min(a+2,len(P)-1)
        while b<len(P)-1 and b-a<24:
            k=np.linspace(0,1,b+2-a)[:,None];e=np.abs(P[a]*(1-k)+P[b+1]*k-P[a:b+2])
            if e[:,:2].max()>tol or e[:,2].max()>tol:break
            b+=1
        keep.append(b)
    return keep
if __name__=='__main__':
    out=[]
    for nm,ids in (('E',E_),('W',W_)):
        q,y,raw,k=build(ids);y=bridge(q,y,k);d=np.nan_to_num(np.abs(y-raw));d[k>=2]=0
        print(nm,len(q),'Abweichung Gelände max',d.max().round(2),q[d.argmax()],'>.4 m:',int((d>.4).sum()),'Steigung max',np.abs(np.diff(y)).max().round(3))
        tight=[(round(g,2),tuple(q[i].round().tolist())) for i in range(0,len(q),2) if k[i]!=3 for g in [gap(*q[i])] if g<2];print('  Häuser näher als 2 m:',tight)
        keep=thin(q,y);P=np.round(np.c_[q,y][keep]*100).astype(int);D=np.diff(P,axis=0)
        runs=[];
        for n,i in enumerate(keep):
            if not runs or runs[-1][1]!=k[i]:runs.append([n,int(k[i])])
        st=[int(np.hypot(*(q-np.array(c)).T).argmin()) for _,c,_,_ in STOPS];print('  Haltestellen bei',st,len(keep))
        if nm=='E': # Bahnübergänge: Knoten level_crossing auf eigenem Trassee
            cross=sorted({int(np.hypot(*(q-np.array(c)).T).argmin())//4*4 for e in json.load(open(W+'/ref/osm.json'))['elements'] if e['type']=='node' and e.get('tags',{}).get('railway') in('level_crossing','crossing') for c in [game(e['lon'],e['lat'])] if np.hypot(*(q-np.array(c)).T).min()<6})
            cross=[[round(float(v)) for v in q[i]] for i in cross if k[i]==1];print('  Übergänge',cross)
        out.append('['+','.join(map(str,P[0]))+','+','.join(str(v) for r in D for v in r)+']');out.append(json.dumps(runs).replace(' ',''))
    js='// SANGAL ONE · Appenzeller Bahn: Gleis und Haltestellen, erzeugt von tools/build_railway.py aus OpenStreetMap (nicht von Hand ändern)\n// Je Richtung [x, z, y des ersten Punktes, danach Schritte] in Zentimetern; Arten ab Punkt: 0 Strasse, 1 eigenes Trassee, 2 Brücke, 3 Tunnel\n'
    js+='const RAIL_DATA={trogen:'+out[0]+',trogenKind:'+out[1]+',\nappenzell:'+out[2]+',appenzellKind:'+out[3]+',\n// Name, x, z der Zugmitte, Perron zwischen den Gleisen oder aussen, Art\nstops:'+json.dumps([[n,*c,o,t] for n,c,o,t in STOPS],ensure_ascii=False).replace(' ','').replace('St.Gallen','St. Gallen')+',\n// Übergänge von Strassen und Wegen auf dem eigenen Trassee\ncrossings:'+json.dumps(cross).replace(' ','')+'}\n'
    open(W+'/src/legacy/traffic/railway-data.js','w').write(js);print(len(js),'Bytes')
