import json, time, random, sys, urllib.request
URL="http://172.17.0.1:11434/v1/completions"
words=open("/usr/share/dict/words").read().split() if __import__("os").path.exists("/usr/share/dict/words") else [f"w{i}" for i in range(20000)]
def prompt(ntok, seed):
    r=random.Random(seed); return " ".join(r.choice(words) for _ in range(int(ntok*0.44)))
def req(p, max_tokens, stream=True):
    body=json.dumps({"model":"Qwen4","prompt":p,"max_tokens":max_tokens,"temperature":0,"stream":stream,"stream_options":{"include_usage":True},"ignore_eos":True}).encode()
    t0=time.time(); first=None; n=0; usage=None
    with urllib.request.urlopen(urllib.request.Request(URL,body,{"Content-Type":"application/json"}),timeout=3600) as r:
        for line in r:
            line=line.decode().strip()
            if not line.startswith("data:") or line.endswith("[DONE]"): continue
            d=json.loads(line[5:])
            if d.get("usage"): usage=d["usage"]
            if d.get("choices") and d["choices"][0].get("text"):
                if first is None: first=time.time()
                n+=1
    t1=time.time()
    return t0, first, t1, usage, n
mode=sys.argv[1]
for ntok in [int(x) for x in sys.argv[2].split(",")]:
    for rep in range(2):
        p=prompt(ntok, random.random())
        if mode=="pp":
            t0,f,t1,u,n=req(p,1)
            pt=u["prompt_tokens"]; print(f"prefill ctx={pt} ttft={f-t0:.2f}s -> {pt/(f-t0):.0f} t/s", flush=True)
        else:
            t0,f,t1,u,n=req(p,512)
            ct=u["completion_tokens"]; print(f"decode ctx={u['prompt_tokens']} gen={ct} -> {(ct-1)/(t1-f):.1f} t/s (ttft {f-t0:.2f}s)", flush=True)
