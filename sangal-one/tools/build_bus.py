"""Builds js/traffic/bus-data.js from material/routes.json (OpenStreetMap, ODbL). Usage: build_bus.py OUT.js
Overpass query for routes.json:
[out:json][timeout:120];(relation[type=route][route~"^(bus|trolleybus)$"](47.395,9.29,47.445,9.43););out body geom;node[highway=bus_stop](47.395,9.29,47.445,9.43);out body;
"""
import json,sys,os,math,re
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))
T=json.load(open(os.path.join(HERE,'lv95_to_game.json')));C=np.array(T['centre']);M=np.array(T['matrix'])
def game(lon,lat):
    a,b=(np.asarray(lat)*3600-169028.66)/10000,(np.asarray(lon)*3600-26782.5)/10000
    p=np.stack([2600072.37+211455.93*b-10938.51*b*a-.36*b*a*a-44.54*b**3,1200147.07+308807.95*a+3745.25*b*b+76.63*a*a-194.56*b*b*a+119.79*a**3],-1)
    return (p-C)@M[:,:2].T+M[:,2]
AREA=(-345-31*200,-345+13*200,-415-11*200,-415+17*200)
inside=lambda p:AREA[0]<p[0]<AREA[1] and AREA[2]<p[1]<AREA[3]
d=json.load(open(os.path.join(HERE,'../material/routes.json')))['elements']
names={x['id']:x['tags'].get('name','') for x in d if x['type']=='node'}
pos={x['id']:game(x['lon'],x['lat']) for x in d if x['type']=='node'}
LINES={'1':[1166778,10647036],'2':[10647949,10647950],'3':[17139407,10647035],'4':[9142197,11890220],'5':[1144308,10647031],'6':[1318238,10647948],'7':[10650074,10650075],'8':[1321696,10650076],'9':[537692,9177144],'10':[3968709,9142690],'11':[9197231,10647030],'12':[10647032,10647033],
'120':[12130317,12130318,12130319,12130320],'121':[11917165,11917168],'180':[3445316,3445317],'200':[6407031,11484666],'210':[10300122,11510994],'242':[10551714,11981770]}
def simplify(p,e):
    if len(p)<3:return p
    a,b=p[0],p[-1];u=b-a;L=math.hypot(*u)
    q=p[1:-1]-a;k=np.abs(q[:,0]*u[1]-q[:,1]*u[0])/L if L>.1 else np.hypot(q[:,0],q[:,1])
    i=int(k.argmax())
    if k[i]<=e:return np.array([a,b])
    return np.vstack([simplify(p[:i+2],e)[:-1],simplify(p[i+1:],e)])
short=lambda n:re.sub(r'^St\. ?Gallen, ?','',n or '').replace('Rorschacher Strasse',"R'str.").strip()
def dest(n):n=short(n);return n.replace(' SG,','').replace(',','')
stops=[];index={};out=[]
byid={x['id']:x for x in d if x['type']=='relation'}
for ref,ids in LINES.items():
    for i in ids:
        r=byid[i];t=r['tags'];ways=[game([q['lon'] for q in m['geometry']],[q['lat'] for q in m['geometry']]) for m in r['members'] if m['type']=='way' and m['role'] in('','forward','backward') and m.get('geometry')]
        # string the ways together
        line=None
        for k,w in enumerate(ways):
            if line is None:
                n=ways[k+1] if k+1<len(ways) else None
                line=w if n is None or min(np.hypot(*(w[-1]-n[0])),np.hypot(*(w[-1]-n[-1])))<=min(np.hypot(*(w[0]-n[0])),np.hypot(*(w[0]-n[-1]))) else w[::-1]
                continue
            g=[np.hypot(*(line[-1]-w[0])),np.hypot(*(line[-1]-w[-1]))]
            if min(g)>1:
                # roundabout: start in the middle of a closed way
                j=int(np.hypot(*(w-line[-1]).T).argmin())
                if np.hypot(*(w-line[-1]).T).min()<1 and np.hypot(*(w[0]-w[-1]))<1: w=np.vstack([w[j:],w[1:j+1]]);g=[0,9]
                elif np.hypot(*(line[-60:]-w[0]).T).min()<1: q=np.hypot(*(line-w[0]).T);line=line[:len(line)-int(q[::-1].argmin())];g=[0,9]
                else:print(ref,i,'gap',round(min(g)),file=sys.stderr)
            if g[1]<g[0]:w=w[::-1]
            elif np.hypot(*(w[0]-w[-1]))<1 and k+1<len(ways):
                n=ways[k+1];c=np.minimum(np.hypot(*(w-n[0]).T),np.hypot(*(w-n[-1]).T));w=w[:int(c.argmin())+1] if c.min()<1 else w
            line=np.vstack([line,w[1:]])
        keep=[q for q in range(len(line)) if inside(line[q])]
        line=line[keep[0]:keep[-1]+1]
        plat=[]
        for m in r['members']:
            if not m['role'].startswith('platform'):continue
            if m['type']=='node':p=game(m['lon'],m['lat']);n=names.get(m['ref'])
            else:
                g=game([q['lon'] for q in m['geometry']],[q['lat'] for q in m['geometry']]);p=g.mean(0);n=None
            if not n:
                k=min(pos,key=lambda k:np.hypot(*(pos[k]-p)))
                if np.hypot(*(pos[k]-p))<25:n=names[k]
            if not n or not inside(p):continue
            s=(short(n),round(float(p[0])),round(float(p[1])));key=next((k for k,o in enumerate(stops) if o[0]==s[0] and math.hypot(o[1]-s[1],o[2]-s[2])<6),None)
            if key is None:key=len(stops);stops.append(s)
            plat.append(key)
        pts=simplify(line,2.5).round().astype(int);delta=[*map(int,pts[0])];
        for a,b in zip(pts,pts[1:]):delta+=[int(b[0]-a[0]),int(b[1]-a[1])]
        out.append([ref,dest(t['to']),t.get('colour'),plat,delta])
        print(ref,dest(t['to']),len(plat),len(pts),[stops[k][0] for k in plat][:4],file=sys.stderr)
j=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))
open(sys.argv[1],'w').write("// SANGAL ONE · Buslinien und Haltestellen in Spielmetern, aus OpenStreetMap (ODbL), Stand Januar 2027. Erzeugte Datei\n// Haltestelle: [Name,x,z]. Linie: [Nummer,Ziel,Farbe,Haltestellen der Reihe nach,Weg als erster Punkt und danach Schritte]\nconst BUS_STOPS="+j(stops)+"\nconst BUS_LINES=["+',\n'.join(j(o) for o in out)+"]\n")
print(len(stops),os.path.getsize(sys.argv[1]),file=sys.stderr)
