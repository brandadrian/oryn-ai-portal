// Oryn Gedächtnis: zeigt die Einträge der memory-mcp-Datenbanken (eine pro Open-WebUI-Instanz).
const $ = id => document.getElementById(id);
const state = { store: localStorage.getItem('store') || '', q: '', category: '' };
let timer;

async function api(path, opts) {
  // Basis ohne user:pass@ (fetch lehnt URLs mit Zugangsdaten ab)
  const r = await fetch(new URL(path, location.origin + location.pathname), opts);
  if (!r.ok && r.status !== 204) throw new Error(`${r.status} ${r.statusText}`);
  return r.status === 204 ? null : r.json();
}

function msg(text, err) { $('msg').textContent = text || ''; $('msg').className = 'msg sub' + (err ? ' err' : ''); }

function el(tag, props = {}, ...children) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}

function fmtDate(iso) {
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' });
}

async function loadStores() {
  const stores = await api('api/stores');
  if (!stores.some(s => s.id === state.store)) state.store = (stores.find(s => s.available) || stores[0])?.id || '';
  $('stores').replaceChildren(...stores.map(s => {
    const b = el('button', { className: s.id === state.store ? 'on' : '', title: s.available ? '' : 'Noch keine Datenbank' },
      s.name, el('span', { className: 'n' }, s.available ? String(s.count) : '–'));
    b.onclick = () => { state.store = s.id; state.category = ''; localStorage.setItem('store', s.id); refresh(); };
    return b;
  }));
}

async function loadCategories() {
  const cats = state.store ? await api(`api/stores/${state.store}/categories`) : [];
  if (state.category && !cats.some(c => c.category === state.category)) state.category = '';
  $('category').replaceChildren(el('option', { value: '' }, 'Alle Kategorien'),
    ...cats.map(c => el('option', { value: c.category, selected: c.category === state.category }, `${c.category} (${c.count})`)));
  $('chips').replaceChildren(...cats.map(c => {
    const chip = el('span', { className: 'chip' + (c.category === state.category ? ' on' : '') }, `${c.category} · ${c.count}`);
    chip.onclick = () => setCategory(c.category === state.category ? '' : c.category);
    return chip;
  }));
}

async function loadEntries() {
  if (!state.store) { $('entries').replaceChildren(); return; }
  const p = new URLSearchParams({ limit: 500 });
  if (state.q) p.set('q', state.q);
  if (state.category) p.set('category', state.category);
  const entries = await api(`api/stores/${state.store}/entries?${p}`);
  $('summary').textContent = `${entries.length} Einträge` + (entries.length >= 500 ? ' (max. 500 angezeigt)' : '');
  if (!entries.length) { $('entries').replaceChildren(el('li', { className: 'empty sub' }, 'Keine Einträge.')); return; }
  $('entries').replaceChildren(...entries.map(e => {
    const cat = el('span', { className: 'cat' }, e.category);
    cat.onclick = () => setCategory(e.category);
    const del = el('button', { className: 'del', title: 'Löschen', ariaLabel: 'Löschen' }, '✕');
    del.onclick = () => remove(e);
    return el('li', {},
      el('div', { className: 'body' }, el('div', { className: 'text' }, e.text),
        el('div', { className: 'meta sub' }, `#${e.id} · `, cat, ` · ${fmtDate(e.created)}`)),
      del);
  }));
}

async function remove(e) {
  if (!confirm(`Eintrag #${e.id} endgültig löschen?\n\n${e.text}`)) return;
  try { await api(`api/stores/${state.store}/entries/${e.id}`, { method: 'DELETE' }); msg(`#${e.id} gelöscht.`); await refresh(); }
  catch (err) { msg('Löschen fehlgeschlagen: ' + err.message, true); }
}

function setCategory(c) { state.category = c; refresh(); }

async function refresh() {
  $('refresh').classList.remove('spin'); void $('refresh').offsetWidth; $('refresh').classList.add('spin');
  try { await loadStores(); await loadCategories(); await loadEntries(); if ($('msg').className.includes('err')) msg(''); }
  catch (err) { msg('Fehler: ' + err.message, true); }
}

$('refresh').onclick = refresh;
$('category').onchange = e => setCategory(e.target.value);
$('q').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { state.q = e.target.value.trim(); loadEntries().catch(err => msg('Fehler: ' + err.message, true)); }, 250); };
refresh();
