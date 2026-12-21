'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('each card selects, loads and unloads independently', async () => {
  class Element {
    constructor(id) {
      this.id = id; this.value = ''; this.classes = new Set();
      this.classList = { toggle: (c, on) => on ? this.classes.add(c) : this.classes.delete(c) };
    }
    set innerHTML(html) {
      this.options = [...html.matchAll(/<option value="([^"]*)"/g)].map(match => match[1]);
      this.value = this.options[0] || '';
    }
    set value(value) {
      this._value = this.options && !this.options.includes(value) ? '' : value;
    }
    get value() { return this._value; }
  }

  const elements = Object.fromEntries(
    ['model-main', 'model-scout', 'dot-main', 'dot-scout', 'activeName-main', 'activeName-scout',
      'activeSub-main', 'activeSub-scout', 'status-scout', 'load-main', 'load-scout',
      'unload-main', 'unload-scout', 'desc-main', 'desc-scout', 'restart', 'msg', 'refresh',
      'gpu-mode', 'mode-chat', 'mode-video', 'gpu-mode-status', 'comfy-link', 'ollama']
      .map(id => [id, new Element(id)])
  );
  const loaded = instance => ({
    instance, size: 10, sizeVram: 10, expiresAt: '2026-01-01T00:00:00Z', contextLength: 4096
  });
  const model = (name, loadedOn) => ({
    name, loadedOn, installed: true, configured: true, contextLength: 4096
  });
  let data = [model('shared', [loaded('main'), loaded('scout')]), model('other', [])];
  let fail = false;
  let available = ['main', 'scout'];
  const requests = [];
  const context = vm.createContext({
    document: { getElementById: id => elements[id] },
    fetch: async (url, options) => {
      if (url === 'api/models' && fail) throw new Error('Netzwerkfehler');
      if (options?.method === 'POST') requests.push({ url, body: JSON.parse(options.body) });
      return { ok: true, json: async () => url === 'api/instances'
        ? available : url === 'api/models' ? data : { available: false } };
    },
    setInterval: () => {}
  });
  const script = path.join(__dirname, '..', 'src', 'ModelManager.Web', 'wwwroot', 'js', 'app.js');
  vm.runInContext(fs.readFileSync(script, 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(elements['status-scout'].hidden, false);
  for (const instance of ['main', 'scout']) {
    assert.equal(elements['activeName-' + instance].textContent, 'shared');
    assert.equal(elements['model-' + instance].value, 'shared');
    assert.equal(elements['load-' + instance].disabled, true);
    assert.equal(elements['unload-' + instance].disabled, false);
  }

  elements['model-scout'].value = 'other';
  elements['model-scout'].onchange();
  assert.equal(elements['model-main'].value, 'shared');
  assert.equal(elements['load-scout'].disabled, false);
  await vm.runInContext('refresh()', context);
  assert.equal(elements['model-scout'].value, 'other');

  await elements['load-scout'].onclick();
  assert.deepEqual(requests.at(-1), { url: 'api/load', body: { name: 'other', instance: 'scout' } });
  await elements['unload-scout'].onclick();
  assert.deepEqual(requests.at(-1), { url: 'api/unload', body: { name: 'shared', instance: 'scout' } });

  data = [model('shared', [loaded('main')]), model('other', [])];
  await vm.runInContext('refresh()', context);
  assert.equal(elements['activeName-scout'].textContent, 'Kein Modell geladen');
  assert.equal(elements['model-scout'].value, '');
  assert.equal(elements['unload-scout'].disabled, true);
  assert.equal(elements['unload-main'].disabled, false);

  fail = true;
  await vm.runInContext('refresh()', context);
  assert.equal(elements['activeName-main'].textContent, 'Ollama nicht erreichbar');
  assert.equal(elements['unload-main'].disabled, true);
  fail = false;
  await vm.runInContext('refresh()', context);
  assert.equal(elements['activeName-main'].textContent, 'shared');
  assert.equal(elements['unload-main'].disabled, false);

  available = ['main'];
  await vm.runInContext('loadInstances()', context);
  assert.equal(elements['status-scout'].hidden, true);
});

test('GPU mode: shows the active mode, hides Ollama without instances, posts a switch', async () => {
  const elements = new Proxy({}, { get: (t, id) => t[id] ??= {
    id, hidden: false, disabled: false, classes: new Set(),
    classList: { toggle(c, on) { on ? this.owner.classes.add(c) : this.owner.classes.delete(c); } }
  } });
  for (const id of ['mode-chat', 'mode-video']) elements[id].classList.owner = elements[id];
  let status = { available: true, mode: 'chat', state: 'idle', comfyUrl: 'http://host:8188' };
  const requests = [];
  const context = vm.createContext({
    document: { getElementById: id => elements[id] },
    confirm: () => true,
    fetch: async (url, options) => {
      if (options?.method === 'POST') requests.push({ url, body: JSON.parse(options.body) });
      return { ok: true, json: async () => url === 'api/instances' ? [] : url === 'api/gpu-mode' ? status : { available: false } };
    },
    setInterval: () => {}
  });
  const script = path.join(__dirname, '..', 'src', 'ModelManager.Web', 'wwwroot', 'js', 'app.js');
  vm.runInContext(fs.readFileSync(script, 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(elements['ollama'].hidden, true);
  assert.equal(elements['gpu-mode'].hidden, false);
  assert.equal(elements['mode-chat'].disabled, true);
  assert.equal(elements['mode-video'].disabled, false);
  assert.equal(elements['comfy-link'].hidden, true);

  await elements['mode-video'].onclick();
  assert.deepEqual(requests.at(-1), { url: 'api/gpu-mode', body: { mode: 'video' } });
  assert.equal(elements['mode-chat'].disabled, true);
  assert.equal(elements['mode-video'].disabled, true);

  status = { available: true, mode: 'video', state: 'idle', comfyUrl: 'http://host:8188' };
  await vm.runInContext('refreshGpuMode()', context);
  assert.equal(elements['comfy-link'].hidden, false);
  assert.equal(elements['comfy-link'].href, 'http://host:8188');
  assert.equal(elements['mode-video'].classes.has('on'), true);
});
