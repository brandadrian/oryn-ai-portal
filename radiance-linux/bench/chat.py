import json,time,urllib.request
q="Erkläre ausführlich, wie ein Mixture-of-Experts-Transformer funktioniert, mit Python-Codebeispiel für das Routing."
body=json.dumps({"model":"Qwen4","messages":[{"role":"user","content":q}],"max_tokens":1024,"temperature":0.7,"stream":True,"stream_options":{"include_usage":True},"chat_template_kwargs":{"reasoning_effort":"low"}}).encode()
for _ in range(2):
  t0=time.time();f=None;u=None
  with urllib.request.urlopen(urllib.request.Request("http://172.17.0.1:11434/v1/chat/completions",body,{"Content-Type":"application/json"})) as r:
    for l in r:
      l=l.decode().strip()
      if not l.startswith("data:") or l.endswith("[DONE]"):continue
      d=json.loads(l[5:])
      if d.get("usage"):u=d["usage"]
      if d.get("choices") and d["choices"][0].get("delta") and f is None:f=time.time()
  t1=time.time();ct=u["completion_tokens"];print(f"chat gen={ct} -> {ct/(t1-f):.1f} t/s")
