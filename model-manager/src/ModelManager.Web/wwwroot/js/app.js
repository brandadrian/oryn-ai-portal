'use strict';

const $ = id => document.getElementById(id);
let models = [], instances = ['main'], busy = false, restartRunning = false, reachable = false;
const lastActive = {};

const ctx = n => n ? (n >= 1024 ? Math.round(n / 1024) + 'k' : n) + ' Kontext' : '';
const gb = b => (b / 1024 ** 3).toFixed(1) + ' GB';
const time = t => new Date(t).toLocaleString('de-CH', { weekday:'short', hour:'2-digit', minute:'2-digit' });
const card = i => i === 'scout' ? 'Karte 2' : 'Karte 1';
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const opt = m => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}${m.loadedOn.length ? ` (aktiv, ${m.loadedOn.map(l => card(l.instance)).join(' / ')})` : ''}</option>`;
const loadedFor = instance => {
  for (const model of models) {
    const loaded = model.loadedOn.find(l => l.instance === instance);
    if (loaded) return { ...loaded, name:model.name, contextLength:loaded.contextLength ?? model.contextLength,
      gpuPercent:loaded.size > 0 ? Math.round(100 * loaded.sizeVram / loaded.size) : null };
  }
};

function render() {
  const mine = models.filter(m => m.configured && m.installed);
  const other = models.filter(m => !m.configured && m.installed);
  const options = '<option value="">Modell auswählen …</option>'
    + `<optgroup label="Meine Modelle">${mine.map(opt).join('')}</optgroup>`
    + (other.length ? `<optgroup label="Weitere">${other.map(opt).join('')}</optgroup>` : '');
  for (const instance of instances) {
    const loaded = loadedFor(instance);
    const where = loaded && (loaded.gpuPercent >= 100 ? 'ganz auf der GPU' : `${loaded.gpuPercent}% GPU / ${100 - loaded.gpuPercent}% CPU`);
    $('dot-' + instance).className = 'dot' + (loaded ? ' on' : '');
    $('activeName-' + instance).textContent = loaded ? loaded.name : 'Kein Modell geladen';
    $('activeSub-' + instance).textContent = loaded
      ? [ctx(loaded.contextLength), `${gb(loaded.sizeVram)} VRAM, ${where}`, `bis ${time(loaded.expiresAt)}`].filter(Boolean).join(' · ')
      : '';
    const select = $('model-' + instance);
    const selected = loaded?.name !== lastActive[instance] ? loaded?.name : select.value;
    lastActive[instance] = loaded?.name;
    select.innerHTML = options;
    select.value = selected || '';
  }
  update();
}

function update() {
  for (const instance of instances) {
    const m = models.find(x => x.name === $('model-' + instance).value);
    const loaded = loadedFor(instance);
    $('load-' + instance).textContent = loaded && loaded.name !== m?.name ? `Laden (ersetzt ${loaded.name})` : 'Laden';
    $('desc-' + instance).textContent = [ctx(m?.contextLength), m?.description].filter(Boolean).join(' · ');
    $('load-' + instance).disabled = busy || !reachable || !m || loaded?.name === m.name;
    $('unload-' + instance).disabled = busy || !reachable || !loaded;
  }
  $('restart').disabled = busy || restartRunning;
}

async function refreshRestart() {
  try {
    const s = await (await fetch('api/restart')).json();
    $('restart').hidden = !s.available;
    const running = s.state === 'pending' || s.state === 'running';
    if (running || restartRunning) {
      $('msg').className = 'msg ' + (s.state === 'failed' ? 'err' : 'sub');
      $('msg').textContent = s.message || '';
    }
    restartRunning = running;
    update();
  } catch { }
}

async function refresh() {
  if (busy) return;
  try {
    const r = await fetch('api/models');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    models = await r.json();
    reachable = true;
    render();
  } catch (e) {
    reachable = false;
    for (const instance of instances) {
      $('dot-' + instance).className = 'dot';
      $('activeName-' + instance).textContent = 'Ollama nicht erreichbar';
      $('activeSub-' + instance).textContent = e.message;
    }
    update();
  }
}

async function act(action, name, label, instance = null) {
  busy = true; update();
  $('msg').className = 'msg sub'; $('msg').textContent = `${label} ${name}${instance ? ' auf ' + card(instance) : ''} …`;
  try {
    const r = await fetch('api/' + action, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, instance }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'HTTP ' + r.status);
    $('msg').textContent = '';
  } catch (e) { $('msg').className = 'msg err'; $('msg').textContent = e.message; }
  busy = false; await refresh();
}

for (const instance of ['main', 'scout']) {
  $('model-' + instance).onchange = update;
  $('load-' + instance).onclick = () => act('load', $('model-' + instance).value, 'Lade', instance);
  $('unload-' + instance).onclick = () => act('unload', loadedFor(instance).name, 'Entlade', instance);
}
$('refresh').onclick = () => {
  const b = $('refresh'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
  refresh(); refreshRestart();
};
$('restart').onclick = async () => {
  if (!confirm('Ollama neu starten? Alle Modelle werden entladen, laufende Anfragen brechen ab.')) return;
  const r = await fetch('api/restart', { method:'POST' });
  if (!r.ok) { $('msg').className = 'msg err'; $('msg').textContent = (await r.json().catch(() => ({}))).error || 'HTTP ' + r.status; return; }
  restartRunning = true; refreshRestart();
};

// GPU mode (Linux): chat = radiance on both cards, video = ComfyUI with Wan 2.2 (linux/comfyui/gpu-mode.sh)
let gpuMode = { available:false };
const modeLabel = m => m === 'video' ? 'Video (Wan 2.2)' : m === 'chat' ? 'Chat (Qwen4)' : 'unbekannt';
function renderGpuMode() {
  const s = gpuMode, switching = s.state === 'pending' || s.state === 'switching';
  $('gpu-mode').hidden = !s.available;
  if (!s.available) return;
  for (const m of ['chat', 'video']) {
    const b = $('mode-' + m);
    b.classList.toggle('on', s.mode === m && !switching);
    b.disabled = switching || s.mode === m;
  }
  $('gpu-mode-status').className = s.state === 'failed' ? 'msg err' : 'sub';
  $('gpu-mode-status').textContent = switching ? (s.message || 'Schalte um …')
    : s.state === 'failed' ? (s.message || 'Umschalten fehlgeschlagen')
    : `Aktiv: ${modeLabel(s.mode)}` + (s.message ? ` · ${s.message}` : '');
  const link = $('comfy-link');
  link.hidden = !(s.mode === 'video' && !switching && s.comfyUrl);
  if (s.comfyUrl) link.href = s.comfyUrl;
}
async function refreshGpuMode() {
  try {
    const r = await fetch('api/gpu-mode');
    if (r.ok) { gpuMode = await r.json(); renderGpuMode(); }
  } catch { }
}
async function switchGpuMode(mode) {
  const warn = mode === 'video'
    ? 'In den Video-Modus wechseln? Qwen4 (Chat und API) wird gestoppt, bis du zurückschaltest.'
    : 'In den Chat-Modus wechseln? ComfyUI wird gestoppt, laufende Renderings brechen ab.';
  if (!confirm(warn)) return;
  const r = await fetch('api/gpu-mode', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ mode }) });
  if (!r.ok) { $('gpu-mode-status').className = 'msg err'; $('gpu-mode-status').textContent = (await r.json().catch(() => ({}))).error || 'HTTP ' + r.status; return; }
  gpuMode = { ...gpuMode, state:'pending', message:'Umschalten angefordert' }; renderGpuMode();
}
$('mode-chat').onclick = () => switchGpuMode('chat');
$('mode-video').onclick = () => switchGpuMode('video');

async function loadInstances() {
  try { instances = await (await fetch('api/instances')).json(); } catch { }
  $('status-scout').hidden = !instances.includes('scout');
  $('ollama').hidden = instances.length === 0;
}

loadInstances().then(() => { if (instances.length) refresh(); }); refreshRestart(); refreshGpuMode();
setInterval(() => { if (instances.length) refresh(); }, 5000);
setInterval(refreshGpuMode, 2000);
setInterval(refreshRestart, 2000);
