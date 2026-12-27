/*
 * patients-plug.js 1.1, 27 Dec 2026: opens the Patient Records app from inside the Sinulog tracker (either version), and brings back the
 * patient section of the daily report. The tracker's own data is never read or changed by the app: it only gets what context() returns.
 *
 * 1.1: with a store, the app waits for the store's answer before anything counts as saved, and keeps nothing on the device.
 *
 *   const patients = SLSCIPatients.connect({ url: '../patients/?base', context: () => ({ ... see below }), store, onReport: (r) => { ... } });
 *   A button calls patients.open(). The daily report calls:  const r = await patients.report('2027-01-09');
 *
 * context() gives, all optional except places:
 *   places      [['S1', 'Station 1', 'Station'], ...]     code, name, type; only type Station can hold patients
 *   days        [['2027-01-07', 'Novena Day 1'], ...]     duty days
 *   volunteers  [['@2027-SLV012', 'Name', 'Category'], ...]
 *   volunteer   '@2027-SLV012'   who is using it          station  'S2'   where          any  true = may choose any station (Base laptop)
 *   active      { '2027-01-09': ['S1', 'S2'] }            stations that were open; a silent one is then asked about
 *   crowd       { '2027-01-09': 50000 }                   estimated people
 *   canSetup    true = this person may change the setup (officers)
 *
 * store (optional) keeps the records in one shared place:
 *   { load: async () => [entries] or { entries, all }, save: async (entries) => [ids] or { ids, nos }, watch: (fn) => stop }
 *   all = the list replaces what the app has. nos = { entry id: number it was saved with }. watch: fn(entries) = new ones from other devices.
 *   save throws when it is not saved; the error's message and code are shown in the app.
 *   Records hold health details. Use a place of their own with its own access rule, never the tracker's own data.
 *
 * A report is { day, report, words, parts, text }: numbers and setup words only, no names. report.final is false while something can still change.
 */
(function (root) {
  const P = 'slsci.patients/1';
  root.SLSCIPatients = { connect(o) {
    const url = new URL(o.url, location.href), waits = new Map(); let frame = null, box = null, ready = null, isReady = null, stop = null, was = [];
    const post = (type, x) => { if (frame && frame.contentWindow) frame.contentWindow.postMessage(Object.assign({ p: P, type }, x), url.origin); };
    const send = () => post('context', Object.assign({}, o.context ? o.context() : {}, { store: !!o.store }));
    async function hear(ev) {
      const m = ev.data; if (!frame || ev.source !== frame.contentWindow || ev.origin !== url.origin || !m || m.p !== P) return;
      if (m.type === 'hello') send(); if (m.type === 'ready') isReady();
      if (m.type === 'report') { const k = JSON.stringify(m.day), w = waits.get(k); waits.delete(k); if (w) w.forEach(f => f(m)); if (o.onReport) o.onReport(m); }
      if (o.store) try {
        if (m.type === 'load') { const a = await o.store.load(); send(); post('entries', { n: m.n, entries: Array.isArray(a) ? a : a.entries, all: !Array.isArray(a) && a.all === true }); if (o.store.watch && !stop) stop = o.store.watch((l, all) => post('entries', { entries: l, all: all === true })); }
        if (m.type === 'save') { const a = await o.store.save(m.entries); post('saved', Array.isArray(a) ? { n: m.n, ids: a } : { n: m.n, ids: (a && a.ids) || [], nos: (a && a.nos) || {} }); }
      } catch (e) { post('failed', { n: m.n, error: String(e && e.message || e), code: (e && e.code) || '' }); if (o.onProblem) o.onProblem(e); }
    }
    function start() {
      if (frame) return ready; ready = new Promise(ok => { isReady = ok; }); addEventListener('message', hear);
      box = document.createElement('div'); box.id = 'slsci-patients'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;display:none;flex-direction:column';
      const bar = document.createElement('div'); bar.style.cssText = 'display:flex;align-items:center;gap:10px;background:#1b2a5c;color:#fff;padding:6px 12px;font:600 15px Roboto,Arial,sans-serif'; bar.innerHTML = '<span style="flex:1">Patients</span><button type="button" style="font:inherit;min-height:40px;padding:6px 16px;border:0;border-radius:8px;background:#fff;color:#1b2a5c;cursor:pointer">Back to the tracker</button>'; bar.querySelector('button').onclick = () => api.close();
      frame = document.createElement('iframe'); frame.title = 'Patient Records'; frame.allow = 'clipboard-write'; frame.style.cssText = 'flex:1;border:0;width:100%'; frame.src = url.href; box.append(bar, frame); document.body.append(box); return ready;
    }
    const api = {
      open() { start(); if (box.style.display === 'none') { was = [document.body.style.overflow]; document.body.style.overflow = 'hidden'; } box.style.display = 'flex'; return ready; },
      close() { if (!box) return; box.style.display = 'none'; document.body.style.overflow = was[0] || ''; if (o.onClose) o.onClose(); },
      /** The patient section for one day, or for a list of days. Works while the app is hidden. Rejects after 40 seconds without an answer. */
      async report(day) { let t; const late = new Promise((_, no) => { t = setTimeout(() => no(new Error('The patient app did not answer')), 40000); }); try { return await Promise.race([late, (async () => { await start(); if (o.store) post('entries', { entries: ((a) => Array.isArray(a) ? a : a.entries)(await o.store.load()), all: true }); return new Promise(ok => { const k = JSON.stringify(day); waits.set(k, (waits.get(k) || []).concat(ok)); post('askReport', { day }); }); })()]); } finally { clearTimeout(t); } },
      refresh: send, remove() { if (stop) stop(); stop = null; removeEventListener('message', hear); api.close(); if (box) box.remove(); box = frame = null; }
    };
    return api;
  } };
})(window);
