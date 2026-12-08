# Speculative-decoding benchmark with real chat prompts: decode t/s + draft acceptance (from /metrics).
import json,time,urllib.request,re,sys
BASE=sys.argv[1] if len(sys.argv)>1 else "http://172.17.0.1:11434"
P=["Schreibe eine Python-Funktion, die eine CSV-Datei einliest, nach Spalte 'datum' gruppiert und Summen pro Monat ausgibt. Mit Tests.",
   "Erkläre ausführlich, wie ein Mixture-of-Experts-Transformer funktioniert.",
   "Löse Schritt für Schritt: Ein Zug fährt 3h mit 80 km/h, dann 2h mit 110 km/h. Durchschnittsgeschwindigkeit?",
   "Write a TypeScript Express REST API with CRUD endpoints for a 'products' resource, including validation.",
   "Fasse die Vor- und Nachteile von Kubernetes gegenüber Docker Compose für ein kleines Team zusammen.",
   "Write a SQL schema for an online shop (customers, orders, order_items, products) and 5 example queries."]
def metrics():
    t=urllib.request.urlopen(BASE+"/metrics").read().decode()
    g=lambda n: sum(float(x) for x in re.findall(rf'^radiance:{n}\{{[^}}]*\}} ([0-9.e+]+)',t,re.M))
    return g("draft_tokens_total"),g("draft_accepted_total")
def run(q,temp):
    body=json.dumps({"model":"Qwen4","messages":[{"role":"user","content":q}],"max_tokens":768,"temperature":temp,"stream":True,"stream_options":{"include_usage":True},"chat_template_kwargs":{"reasoning_effort":"low"}}).encode()
    f=None;u=None
    with urllib.request.urlopen(urllib.request.Request(BASE+"/v1/chat/completions",body,{"Content-Type":"application/json"}),timeout=600) as r:
        for l in r:
            l=l.decode().strip()
            if not l.startswith("data:") or l.endswith("[DONE]"):continue
            d=json.loads(l[5:])
            if d.get("usage"):u=d["usage"]
            if f is None and d.get("choices") and d["choices"][0].get("delta"):f=time.time()
    return u["completion_tokens"],time.time()-f
for temp in (0.0,1.0):
    d0,a0=metrics(); toks=0; secs=0
    for q in P:
        for _ in range(2):
            c,s=run(q,temp); toks+=c; secs+=s
    d1,a1=metrics(); acc=(a1-a0)/max(d1-d0,1)
    print(f"temp={temp}: {toks/secs:.1f} t/s decode, acceptance/draft {acc:.1%}, drafted {int(d1-d0)}",flush=True)
