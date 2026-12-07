# Tool calling, reasoning and long-context sanity checks against radiance.
import json,urllib.request,random,time,sys
B=sys.argv[1] if len(sys.argv)>1 else "http://172.17.0.1:11434"
def chat(msgs,**kw):
    body=dict(model="Qwen4",messages=msgs,max_tokens=kw.pop("max_tokens",2048),temperature=kw.pop("temperature",0.6),**kw)
    return json.load(urllib.request.urlopen(urllib.request.Request(B+"/v1/chat/completions",json.dumps(body).encode(),{"Content-Type":"application/json"}),timeout=900))
ok=True
tools=[{"type":"function","function":{"name":"get_weather","description":"Wetter für eine Stadt","parameters":{"type":"object","properties":{"city":{"type":"string"},"unit":{"type":"string","enum":["C","F"]}},"required":["city"]}}},
       {"type":"function","function":{"name":"add","description":"addiert zwei Zahlen","parameters":{"type":"object","properties":{"a":{"type":"number"},"b":{"type":"number"}},"required":["a","b"]}}}]
for i in range(10):
    r=chat([{"role":"user","content":"Wie ist das Wetter in Zürich in Celsius? Und was ist 17.5 + 24.25? Nutze die Tools."}],tools=tools)
    tc=r["choices"][0]["message"].get("tool_calls") or []
    names=sorted(t["function"]["name"] for t in tc); args=[json.loads(t["function"]["arguments"]) for t in tc]
    good=names==["add","get_weather"] and all(isinstance(a,dict) for a in args)
    ok&=good; print(f"tool call {i}: {names} {args} {'OK' if good else 'FAIL'}")
m=[{"role":"user","content":"Wie ist das Wetter in Bern?"},{"role":"assistant","content":"","tool_calls":[{"id":"c1","type":"function","function":{"name":"get_weather","arguments":"{\"city\":\"Bern\"}"}}]},{"role":"tool","tool_call_id":"c1","content":"{\"temp\":3,\"sky\":\"Nebel\"}"}]
r=chat(m,tools=tools); c=r["choices"][0]["message"]["content"] or ""; good="3" in c; ok&=good; print("tool result roundtrip:", c[:120].replace("\n"," "), "OK" if good else "FAIL")
r=chat([{"role":"user","content":"Ein Schläger und ein Ball kosten zusammen 1.10 Fr. Der Schläger kostet 1 Fr. mehr als der Ball. Was kostet der Ball? Antworte am Ende mit 'ANTWORT: <betrag>'."}],max_tokens=4096,chat_template_kwargs={"reasoning_effort":"high"})
msg=r["choices"][0]["message"]; c=msg.get("content") or ""; rc=msg.get("reasoning_content") or msg.get("reasoning") or ""
good=("0.05" in c or "0,05" in c or "5 Rappen" in c) and len(rc)>50; ok&=good; print(f"reasoning: reasoning={len(rc)} chars, answer={c.strip()[-60:]!r}", "OK" if good else "FAIL")
for ctx in (60000,240000):
    rnd=random.Random(ctx); words=[f"wort{rnd.randint(0,99999)}" for _ in range(int(ctx/5.9))]
    key=f"{rnd.randint(1000,9999)}-ORYN"; pos=int(len(words)*0.35); words.insert(pos,f"Der geheime Code lautet {key}.")
    t=time.time(); r=chat([{"role":"user","content":" ".join(words)+"\n\nWie lautet der geheime Code? Antworte nur mit dem Code."}],max_tokens=512,chat_template_kwargs={"reasoning_effort":"low"})
    c=r["choices"][0]["message"]["content"] or ""; good=key in c; ok&=good
    print(f"long ctx {r['usage']['prompt_tokens']} tok: {c.strip()[:40]!r} expected {key} in {time.time()-t:.0f}s", "OK" if good else "FAIL")
print("ALL OK" if ok else "SOME FAILED")
