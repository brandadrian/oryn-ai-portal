import json,random,sys,urllib.request
words=open("/usr/share/dict/words").read().split()
M=sys.argv[1]
def gen(p,n):
    b=json.dumps({"model":M,"prompt":p,"raw":True,"stream":False,"options":{"num_predict":n,"temperature":0}}).encode()
    return json.load(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/generate",b,{"Content-Type":"application/json"}),timeout=3600))
gen("hi",1)
for ntok in [int(x) for x in sys.argv[2].split(",")]:
  for _ in range(2):
    r=random.Random(); p=" ".join(r.choice(words) for _ in range(int(ntok*0.44)))
    d=gen(p,256)
    print(f"ctx={d['prompt_eval_count']} prefill={d['prompt_eval_count']/d['prompt_eval_duration']*1e9:.0f} t/s decode={d['eval_count']/d['eval_duration']*1e9:.1f} t/s",flush=True)
