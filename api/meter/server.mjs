// Mess-Proxy zwischen nginx und Ollama. Reicht alles unverändert durch und schreibt
// pro Inferenz-Anfrage eine JSON-Zeile nach Loki (Client, Modell, Tokens, Zeiten, Status).
// Keine Abhängigkeiten, Node 22. Prompt-Inhalte werden NICHT gespeichert.
import http from 'node:http';

const OLLAMA = new URL(process.env.OLLAMA_URL || 'http://host.docker.internal:11434');
const LOKI = process.env.LOKI_URL || '';               // z.B. http://host.docker.internal:3100
const PORT = Number(process.env.PORT || 8080);
// Zweiter Port für Open WebUI chat.oryn (direkt, ohne nginx): dort ist der Client fest "chat-oryn"
const OPENWEBUI_PORT = Number(process.env.OPENWEBUI_PORT || 8081);
const OPENWEBUI_CLIENT = 'chat-oryn';
const LOOP_GUARD = Number(process.env.LOOP_GUARD || 0);             // z.B. 3: Hinweis ab 3 gleichen Tool-Calls
const MIN_TEMPERATURE = Number(process.env.MIN_TEMPERATURE || 0);   // z.B. 0.6, nur /v1/chat
const TOKENIZE_RETRIES = Number(process.env.TOKENIZE_RETRIES ?? 2);   // Wiederholungen bei ollama_tokenize_reset
const TOKENIZE_RESET = /chat prompt error|\/tokenize|wsarecv|forcibly closed/i;
const INFERENCE = /^\/(api\/(chat|generate|embed|embeddings)|v1\/(chat\/completions|completions|embeddings))$/;
// Weiterleitung nach Modell (seit 28.11.2026, zwei Ollama-Instanzen, je eine R9700): eine Adresse für alle Clients,
// bestimmte Modelle gehen an eine andere Instanz. Format: "modell=url,modell2=url", z.B.
// MODEL_ROUTES=qwen3.5:35b-a3b-q4-256k=http://host.docker.internal:11435  (alles andere -> OLLAMA_URL)
const ROUTES = new Map((process.env.MODEL_ROUTES || '').split(',').map((r) => r.trim()).filter(Boolean)
  .map((r) => { const i = r.indexOf('='); return [r.slice(0, i), new URL(r.slice(i + 1))]; }));
// Lastverteilung (seit 01.12.2026, zwei R9700 mit je BALANCE_SLOTS parallelen Slots):
// BALANCE_URLS=http://host.docker.internal:11434,http://host.docker.internal:11435
// Inferenz-Anfragen gehen an die Instanz mit weniger laufenden Anfragen. Gleiche Unterhaltung (Modell + erste
// Nachrichten) bleibt bei ihrer Instanz, damit der Prompt-Cache greift, solange die andere nicht weniger zu tun hat.
// Hat Vorrang vor MODEL_ROUTES. Zähler gelten pro Meter-Prozess.
// Modell-Umleitung: MODEL_ALIASES=angefragt=tatsächlich,... (seit 01.12.2026: 256k-Modelle -> qwen3.8:27b-q4-128k,
// weil Ollama 0.40.19 mit 256k und mehreren Slots abstürzt). Angefragter Name landet als model_requested in Loki.
const ALIASES = new Map((process.env.MODEL_ALIASES || '').split(',').map((r) => r.trim()).filter(Boolean)
  .map((r) => { const i = r.indexOf('='); return [r.slice(0, i), r.slice(i + 1)]; }));
const BACKENDS = (process.env.BALANCE_URLS || '').split(',').map((u) => u.trim()).filter(Boolean)
  .map((u) => ({ url: new URL(u), busy: 0 }));
const BALANCE_SLOTS = Number(process.env.BALANCE_SLOTS || 2);
const affinity = new Map();   // Unterhaltungs-Schlüssel -> Index in BACKENDS (LRU)
function pickBackend(key) {
  let least = 0;
  BACKENDS.forEach((b, i) => { if (b.busy < BACKENDS[least].busy) least = i; });
  let i = key != null ? affinity.get(key) : undefined;
  // Bei der bisherigen Karte bleiben (Prompt-Cache), ausser die andere hat weniger zu tun: dann einmal neu
  // rechnen lassen und ab da dort bleiben. (Vorher: erst bei vollen Slots wechseln -> 2 Anfragen auf einer Karte, andere leer.)
  if (i === undefined || BACKENDS[least].busy < BACKENDS[i].busy) i = least;
  if (key != null) {
    affinity.delete(key); affinity.set(key, i);
    if (affinity.size > 5000) affinity.delete(affinity.keys().next().value);
  }
  return BACKENDS[i];
}

// Gleiches Modell auf allen Karten (seit 05.12.2026, BALANCE_SAME_MODEL=1): Adrian will nie 27B und 35B gemischt.
// Bei jeder Anfrage fragt der Meter alle Instanzen nach dem geladenen Modell (/api/ps). Wo ein anderes
// (oder keines) geladen ist, lädt er das angefragte vor (POST /api/generate ohne Prompt; MAX_LOADED_MODELS=1
// entlädt dort das alte). Abfrage statt Merker, weil meter und meter2 getrennte Prozesse sind.
const THINK_DEFAULT = process.env.THINK_DEFAULT || '';   // Denkstufe, wenn der Client keine schickt
const SAME_MODEL = process.env.BALANCE_SAME_MODEL === '1';
const preloading = new Set();   // "host|modell", solange das Vorladen läuft
function ollamaCall(b, method, path, data, cb) {
  const r = http.request({ hostname: b.url.hostname, port: b.url.port || 80, path, method,
    headers: { host: 'localhost', 'content-type': 'application/json', 'content-length': data ? Buffer.byteLength(data) : 0 } },
    (res) => { const c = []; res.on('data', (x) => c.push(x)); res.on('end', () => cb(null, Buffer.concat(c).toString())); });
  r.on('error', (e) => cb(e));
  r.setTimeout(600000, () => r.destroy(new Error('Timeout')));
  r.end(data);
}
function syncModel(model, path) {
  if (!SAME_MODEL || !BACKENDS.length || !model || path.includes('embed')) return;
  for (const b of BACKENDS) {
    const k = `${b.url.host}|${model}`;
    if (preloading.has(k)) continue;
    ollamaCall(b, 'GET', '/api/ps', null, (err, txt) => {
      if (err || preloading.has(k)) return;
      let names = [];
      try { names = JSON.parse(txt).models.map((m) => m.name); } catch { return; }
      if (names.includes(model)) return;
      preloading.add(k);
      console.log(`Lade ${model} auf ${b.url.host} (geladen: ${names.join(', ') || 'nichts'})`);
      ollamaCall(b, 'POST', '/api/generate', JSON.stringify({ model }), (e) => {
        preloading.delete(k);
        if (e) console.error(`Vorladen ${model} auf ${b.url.host} fehlgeschlagen: ${e.message}`);
      });
    });
  }
}

// ---------- Loki ----------
let queue = [];
async function flush() {
  if (!LOKI || queue.length === 0) return;
  const batch = queue; queue = [];
  const streams = new Map();
  for (const e of batch) {
    const labels = { job: 'ollama-api', model: e.model || 'unbekannt', client: e.client, endpoint: e.endpoint };
    if (process.env.METER_GPU) labels.gpu = process.env.METER_GPU;   // z.B. rx7800 für die zweite Instanz (:11435)
    const key = JSON.stringify(labels);
    if (!streams.has(key)) streams.set(key, { stream: labels, values: [] });
    streams.get(key).values.push([String(e.ts * 1e6), JSON.stringify(e)]);
  }
  try {
    const r = await fetch(`${LOKI.replace(/\/$/, '')}/loki/api/v1/push`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ streams: [...streams.values()] }),
    });
    if (!r.ok) console.error(`loki ${r.status}: ${(await r.text()).slice(0, 200)}`);
  } catch (err) {
    console.error(`loki nicht erreichbar: ${err.message}`);
    if (queue.length < 5000) queue = batch.concat(queue);   // später nochmal
  }
}
setInterval(flush, 5000).unref();

// ---------- Client erkennen ----------
function clientName(ua = '') {
  const u = ua.toLowerCase();
  if (u.includes('copilot') || u.includes('vscode')) return 'copilot';
  if (u.includes('opencode')) return 'opencode';
  if (u.includes('open-webui') || u.includes('openwebui')) return 'open-webui';
  if (u.startsWith('curl')) return 'curl';
  if (u.includes('python')) return 'python';
  if (u.includes('powershell')) return 'powershell';
  if (u.includes('openai/')) return 'openai-sdk';
  if (u.includes('node') || u.includes('undici')) return 'node';
  return ua ? 'andere' : 'unbekannt';
}

// ---------- Antwort auswerten ----------
// Ollama-API: letztes Objekt (done:true) hat prompt_eval_count, eval_count, *_duration (ns).
// OpenAI-API: "usage" (bei Stream nur mit stream_options.include_usage, das setzen wir).
function readStats(obj, s) {
  if (!obj || typeof obj !== 'object') return;
  if (obj.prompt_eval_count != null) s.prompt_tokens = obj.prompt_eval_count;
  if (obj.eval_count != null) s.output_tokens = obj.eval_count;
  if (obj.prompt_eval_duration != null) s.prompt_ms = Math.round(obj.prompt_eval_duration / 1e6);
  if (obj.eval_duration != null) s.output_ms = Math.round(obj.eval_duration / 1e6);
  if (obj.load_duration != null) s.load_ms = Math.round(obj.load_duration / 1e6);
  if (obj.total_duration != null) s.ollama_ms = Math.round(obj.total_duration / 1e6);
  if (obj.prompt_eval_cached_count != null) s.cached_tokens = obj.prompt_eval_cached_count;
  if (obj.done_reason) s.done_reason = obj.done_reason;
  // OpenAI-API von Ollama liefert zusätzlich "timings" (llama.cpp)
  if (obj.timings) {
    if (obj.timings.prompt_ms != null) s.prompt_ms = Math.round(obj.timings.prompt_ms);
    if (obj.timings.predicted_ms != null) s.output_ms = Math.round(obj.timings.predicted_ms);
  }
  if (obj.usage) {
    s.prompt_tokens = obj.usage.prompt_tokens ?? s.prompt_tokens;
    s.output_tokens = obj.usage.completion_tokens ?? s.output_tokens;
    const cached = obj.usage.prompt_tokens_details?.cached_tokens;
    if (cached != null) s.cached_tokens = cached;
  }
  const fr = obj.choices?.[0]?.finish_reason;
  if (fr) s.done_reason = fr;
  if (obj.error) s.error = String(obj.error.message ?? obj.error).slice(0, 300);
  // Tool-Aufrufe der Antwort: OpenAI-Stream (delta, Argumente in Stücken), OpenAI ohne Stream (message), Ollama-API (message)
  const tcs = obj.choices?.[0]?.delta?.tool_calls ?? obj.choices?.[0]?.message?.tool_calls ?? obj.message?.tool_calls;
  if (Array.isArray(tcs)) {
    tcs.forEach((tc, i) => {
      const idx = tc.index ?? (s._tc.size + i);
      const e = s._tc.get(idx) ?? { name: '', args: '' };
      if (tc.function?.name) e.name = tc.function.name;
      const a = tc.function?.arguments;
      if (a != null) e.args += typeof a === 'string' ? a : JSON.stringify(a);
      s._tc.set(idx, e);
    });
  }
}

// Nur Tool-Namen und ein Hash der Argumente (kein Inhalt): gleicher Hash hintereinander = Schleife
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
function finishToolCalls(s) {
  if (!s._tc.size) return;
  const calls = [...s._tc.values()];
  s.tool_calls = calls.map((c) => c.name || '?').join(',');
  s.tool_call_count = calls.length;
  s.tool_args_hash = fnv1a(calls.map((c) => `${c.name}(${c.args})`).join('|'));
}

function makeParser(contentType, s) {
  let buf = '';
  const isSse = contentType.includes('text/event-stream');
  const handle = (line) => {
    line = line.trim();
    if (!line) return;
    if (isSse) {
      if (!line.startsWith('data:')) return;
      line = line.slice(5).trim();
      if (line === '[DONE]') return;
    }
    try { readStats(JSON.parse(line), s); } catch { /* unvollständig/kein JSON */ }
  };
  return {
    push(chunk) {
      buf += chunk.toString('utf8');
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 1); }
      if (buf.length > 4_000_000) buf = buf.slice(-100_000);  // Schutz bei riesigen Antworten ohne Zeilenumbruch
    },
    end() { handle(buf); buf = ''; },
  };
}

// ---------- Proxy ----------
const handler = (req, res) => {
  const t0 = Date.now();
  const path = (req.url || '/').split('?')[0];
  const measure = req.method === 'POST' && INFERENCE.test(path);
  const chunks = [];

  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    let body = Buffer.concat(chunks);
    const s = {
      ts: t0, endpoint: path, client: req.socket.localPort === OPENWEBUI_PORT ? OPENWEBUI_CLIENT : clientName(req.headers['user-agent']),
      user: String(req.headers['x-gateway-user'] || '') || undefined,   // E-Mail aus dem Token-Portal
      user_agent: (req.headers['user-agent'] || '').slice(0, 200),
      ip: String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(),
      request_bytes: body.length,
    };
    // Sammelstelle für Tool-Aufrufe, nicht aufzählbar -> landet nie im Loki-Eintrag
    Object.defineProperty(s, '_tc', { value: new Map(), enumerable: false });

    if (measure) {
      try {
        const j = JSON.parse(body.toString('utf8'));
        let changed = false;
        if (ALIASES.has(j.model)) { s.model_requested = j.model; j.model = ALIASES.get(j.model); changed = true; }
        s.model = j.model;
        syncModel(j.model, path);
        // Denkstufe (seit 05.12.2026): Open WebUI schickt auf /api/* "reasoning_effort" in options, Ollama kennt dort
        // nur "think" -> übersetzen. Ohne Angabe gilt THINK_DEFAULT (z.B. medium statt Modell-Standard high).
        if (!path.startsWith('/v1/') && !path.includes('embed')) {
          if (j.options?.reasoning_effort !== undefined) {
            if (j.think === undefined) j.think = j.options.reasoning_effort;
            delete j.options.reasoning_effort; changed = true;
          }
          if (j.think === undefined && THINK_DEFAULT) { j.think = THINK_DEFAULT; changed = true; }
          if (j.think !== undefined) s.think = String(j.think);
        } else if (path.startsWith('/v1/chat') && THINK_DEFAULT && j.reasoning_effort === undefined && j.think === undefined) {
          j.reasoning_effort = THINK_DEFAULT; changed = true; s.think = THINK_DEFAULT;
        }
        // Mindest-Temperatur (seit 06.12.2026, Linux/radiance): Copilot schickt 0.1, damit wiederholt Qwen4 ohne
        // Thinking im Verlauf denselben Tool-Call endlos. MIN_TEMPERATURE leer = aus.
        if (MIN_TEMPERATURE > 0 && path.startsWith('/v1/chat') && (j.temperature === undefined || j.temperature < MIN_TEMPERATURE)) {
          s.temperature_requested = j.temperature; j.temperature = MIN_TEMPERATURE; changed = true;
        }
        // Schleifenbremse (seit 06.12.2026): Copilot verwirft das Thinking aus dem Verlauf; dann wiederholt Qwen4 denselben
        // Tool-Call (nur Zahlen ändern sich) mit identischem Ergebnis endlos. Ab LOOP_GUARD gleichen Calls in Folge wird an
        // das letzte Tool-Ergebnis ein Hinweis angehängt. LOOP_GUARD leer/0 = aus.
        if (LOOP_GUARD > 0 && path.startsWith('/v1/chat') && Array.isArray(j.messages)) {
          const norm = (m) => (m.tool_calls || []).map((t) => `${t.function?.name}:${String(t.function?.arguments ?? '').replace(/\d+/g, '#')}`).join('|');
          const calls = j.messages.filter((m) => m.role === 'assistant' && m.tool_calls?.length).map(norm);
          let n = 0; const last = calls[calls.length - 1];
          for (let i = calls.length - 1; i >= 0 && calls[i] === last; i--) n++;
          const lastMsg = j.messages[j.messages.length - 1];
          if (last && n >= LOOP_GUARD && lastMsg?.role === 'tool' && typeof lastMsg.content === 'string') {
            lastMsg.content += `\n\n[Note from the server: you have now run essentially the same tool call ${n} times in a row and got the same result each time. Do not run it again. Think about why it does not give you what you need, then take a different approach or answer the user.]`;
            s.loop_guard = n; changed = true;
          }
        }
        // Ollama-API streamt standardmässig, OpenAI-API nur mit stream:true, Embeddings nie
        s.stream = path.includes('embed') ? false : path.startsWith('/v1/') ? j.stream === true : j.stream !== false;
        if (Array.isArray(j.messages)) s.messages = j.messages.length;
        if (Array.isArray(j.tools)) s.tools = j.tools.length;
        if (j.options?.num_ctx) s.num_ctx = j.options.num_ctx;
        // Schlüssel für die Instanz-Zuordnung: Modell + erste zwei Nachrichten (bzw. Prompt-Anfang), nur als Hash
        const head = Array.isArray(j.messages) ? JSON.stringify(j.messages.slice(0, 2)) : String(j.prompt ?? j.input ?? '');
        Object.defineProperty(s, '_key', { value: fnv1a(`${j.model}|${head.slice(0, 20000)}`), enumerable: false });
        // Bei OpenAI-Streams Token-Zahlen anfordern (zusätzlicher letzter Chunk, OpenAI-Standard)
        if (path.startsWith('/v1/') && j.stream === true && !j.stream_options?.include_usage) {
          j.stream_options = { ...(j.stream_options || {}), include_usage: true };
          changed = true;
        }
        if (changed) body = Buffer.from(JSON.stringify(j));
      } catch { /* kein JSON: unverändert durchreichen */ }
    }

    // Ollama lehnt fremde Host-/Origin-Header ab (403): immer localhost, kein Origin, kein Key
    const headers = { ...req.headers, host: 'localhost', 'content-length': String(body.length) };
    delete headers.origin;
    delete headers.authorization;
    delete headers['transfer-encoding'];
    delete headers['x-gateway-user'];
    let up;
    let release = () => {};
    const send = (attempt) => {
    const tA = Date.now();
    release();
    let target = (s.model && ROUTES.get(s.model)) || OLLAMA;
    if (measure && BACKENDS.length) {
      const b = pickBackend(s._key);
      b.busy++;
      let done = false;
      release = () => { if (!done) { done = true; b.busy--; } };
      target = b.url;
      s.balanced_busy = BACKENDS.map((x) => x.busy).join('/');   // Belegung direkt nach der Zuteilung
    }
    if (target !== OLLAMA || BACKENDS.length) s.routed_to = target.host;
    up = http.request({
      hostname: target.hostname, port: target.port || 80, path: req.url, method: req.method, headers,
    }, (upRes) => {
      // Ollama-Windows-Bug (github.com/ollama/ollama/issues/19696): der interne /tokenize-Aufruf an
      // llama-server hängt bei grossen Prompts ~19 s und wird zurückgesetzt -> 500 "chat prompt error".
      // Die Anfrage hat das Modell nie erreicht, daher gefahrlos wiederholbar. Jeder solche Versuch
      // wird als eigener Loki-Eintrag mit error_type=ollama_tokenize_reset markiert.
      if (measure && upRes.statusCode === 500 && attempt < TOKENIZE_RETRIES) {
        const errChunks = [];
        upRes.on('data', (c) => errChunks.push(c));
        upRes.on('end', () => {
          const errBody = Buffer.concat(errChunks);
          const text = errBody.toString('utf8');
          if (TOKENIZE_RESET.test(text) && !res.destroyed) {
            const f = { ...s, ts: tA, status: 500, error_type: 'ollama_tokenize_reset', retried: true, attempt: attempt + 1,
              duration_ms: Date.now() - tA, response_bytes: errBody.length };
            try { const e = JSON.parse(text).error; f.error = String(e?.message ?? e ?? text).slice(0, 300); } catch { f.error = text.slice(0, 300); }
            queue.push(f);
            console.log(`500 ${s.client} ${s.model} ${path} ollama_tokenize_reset (Versuch ${attempt + 1}) ${f.duration_ms}ms -> wiederhole`);
            s.retries = attempt + 1;
            s.retry_wait_ms = (s.retry_wait_ms || 0) + f.duration_ms;
            send(attempt + 1);
            return;
          }
          // anderer 500er: unverändert weitergeben
          release();
          res.writeHead(500, upRes.headers);
          res.end(errBody);
          s.status = 500; s.response_bytes = errBody.length; s.duration_ms = Date.now() - t0;
          try { readStats(JSON.parse(text), s); } catch { s.error = text.slice(0, 300); }
          if (TOKENIZE_RESET.test(text)) s.error_type = 'ollama_tokenize_reset';
          queue.push(s);
          console.log(`${s.status} ${s.client} ${s.model} ${path} ${s.error_type || 'fehler'} ${s.duration_ms}ms`);
        });
        return;
      }
      res.writeHead(upRes.statusCode || 502, upRes.headers);
      s.status = upRes.statusCode;
      const parser = measure ? makeParser(String(upRes.headers['content-type'] || ''), s) : null;
      let first = true, bytes = 0;
      upRes.on('data', (c) => {
        if (first) { s.first_byte_ms = Date.now() - t0; first = false; }
        bytes += c.length;
        parser?.push(c);
        res.write(c);
      });
      upRes.on('end', () => {
        release();
        res.end();
        if (!measure) return;
        parser.end();
        finishToolCalls(s);
        s.response_bytes = bytes;
        s.duration_ms = Date.now() - t0;
        // Zeit, die nicht Rechnen/Laden war: vor allem Warteschlange (Ollama rechnet eine Anfrage nach der anderen)
        if (s.ollama_ms != null) s.wait_ms = Math.max(0, s.duration_ms - s.ollama_ms);
        if (s.output_tokens && s.output_ms) s.output_tps = Math.round(s.output_tokens / (s.output_ms / 1000) * 10) / 10;
        if (s.prompt_tokens && s.prompt_ms) s.prompt_tps = Math.round(s.prompt_tokens / (s.prompt_ms / 1000));
        if (s.prompt_tokens && s.cached_tokens != null) s.cache_pct = Math.round(100 * s.cached_tokens / s.prompt_tokens);
        if (s.ollama_ms == null && s.prompt_ms != null && s.output_ms != null) s.wait_ms = Math.max(0, s.duration_ms - s.prompt_ms - s.output_ms);
        if (s.status === 500 && s.error && TOKENIZE_RESET.test(s.error)) s.error_type = 'ollama_tokenize_reset';
        queue.push(s);
        console.log(`${s.status} ${s.client} ${s.model} ${path} prompt=${s.prompt_tokens ?? '?'} out=${s.output_tokens ?? '?'} ${s.duration_ms}ms${s.tool_calls ? ` tools=${s.tool_calls}#${s.tool_args_hash}` : ''}${s.retries ? ` (nach ${s.retries} Wiederholung(en))` : ''}${s.error_type ? ' ' + s.error_type : ''}`);
      });
      upRes.on('error', () => res.destroy());
    });

    up.on('error', (err) => {
      release();
      if (!res.headersSent) { res.writeHead(502, { 'Content-Type': 'application/json' }); }
      res.end(JSON.stringify({ error: `ollama nicht erreichbar: ${err.message}` }));
      if (measure) { s.status = 502; s.error = err.message; s.duration_ms = Date.now() - t0; queue.push(s); }
    });
    up.end(body);
    };
    // Client bricht ab -> Anfrage an Ollama abbrechen und als abgebrochen erfassen
    res.on('close', () => {
      release();
      if (!res.writableEnded) {
        up.destroy();
        if (measure) { s.status = s.status ?? 499; s.aborted = true; s.duration_ms = Date.now() - t0; queue.push(s); }
      }
    });
    send(0);
  });
};

for (const port of [PORT, OPENWEBUI_PORT]) {
  const server = http.createServer(handler);
  server.requestTimeout = 0;      // lange Generierungen nicht abbrechen
  server.headersTimeout = 0;
  server.listen(port, () => console.log(`ollama-meter :${port} -> ${OLLAMA.href}, loki=${LOKI || 'aus'}`
    + (ALIASES.size ? `, aliase: ${[...ALIASES].map(([a, b]) => `${a}->${b}`).join(' ')}` : '')
    + (BACKENDS.length ? `, verteilt auf ${BACKENDS.map((b) => b.url.host).join(' + ')} (${BALANCE_SLOTS} Slots je Instanz)` : '')
    + (ROUTES.size ? `, routen: ${[...ROUTES].map(([m, u]) => `${m}->${u.host}`).join(' ')}` : '')));
}
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { await flush(); process.exit(0); });
