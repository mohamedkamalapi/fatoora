(function () {
  'use strict';

  var CFG = window.FATOORA_CONFIG || {};
  var SB = String(CFG.supabaseUrl || '').replace(/\/$/, '');
  var KEY = CFG.supabaseAnonKey || '';
  var DEMO = !SB || CFG.demo === true;
  var ADMIN_KEY = String(CFG.adminKey || '');
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  /* ================= utils ================= */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; }
  function money(v) { return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(v || 0); }
  function timeOf(iso) {
    try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); }
    catch (e) { return ''; }
  }
  function dayOf(iso) {
    try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }).format(new Date(iso)); }
    catch (e) { return ''; }
  }
  function cnt(n) {
    if (n === 1) return 'صنف واحد';
    if (n === 2) return 'صنفين';
    if (n >= 3 && n <= 10) return n + ' أصناف';
    return n + ' صنف';
  }
  function sameDay(a, b) {
    var x = new Date(a), y = new Date(b);
    return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
  }
  var toastTimer = null;
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.className = 'toast on' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast' + (isErr ? ' err' : ''); }, 2600);
  }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function unstore(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var ICON = {
    cam: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.6-2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
    clip: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 11.5l-7.7 7.7a4.6 4.6 0 0 1-6.5-6.5l8-8a3.1 3.1 0 0 1 4.4 4.4l-8 8a1.6 1.6 0 0 1-2.2-2.2l7-7"/></svg>',
    send: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12L4 4l3 8-3 8z"/></svg>',
    back: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    refresh: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 5v6h-6"/></svg>',
    out: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h9"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>',
    mic: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>',
    stop: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>',
    receipt: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>',
    chart: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    calc: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M8 7h8"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.3a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.9H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.7 7a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 17 4.7a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1A1.7 1.7 0 0 0 23 11a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
,
    cal: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 2.5V6M16 2.5V6M3 10h18"/></svg>'
  };

  /* ================= data layer ================= */
  var BRANCHES = [
    ['المهندسين', 'e5tq3ax5z'], ['الرحاب', 'razzrfj5k'], ['معادي 1', 'suhzkpfcj'], ['معادي 2', '89f7r9eu8'],
    ['المرغني 1', 'xgqda2kw2'], ['المرغني 2', '4hr444w2p'], ['مكرم 1', 'ude97tx86'], ['مكرم 2', 'mdhagdcjj'],
    ['الزهور 1', 'uwtdm3972'], ['الزهور 2', '7e4n86265'], ['تيوليب التجمع', 'eqgmnu7ar'], ['تيوليب الزهراء', 'q9dp2rjqs'],
    ['المقطم', 'j4qt4wuec'], ['وادي دجلة', '7t22x79a2'], ['دار الدفاع', 'jndj9rkrw'], ['اسكندرية', 'rcjbjbjr2xk']
  ].map(function (x, i) { return { id: 'b' + (i + 1), name: x[0], token: x[1], sort: i + 1 }; });

  var DKEY = 'fs.demo.v3';
  function seed() {
    var now = Date.now(), m = [];
    function at(min) { return new Date(now - min * 60000).toISOString(); }
    m.push({ id: 'm1', branch_id: 'b2', sender: 'branch', kind: 'invoice', invoice_id: 'm1', status: 'matched', created_at: at(150), file_name: 'فاتورة المورد.jpg', photo_path: 'demo/inv/فاتورة' });
    m.push({ id: 'm2', branch_id: 'b2', sender: 'branch', kind: 'item', invoice_id: 'm1', barcode: '6221031400201', qty: 24, price: 37.5, received: true, created_at: at(148), photo_path: 'demo/bc/6221031400201' });
    m.push({ id: 'm3', branch_id: 'b2', sender: 'branch', kind: 'item', invoice_id: 'm1', barcode: '6221031900114', qty: 6, price: 112, received: false, created_at: at(146), photo_path: 'demo/bc/6221031900114' });
    m.push({ id: 'm4', branch_id: 'b2', sender: 'admin', kind: 'text', note: 'الكمية التانية مش واصلة، هتتخصم.', created_at: at(120) });
    m.push({ id: 'm5', branch_id: 'b1', sender: 'branch', kind: 'item', barcode: '6223000701015', qty: 12, price: 58, received: true, created_at: at(64), photo_path: 'demo/bc/6223000701015' });
    m.push({ id: 'm6', branch_id: 'b1', sender: 'branch', kind: 'item', barcode: '6223000701022', qty: 3, price: 240, received: true, created_at: at(60), photo_path: 'demo/bc/6223000701022' });
    m.push({ id: 'm7', branch_id: 'b13', sender: 'branch', kind: 'text', note: 'الفاتورة هتوصل بكرة الصبح.', created_at: at(40) });
    return { messages: m, read: { b2: at(110) } };
  }
  function demoDB() {
    var db = load(DKEY);
    if (!db || !db.messages) { db = seed(); store(DKEY, db); }
    return db;
  }
  function demoSave(db) {
    try { localStorage.setItem(DKEY, JSON.stringify(db)); }
    catch (e) {
      db.messages.forEach(function (m, i) { if (i < db.messages.length - 6) m.photo_path = null; });
      try { localStorage.setItem(DKEY, JSON.stringify(db)); } catch (e2) {}
    }
  }
  function branchByToken(t) {
    for (var i = 0; i < BRANCHES.length; i++) if (BRANCHES[i].token === t) return BRANCHES[i];
    return null;
  }
  function branchById(id) {
    for (var i = 0; i < BRANCHES.length; i++) if (BRANCHES[i].id === id) return BRANCHES[i];
    return null;
  }

  /* --- live http --- */
  var session = null;
  try { localStorage.removeItem('fs.session'); } catch (e) {}
  function api(path, opts) {
    opts = opts || {};
    var headers = { apikey: KEY, 'Content-Type': 'application/json' };
    if (KEY) headers.Authorization = 'Bearer ' + KEY;
    if (opts.headers) for (var k in opts.headers) headers[k] = opts.headers[k];
    return fetch(SB + path, { method: opts.method || 'GET', headers: headers, body: opts.body })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(t || ('HTTP ' + r.status)); });
        return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
      });
  }
  function rpc(fn, body) { return api('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(body || {}) }); }

  /* --- images --- */
  var urlCache = {};
  function demoImg(kind, code) {
    var svg;
    if (kind === 'inv') {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420"><rect width="600" height="420" fill="#FCFBF8"/><rect width="600" height="46" fill="#E4E7EC"/><g fill="#C4C9D3"><rect x="24" y="16" width="220" height="12" rx="3"/><rect x="24" y="34" width="120" height="7" rx="3"/></g><g fill="#DDE1E8">' +
        [0, 1, 2, 3, 4, 5].map(function (i) { return '<rect x="24" y="' + (90 + i * 46) + '" width="552" height="2"/>' + [0, 1, 2, 3].map(function (j) { return '<rect x="' + (34 + j * 138) + '" y="' + (104 + i * 46) + '" width="88" height="10" rx="3"/>'; }).join(''); }).join('') + '</g><rect x="400" y="380" width="176" height="12" rx="3" fill="#B9BFCB"/></svg>';
    } else {
      svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="240"><rect width="600" height="240" fill="#FFFFFF"/><g fill="#1F2430">' +
        Array.from({ length: 46 }).map(function (_, i) { var w = [2, 1, 3, 1, 2, 1, 4][i % 7] * 2; return '<rect x="' + (40 + i * 11) + '" y="34" width="' + w + '" height="120"/>'; }).join('') +
        '</g><text x="40" y="200" font-family="monospace" font-size="30" fill="#1F2430">' + (code || '6221031400201') + '</text></svg>';
    }
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function fileUrl(path) {
    if (!path) return Promise.resolve('');
    if (urlCache[path]) return Promise.resolve(urlCache[path]);
    if (DEMO || path.indexOf('demo/') === 0) {
      var u = path.indexOf('demo/inv') === 0 ? demoImg('inv') : demoImg('bc', path.split('/').pop());
      urlCache[path] = u; return Promise.resolve(u);
    }
    var u = SB + '/storage/v1/object/public/invoices/' + path;
    urlCache[path] = u;
    return Promise.resolve(u);
  }
  function paintImages(root) {
    $$('[data-img]', root).forEach(function (el) {
      fileUrl(el.getAttribute('data-img')).then(function (u) {
        if (!u) return;
        if (false) {
          fetch(u, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
            .then(function (r) { return r.blob(); })
            .then(function (b) { el.src = URL.createObjectURL(b); })
            .catch(function () { el.src = u; });
        } else el.src = u;
      });
    });
  }

  function shrink(file) {
    return new Promise(function (res) {
      if (!file || String(file.type).indexOf('image/') !== 0) { res(null); return; }
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 760, w = img.width, h = img.height;
          if (w > max) { h = Math.round(h * max / w); w = max; }
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          try { res(c.toDataURL('image/jpeg', 0.6)); } catch (e) { res(null); }
        };
        img.onerror = function () { res(null); };
        img.src = fr.result;
      };
      fr.onerror = function () { res(null); };
      fr.readAsDataURL(file);
    });
  }

  async function uploadPhoto(token, file) {
    if (DEMO) {
      var d = await shrink(file);
      return { path: d || '', name: file.name || 'صورة' };
    }
    var ext = (String(file.name || '').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    var path = token + '/' + uid() + '.' + ext;
    var r = await fetch(SB + '/storage/v1/object/invoices/' + path, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' },
      body: file
    });
    if (!r.ok) throw new Error('upload failed');
    return { path: path, name: file.name || ('صورة.' + ext) };
  }

  /* --- data api --- */
  async function getBranchState(token) {
    if (DEMO) {
      var b = branchByToken(token);
      if (!b) return { branch: null, messages: [] };
      var db = demoDB();
      return { branch: { id: b.id, name: b.name }, messages: db.messages.filter(function (m) { return m.branch_id === b.id; }) };
    }
    return rpc('branch_state', { p_token: token });
  }
  async function sendBranchMessage(token, msg) {
    if (DEMO) {
      var b = branchByToken(token), db = demoDB();
      var m = Object.assign({ id: uid(), branch_id: b.id, sender: 'branch', created_at: new Date().toISOString(), received: true, status: 'new' }, msg);
      if (m.kind === 'item' && !m.invoice_id) {
        var lastInv = null;
        db.messages.forEach(function (x) { if (x.branch_id === b.id && x.kind === 'invoice') lastInv = x; });
        if (lastInv && sameDay(lastInv.created_at, m.created_at)) m.invoice_id = lastInv.id;
      }
      if (m.kind === 'invoice') m.invoice_id = m.id;
      db.messages.push(m); demoSave(db);
      return m;
    }
    return rpc('branch_send', {
      p_token: token, p_kind: msg.kind, p_photo_path: msg.photo_path || null, p_file_name: msg.file_name || null,
      p_barcode: msg.barcode || null, p_qty: msg.qty == null ? null : msg.qty, p_price: msg.price == null ? null : msg.price,
      p_note: msg.note || null
    });
  }
  async function adminThreads() {
    if (DEMO) {
      var db = demoDB(), out = [];
      BRANCHES.forEach(function (b) {
        var ms = db.messages.filter(function (m) { return m.branch_id === b.id; });
        if (!ms.length) return;
        var last = ms[ms.length - 1];
        var readAt = db.read && db.read[b.id] ? new Date(db.read[b.id]).getTime() : 0;
        var unread = ms.filter(function (m) { return m.sender === 'branch' && new Date(m.created_at).getTime() > readAt; }).length;
        out.push({ id: b.id, name: b.name, last_at: last.created_at, last_preview: previewOf(last), unread: unread });
      });
      out.sort(function (x, y) { return new Date(y.last_at) - new Date(x.last_at); });
      return out;
    }
    return rpc('admin_threads', { p_token: A.token || null });
  }
  async function adminOpen(branchId) {
    if (DEMO) {
      var db = demoDB(), b = branchById(branchId);
      db.read = db.read || {};
      db.read[branchId] = new Date().toISOString();
      demoSave(db);
      return { branch: { id: b.id, name: b.name }, messages: db.messages.filter(function (m) { return m.branch_id === branchId; }) };
    }
    return rpc('admin_open', { p_branch_id: branchId, p_token: A.token || null });
  }
  async function adminPatch(id, patch) {
    if (DEMO) {
      var db = demoDB();
      db.messages.forEach(function (m) { if (m.id === id) for (var k in patch) m[k] = patch[k]; });
      demoSave(db); return;
    }
    if (A.token && !(session && session.access_token)) {
      await rpc('admin_patch', { p_id: id, p_received: patch.received == null ? null : patch.received, p_status: patch.status || null, p_token: A.token });
      return;
    }
    await api('/rest/v1/messages?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(patch) });
  }
  async function adminSend(branchId, text) {
    if (DEMO) {
      var db = demoDB();
      db.messages.push({ id: uid(), branch_id: branchId, sender: 'admin', kind: 'text', note: text, created_at: new Date().toISOString() });
      demoSave(db); return;
    }
    if (A.token && !(session && session.access_token)) {
      await rpc('admin_send', { p_branch_id: branchId, p_text: text, p_token: A.token });
      return;
    }
    await api('/rest/v1/messages', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ branch_id: branchId, sender: 'admin', kind: 'text', note: text }) });
  }
  async function adminExport() {
    if (DEMO) {
      var db = demoDB(), rows = [];
      db.messages.forEach(function (m) {
        if (m.kind !== 'item') return;
        var inv = null;
        if (m.invoice_id) db.messages.forEach(function (x) { if (x.id === m.invoice_id) inv = x; });
        rows.push({
          created_at: m.created_at, branch: (branchById(m.branch_id) || {}).name || '',
          barcode: m.barcode || '', qty: m.qty || 0, price: m.price || 0, received: m.received !== false,
          status: inv ? inv.status : 'new', note: m.note || ''
        });
      });
      rows.sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
      return rows;
    }
    return rpc('admin_export', { p_token: A.token || null });
  }
  function previewOf(m) {
    if (m.kind === 'item') return (m.qty ? m.qty + ' × ' + money(m.price) : 'صنف') + (m.barcode ? ' · ' + m.barcode : '');
    if (m.kind === 'invoice') return 'فاتورة المورد';
    if (m.kind === 'voice') return m.transcript || 'رسالة صوتية';
    return m.note || '';
  }

  var VCSS = '<style>' +
    '.recbar{display:flex;align-items:center;gap:8px;padding:9px 14px;background:#FFF6F5;border-top:1px solid #F5DEDB;font-size:13px;color:#B42318}' +
    '.recbar[hidden]{display:none}' +
    '.rdot{width:9px;height:9px;border-radius:50%;background:#E5484D;animation:rp 1s infinite}' +
    '@keyframes rp{50%{opacity:.2}}' +
    '.cbtn.rec{background:#E5484D;border-color:#E5484D;color:#fff}' +
    '.cbtn.clip{width:auto;padding:0 7px;gap:4px;font-size:9.5px;font-weight:600;white-space:nowrap}' +
    '.chint{font-size:11.5px;color:#123262;text-align:center;line-height:1.65;padding:2px 4px}' +
    '.chint b{font-weight:700}' +
    '.dp-bg{position:fixed;inset:0;background:#fff;z-index:80;overflow-y:auto;-webkit-overflow-scrolling:touch}' +
    '.dp{max-width:520px;margin:0 auto;padding:14px 14px 28px}' +
    '.dp-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}' +
    '.dp-h b{font-size:15px;color:#123262}' +
    '.dp-m{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:14px 0 8px}' +
    '.dp-m b{font-size:14px;color:#123262}' +
    '.dp-m button{width:36px;height:36px;border-radius:10px;border:1px solid #E4E7EC;background:#fff;font-size:18px;line-height:1;color:#123262}' +
    '.dp-w,.dp-g{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}' +
    '.dp-w span{font-size:10.5px;color:#7A8296;text-align:center;padding:4px 0}' +
    '.dp-g button{aspect-ratio:1;border:0;border-radius:10px;background:#F6F8FB;color:#1F2430;font:inherit;font-size:13px}' +
    '.dp-g button.sel{background:#123262;color:#fff;font-weight:700}' +
    '.dp-g button.td{outline:1.5px solid #0E7C3A;outline-offset:-2px}' +
    '.dp-g .em{visibility:hidden}' +
    '.dp .btn-block{margin-top:14px}' +
    '.voice{min-width:180px}' +
    '.voice audio{width:100%;height:36px;display:block;margin-bottom:6px}' +
    '.vtxt{margin-top:7px;border-top:1px dashed #E4E7EC;padding-top:7px;line-height:1.5}' +
    '.calc-bg{position:fixed;inset:0;background:rgba(18,32,60,.42);display:flex;align-items:flex-end;justify-content:center;z-index:90}' +
    '.calc{width:100%;max-width:430px;background:#fff;border-radius:22px 22px 0 0;padding:14px 14px 18px;box-shadow:0 -10px 34px rgba(18,32,60,.2)}' +
    '.calc-h{display:flex;align-items:center;gap:8px;margin-bottom:10px}' +
    '.calc-h b{font-size:15px;color:#123262}' +
    '.calc-d{background:#F7F9FC;border:1px solid #EDEFF3;border-radius:14px;padding:10px 14px;direction:ltr;text-align:right;min-height:72px;display:flex;flex-direction:column;justify-content:flex-end}' +
    '.calc-e{font-size:12px;color:#9aa1b0;min-height:15px}' +
    '.calc-v{font-size:30px;font-weight:700;color:#123262;word-break:break-all;line-height:1.2}' +
    '.calc-g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px;direction:ltr}' +
    '.calc-g button{height:50px;border-radius:14px;border:1px solid #EDEFF3;background:#fff;font:inherit;font-size:19px;font-weight:600;color:#1F2430;cursor:pointer}' +
    '.calc-g button.op{color:#123262;background:#F2F5FA}' +
    '.calc-g button.eq{background:#123262;border-color:#123262;color:#fff;grid-row:span 2}' +
    '.calc-g button.fn{color:#B42318;background:#FFF6F5;border-color:#F7E2DF}' +
    '.calc-g button.zero{grid-column:span 2}' +
    '.calc-acts{display:flex;gap:8px;margin-top:10px;direction:rtl}' +
    '.subtabs{display:flex;gap:6px;overflow-x:auto;padding:0 0 10px;-webkit-overflow-scrolling:touch}' +
    '.subtab{flex:0 0 auto;border:1px solid #E4E7EC;background:#fff;color:#54607A;font:inherit;font-size:12px;padding:8px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}' +
    '.subtab.on{background:#123262;border-color:#123262;color:#fff;font-weight:700}' +
    '.invcard{background:#fff;border:1px solid #EDEFF3;border-radius:16px;padding:12px 14px;margin-bottom:10px}' +
    '.invh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}' +
    '.invh b{font-size:14px;color:#123262}' +
    '.invrow{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;color:#54607A;padding:3px 0}' +
    '.invrow b{color:#1F2430;font-weight:600}' +
    '.invrow.net{border-top:1px dashed #E4E7EC;margin-top:7px;padding-top:8px}' +
    '.invrow.net span,.invrow.net b{color:#123262;font-weight:700;font-size:14px}' +
    '.invrow .warn{color:#B26A00}' +
    '.accbar{display:flex;align-items:center;gap:8px;margin-bottom:10px}' +
    '.ifields{margin-top:8px;border-top:1px dashed #E4E7EC;padding-top:8px}' +
    '.ifrow{display:flex;align-items:center;gap:6px;margin-bottom:6px}' +
    '.ifrow>span{font-size:12px;color:#7A8296;width:44px;flex:0 0 auto}' +
    '.ifin{flex:1;min-width:0;border:1px solid #E4E7EC;border-radius:10px;padding:7px 9px;font:inherit;font-size:13px;color:#1F2430;background:#fff}' +
    '.icalc{flex:0 0 auto;width:34px;height:34px;border-radius:10px;border:1px solid #123262;background:#123262;color:#fff;font-size:15px;font-weight:700;cursor:pointer}' +
    '.chips{display:flex;gap:6px;flex-wrap:wrap}' +
    '.chip2{border:1px solid #E4E7EC;background:#fff;color:#54607A;font:inherit;font-size:12px;padding:7px 12px;border-radius:999px;cursor:pointer}' +
    '.chip2.on{background:#123262;border-color:#123262;color:#fff;font-weight:700}' +
    '.invgroup{border:1px solid #E4E7EC;border-radius:14px;padding:8px;margin:10px 0;background:#FBFCFE}' +
    '.invgh{display:flex;align-items:center;gap:8px;padding:2px 4px 8px;font-size:13px;color:#123262}' +
    '.invgh .lbl{font-size:11px;color:#7A8296;font-weight:400}' +
    '.invkids{padding-inline-start:8px;border-inline-start:3px solid #DCE3EE;margin-top:6px}' +
    '.invgroup .bub{max-width:100%;width:100%}' +
    '.invgroup .bub .ph{object-fit:contain;background:#F7F9FC}' +
    '.invsep{display:flex;align-items:center;gap:8px;margin:16px 0 8px;padding:0 2px}' +
    '.invsep:before,.invsep:after{content:"";flex:1;height:1px;background:#DCE3EE}' +
    '.invsep b{font-size:12px;font-weight:700;color:#123262;white-space:nowrap}' +
    '.invsep .lbl{font-size:10.5px;color:#7A8296;white-space:nowrap}' +
    '.invsep.done b{color:#0E7C3A}' +
    '.invsep.done:before,.invsep.done:after{background:#CFE6D5}' +
    '.closebar{position:fixed;left:0;right:0;bottom:calc(58px + var(--safe-b));z-index:39;padding:8px 12px;background:#F3F6EC;border-top:1px solid #E2EAD4}' +
    '.closebar-in{max-width:720px;margin:0 auto}' +
    '.closebar .btn{width:100%}' +
    '.thread.hasbar{padding-bottom:calc(164px + var(--safe-b))}' +
    '.invno{margin-top:8px}' +
    '.invno .inp{font-size:12px;padding:7px 9px}' +
    '.sel{padding:6px 8px;font-size:12px;min-height:34px;width:auto;border-radius:10px}' +
    '.statgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}' +
    '.stat{background:#fff;border:1px solid #EDEFF3;border-radius:16px;padding:14px}' +
    '.stat-v{font-size:26px;font-weight:700;color:#123262;line-height:1.15}' +
    '.stat-v.ok{color:#0E7C5A}' +
    '.stat-v.warn{color:#B26A00}' +
    '.stat-l{font-size:12px;color:#7A8296;margin-top:5px}' +
    '</style>';

  /* ================= voice ================= */
  var REC = { mr: null, chunks: [], t0: 0, tick: null, sr: null, text: '', stream: null, active: false };

  function recSupported() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
  function fmtDur(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function audioUrl(path) { if (!path) return ''; if (DEMO || path.indexOf('demo/') === 0) return ''; return SB + '/storage/v1/object/public/invoices/' + path; }

  async function uploadBlob(token, blob, ext, mime) {
    if (DEMO) return { path: 'demo/' + uid() + '.' + ext };
    var path = token + '/' + uid() + '.' + ext;
    var r = await fetch(SB + '/storage/v1/object/invoices/' + path, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': mime || 'application/octet-stream', 'x-upsert': 'false' },
      body: blob
    });
    if (!r.ok) throw new Error('upload ' + r.status);
    return { path: path };
  }

  async function sendBranchVoice(token, path, dur, text) {
    if (DEMO) return sendBranchMessage(token, { kind: 'voice', audio_path: path, duration_s: dur, transcript: text || '' });
    return rpc('branch_send_voice', { p_token: token, p_audio_path: path, p_duration: dur, p_transcript: text || null });
  }

  function recTick() { var el = $('#rectime'); if (el) el.textContent = fmtDur((Date.now() - REC.t0) / 1000); }

  function startTranscribe() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    try {
      var r = new SR();
      r.lang = 'ar-EG'; r.continuous = true; r.interimResults = false;
      r.onresult = function (e) {
        for (var i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) REC.text = (REC.text + ' ' + e.results[i][0].transcript).trim();
        }
      };
      r.onerror = function () {};
      r.onend = function () { if (REC.active && REC.sr) { try { r.start(); } catch (err) {} } };
      r.start();
      REC.sr = r;
    } catch (e) { REC.sr = null; }
  }

  function stopTranscribe() { if (REC.sr) { try { REC.sr.onend = null; REC.sr.stop(); } catch (e) {} REC.sr = null; } }

  function recUI(on) {
    var mic = $('#mic'), bar = $('#recbar');
    if (mic) { mic.classList[on ? 'add' : 'remove']('rec'); mic.innerHTML = on ? ICON.stop : ICON.mic; }
    if (bar) bar.hidden = !on;
  }

  async function startRec() {
    if (!recSupported()) { toast('المتصفح ده مش بيسجل صوت', true); return; }
    if (REC.active) return;
    try {
      var st = await navigator.mediaDevices.getUserMedia({ audio: true });
      REC.stream = st;
      var types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      var mime = '';
      for (var i = 0; i < types.length; i++) { if (window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(types[i])) { mime = types[i]; break; } }
      REC.chunks = []; REC.text = ''; REC.t0 = Date.now(); REC.active = true;
      REC.mr = mime ? new MediaRecorder(st, { mimeType: mime }) : new MediaRecorder(st);
      REC.mr.ondataavailable = function (e) { if (e.data && e.data.size) REC.chunks.push(e.data); };
      REC.mr.start();
      startTranscribe();
      recUI(true);
      recTick();
      REC.tick = setInterval(recTick, 500);
    } catch (e) {
      REC.active = false; recUI(false);
      toast('مش قادر أوصل للمايك، اسمح للتطبيق بالمايك', true); console.error(e);
    }
  }

  function cancelRec() {
    REC.active = false;
    stopTranscribe();
    clearInterval(REC.tick);
    if (REC.mr && REC.mr.state !== 'inactive') { try { REC.mr.stop(); } catch (e) {} }
    if (REC.stream) REC.stream.getTracks().forEach(function (t) { t.stop(); });
    REC.mr = null; REC.stream = null; REC.chunks = []; REC.text = '';
    recUI(false);
  }

  async function finishRec() {
    if (!REC.mr || REC.mr.state === 'inactive') return;
    var dur = Math.round((Date.now() - REC.t0) / 1000);
    var mr = REC.mr;
    await new Promise(function (res) { mr.onstop = res; try { mr.stop(); } catch (e) { res(); } });
    stopTranscribe(); clearInterval(REC.tick);
    if (REC.stream) REC.stream.getTracks().forEach(function (t) { t.stop(); });
    var mime = String(mr.mimeType || 'audio/webm').split(';')[0];
    var blob = new Blob(REC.chunks, { type: mime });
    var text = REC.text;
    REC.active = false; REC.mr = null; REC.stream = null; REC.chunks = [];
    recUI(false);
    if (blob.size < 1200 || dur < 1) { toast('التسجيل قصير جداً، جرّب تاني', true); return; }
    toast('بنرفع الرسالة الصوتية…');
    try {
      var ext = mime.indexOf('mp4') >= 0 ? 'm4a' : (mime.indexOf('ogg') >= 0 ? 'ogg' : 'webm');
      var up = await uploadBlob(B.token, blob, ext, mime);
      await sendBranchVoice(B.token, up.path, dur, text);
      await refreshBranch();
      toast(text ? 'الصوت وصل' : 'الصوت وصل من غير نص');
    } catch (e) { toast('الإرسال فشل، جرّب تاني', true); console.error(e); }
  }

  function micTap() { if (REC.active) finishRec(); else startRec(); }

  /* ================= calculator ================= */
  var CALC = { cur: '0', acc: null, op: null, expr: '', done: false, target: null };

  function calcNum(n) { return String(Math.round(n * 1e6) / 1e6); }
  function calcApply(a, b, op) {
    if (op === '+') return a + b;
    if (op === '−') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') return b === 0 ? NaN : a / b;
    return b;
  }
  function calcRender() {
    var v = $('#calcV'), e = $('#calcE');
    if (v) v.textContent = CALC.cur;
    if (e) e.textContent = CALC.expr;
  }
  function calcKey(k) {
    if (k === 'C') { CALC = { cur: '0', acc: null, op: null, expr: '', done: false }; calcRender(); return; }
    if (k === '⌫') { CALC.cur = CALC.cur.length > 1 ? CALC.cur.slice(0, -1) : '0'; calcRender(); return; }
    if (k === '=') {
      if (CALC.acc !== null && CALC.op) {
        var b = parseFloat(CALC.cur);
        var r = calcApply(CALC.acc, b, CALC.op);
        CALC.expr = calcNum(CALC.acc) + ' ' + CALC.op + ' ' + calcNum(b) + ' =';
        CALC.cur = isFinite(r) ? calcNum(r) : 'خطأ';
        CALC.acc = null; CALC.op = null; CALC.done = true;
      }
      calcRender();
      if (CALC.target && CALC.cur !== 'خطأ') {
        var t = CALC.target;
        t.value = CALC.cur;
        t.dispatchEvent(new Event('change'));
        CALC.target = null;
        closeCalc();
        toast('الناتج اتحط');
      }
      return;
    }
    if (k === '+' || k === '−' || k === '×' || k === '÷') {
      var v = parseFloat(CALC.cur);
      if (!isFinite(v)) v = 0;
      CALC.acc = CALC.acc === null ? v : calcApply(CALC.acc, v, CALC.op);
      CALC.op = k; CALC.cur = calcNum(CALC.acc); CALC.done = true;
      CALC.expr = calcNum(CALC.acc) + ' ' + k;
      calcRender(); return;
    }
    if (k === '.') {
      if (CALC.done) { CALC.cur = '0.'; CALC.done = false; calcRender(); return; }
      if (CALC.cur.indexOf('.') < 0) CALC.cur += '.';
      calcRender(); return;
    }
    if (CALC.done) { CALC.cur = '0'; CALC.done = false; CALC.expr = ''; }
    CALC.cur = CALC.cur === '0' ? k : CALC.cur + k;
    calcRender();
  }

  function closeCalc() { var b = $('#calcBg'); if (b) b.remove(); }

  function useCalcResult() {
    var val = CALC.cur;
    if (val === 'خطأ') { toast('الناتج مش سليم', true); return; }
    var price = $('#sPrice');
    if (price) { price.value = val; closeCalc(); toast('السعر اتحط'); return; }
    var txt = $('#txt');
    if (txt) {
      txt.value = val;
      txt.dispatchEvent(new Event('input'));
      closeCalc();
      toast('الناتج اتحط في الرسالة');
      return;
    }
    closeCalc();
  }

  function openCalc(target) {
    closeCalc();
    CALC.target = target || null;
    if (!document.getElementById('vcss')) {
      var st = document.createElement('style');
      st.id = 'vcss';
      st.innerHTML = VCSS.replace(/^<style>/, '').replace(/<\/style>$/, '');
      document.head.appendChild(st);
    }
    var keys = [
      ['C', 'fn'], ['⌫', 'fn'], ['÷', 'op'], ['×', 'op'],
      ['7', ''], ['8', ''], ['9', ''], ['−', 'op'],
      ['4', ''], ['5', ''], ['6', ''], ['+', 'op'],
      ['1', ''], ['2', ''], ['3', ''], ['=', 'eq'],
      ['0', 'zero'], ['.', '']
    ];
    var g = keys.map(function (k) {
      return '<button data-k="' + k[0] + '" class="' + k[1] + '">' + k[0] + '</button>';
    }).join('');
    var wrap = document.createElement('div');
    wrap.className = 'calc-bg'; wrap.id = 'calcBg';
    wrap.innerHTML = '<div class="calc">' +
      '<div class="calc-h"><b>آلة حاسبة</b><span style="flex:1"></span>' +
      '<button class="tb-btn" id="calcX" aria-label="إغلاق">✕</button></div>' +
      '<div class="calc-d"><div class="calc-e" id="calcE"></div><div class="calc-v" id="calcV">0</div></div>' +
      '<div class="calc-g">' + g + '</div>' +
      '<div class="calc-acts"><button class="btn btn-block" id="calcCopy">نسخ الناتج</button>' +
      '<button class="btn btn-primary btn-block" id="calcUse">استخدمه في الرسالة</button></div>' +
      '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) closeCalc(); });
    $$('.calc-g button', wrap).forEach(function (b) {
      b.addEventListener('click', function () { calcKey(b.getAttribute('data-k')); });
    });
    $('#calcX').addEventListener('click', closeCalc);
    $('#calcUse').addEventListener('click', useCalcResult);
    $('#calcCopy').addEventListener('click', function () {
      var t = CALC.cur;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast('اتنسخ'); }).catch(function () { toast(t); });
      else toast(t);
    });
    calcRender();
  }

  /* ================= shared pieces ================= */
  function topbarHTML(sub, right) {
    return '<header class="topbar"><div class="topbar-in">' +
      '<div class="brand"><img src="icon-192.png" alt=""><b>فواتير صناع</b></div>' +
      '<div class="topbar-act">' + (right || '') + '</div>' +
      '</div><div class="subbar"><div class="subbar-in">' + sub + '</div></div></header>';
  }
  function statusPill(s) {
    var map = { new: ['new', 'جديد'], matched: ['matched', 'مطابق'], sent: ['sent', 'مرسل للحسابات'] };
    var v = map[s] || map['new'];
    return '<span class="pill ' + v[0] + '">' + v[1] + '</span>';
  }
  function bubbleHTML(m, isAdmin) {
    var side = m.sender === 'admin' ? 'them' : 'me';
    var inner = '';
    if (m.kind === 'item') {
      inner = (m.photo_path ? '<img class="ph" data-img="' + esc(m.photo_path) + '" alt="">' : '') +
        '<div class="meta">' +
          '<div class="brow"><span class="bqty">' + (m.qty || 0) + ' × ' + money(m.price) + '</span>' +
          '<span class="btot">' + money((m.qty || 0) * (m.price || 0)) + '</span></div>' +
          '<div class="bcode">' + esc(m.barcode || '') + '</div>' +
          (Number(m.returned_qty || 0) > 0 ? '<div class="bcode" style="color:#B26A00">مرتجع ' + m.returned_qty + '</div>' : '') +
        '</div>' +
        (isAdmin ? '<div class="recv">' +
          '<button class="chip ' + (m.received !== false ? 'on' : 'off') + '" data-recv="' + esc(m.id) + '">' +
          (m.received !== false ? 'وصل' : 'مش مستلم') + '</button></div>' : itemFieldsHTML(m));
    } else if (m.kind === 'invoice') {
      inner = (m.photo_path ? '<img class="ph tall" data-img="' + esc(m.photo_path) + '" alt="">' : '') +
        '<div class="att"><div><div class="nm">فاتورة المورد · #' + invCode(m.id) + '</div><div class="bcode">' + timeOf(m.created_at) + '</div></div>' +
        (isAdmin ? '' : '<span style="margin-inline-start:auto">' + (m.closed_at ? '<span class="pill matched">مقفولة</span>' : ((m.approved || m.status === 'sent') ? '<span class="pill matched">خلصت</span>' : statusPill(m.status))) + '</span>') + '</div>' +
        (isAdmin ? '<div class="invno"><input class="inp" data-invno="' + esc(m.id) + '" placeholder="رقم فاتورة المورد" value="' + esc(m.supplier_no || '') + '" dir="ltr"></div>' +
          '<div class="seg" data-inv="' + esc(m.id) + '">' +
          ['new', 'matched', 'sent'].map(function (k) {
            return '<button data-st="' + k + '" class="' + ((m.status || 'new') === k ? 'on' : '') + '">' +
              ({ new: 'جديد', matched: 'مطابق', sent: 'مرسل' })[k] + '</button>';
          }).join('') + '</div>' : '');
    } else if (m.kind === 'voice') {
      inner = '<div class="voice">' +
        (audioUrl(m.audio_path) ? '<audio controls preload="metadata" src="' + esc(audioUrl(m.audio_path)) + '"></audio>' : '') +
        '<div class="brow"><span class="bcode">رسالة صوتية · ' + fmtDur(m.duration_s) + '</span></div>' +
        (m.transcript ? '<div class="txt vtxt">' + esc(m.transcript) + '</div>'
          : '<div class="bcode" style="margin-top:6px">مفيش نص تلقائي للرسالة دي</div>') +
        '</div>';
    } else {
      inner = '<div class="txt">' + esc(m.note || '') + '</div>';
    }
    return '<div class="row ' + side + '"><div class="bub" data-photo="' + esc(m.photo_path || '') + '">' + inner + '</div></div>';
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoToday() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtDateAr(iso) {
    if (!iso) return '';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length !== 3) return '';
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function parseDateTxt(t) {
    t = String(t || '').trim();
    if (!t) return null;
    var m, d, mo, y;
    if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = t.match(/^(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})\s*[\/\-\.]\s*(\d{2,4})$/))) {
      d = +m[1]; mo = +m[2]; y = +m[3];
      if (y < 100) y += 2000;
      if (mo > 12 && d <= 12) { var tmp = d; d = mo; mo = tmp; }
    } else return null;
    if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100)) return null;
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return y + '-' + pad2(mo) + '-' + pad2(d);
  }
  function saveItemField(inp) {
    var id = inp.getAttribute('data-m'), f = inp.getAttribute('data-f');
    var body = { p_token: B.token, p_message_id: id };
    if (f === 'qty') body.p_qty = inp.value === '' ? null : num(inp.value);
    if (f === 'price') body.p_price = inp.value === '' ? null : num(inp.value);
    if (f === 'date') {
      var iso = parseDateTxt(inp.value);
      if (inp.value.trim() && !iso) {
        toast('التاريخ مش مفهوم، اكتبه زي 12/09/2026', true);
        inp.value = fmtDateAr(inp.getAttribute('data-iso') || '');
        return;
      }
      inp.setAttribute('data-iso', iso || '');
      inp.value = fmtDateAr(iso || '');
      body.p_item_date = iso;
    }
    rpc('branch_item_update', body).then(function () { toast('اتحفظ'); }).catch(function (e) { toast('الحفظ فشل', true); console.error(e); });
  }
  function openDatePicker(inp) {
    var cur = inp.getAttribute('data-iso') || isoToday();
    var d0 = new Date(cur + 'T00:00:00');
    var vy = d0.getFullYear(), vm = d0.getMonth(), sel = cur;
    var wrap = document.createElement('div');
    wrap.className = 'dp-bg';
    var DAYS = ['السبت', 'الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'];
    var MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    wrap.innerHTML = '<div class="dp">' +
      '<div class="dp-h"><b>تاريخ الصنف</b><button class="btn btn-sm btn-ghost" id="dpx">إلغاء</button></div>' +
      '<div class="field"><label>أو اكتب التاريخ</label><input class="inp" id="dpTxt" inputmode="numeric" autocomplete="off" placeholder="يوم/شهر/سنة" value="' + fmtDateAr(sel) + '"></div>' +
      '<div class="dp-m"><button id="dpNext" aria-label="الشهر اللي جاي">\u2039</button><b id="dpTitle"></b><button id="dpPrev" aria-label="الشهر اللي فات">\u203a</button></div>' +
      '<div class="dp-w">' + DAYS.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      '<div class="dp-g" id="dpGrid"></div>' +
      '<button class="btn btn-block" id="dpToday">النهاردة</button>' +
      '</div>';
    document.body.appendChild(wrap);
    var grid = wrap.querySelector('#dpGrid'), title = wrap.querySelector('#dpTitle');
    function draw() {
      title.textContent = MON[vm] + ' ' + vy;
      var off = (new Date(vy, vm, 1).getDay() + 1) % 7;
      var days = new Date(vy, vm + 1, 0).getDate();
      var h = '', i, d, iso;
      for (i = 0; i < off; i++) h += '<button class="em" tabindex="-1"></button>';
      for (d = 1; d <= days; d++) {
        iso = vy + '-' + pad2(vm + 1) + '-' + pad2(d);
        h += '<button data-d="' + iso + '" class="' + (iso === sel ? 'sel' : '') + (iso === isoToday() ? ' td' : '') + '">' + d + '</button>';
      }
      grid.innerHTML = h;
    }
    function close() { wrap.remove(); }
    function apply(iso) {
      inp.value = fmtDateAr(iso);
      inp.setAttribute('data-iso', iso);
      saveItemField(inp);
      close();
    }
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('#dpx').addEventListener('click', close);
    wrap.querySelector('#dpPrev').addEventListener('click', function () { vm--; if (vm < 0) { vm = 11; vy--; } draw(); });
    wrap.querySelector('#dpNext').addEventListener('click', function () { vm++; if (vm > 11) { vm = 0; vy++; } draw(); });
    wrap.querySelector('#dpToday').addEventListener('click', function () { apply(isoToday()); });
    grid.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-d]') : null;
      if (b) apply(b.getAttribute('data-d'));
    });
    var tx = wrap.querySelector('#dpTxt');
    tx.addEventListener('change', function () {
      var iso = parseDateTxt(tx.value);
      if (!iso) { toast('التاريخ مش مفهوم، اكتبه زي 12/09/2026', true); return; }
      apply(iso);
    });
    draw();
  }
  function itemFieldsHTML(m) {
    var d = m.item_date ? String(m.item_date).slice(0, 10) : '';
    var id = esc(m.id);
    return '<div class="ifields">' +
      '<div class="ifrow"><span>الكمية</span>' +
        '<input class="ifin" inputmode="decimal" data-f="qty" data-m="' + id + '" value="' + (m.qty == null ? '' : m.qty) + '" placeholder="0">' +
        '<button class="icalc" data-calc="qty" data-m="' + id + '" aria-label="حاسبة">=</button></div>' +
      '<div class="ifrow"><span>السعر</span>' +
        '<input class="ifin" inputmode="decimal" data-f="price" data-m="' + id + '" value="' + (m.price == null ? '' : m.price) + '" placeholder="0.00">' +
        '<button class="icalc" data-calc="price" data-m="' + id + '" aria-label="حاسبة">=</button></div>' +
      '<div class="ifrow"><span>التاريخ</span>' +
        '<input class="ifin" type="text" inputmode="numeric" autocomplete="off" data-f="date" data-m="' + id + '" data-iso="' + d + '" value="' + fmtDateAr(d) + '" placeholder="يوم/شهر/سنة">' +
        '<button class="icalc" data-datepick="' + id + '" aria-label="اختار التاريخ">' + ICON.cal + '</button></div>' +
      '</div>';
  }

  function invoiceBlockHTML(inv, kids) {
    return '<div class="invgroup">' +
      '<div class="invsep"><b>فاتورة #' + invCode(inv.id) + '</b>' +
        '<span class="lbl">' + (inv.supplier_name ? esc(inv.supplier_name) : 'من غير مورد') + '</span>' +
        '<span class="lbl">' + (inv.supplier_no ? 'رقم ' + esc(inv.supplier_no) : 'من غير رقم') + '</span>' +
        '<span class="lbl">' + (kids.length ? cnt(kids.length) : 'لسه مفيش أصناف') + '</span>' +
        (inv.closed_at ? '<span class="lbl">· مقفولة ✓</span>' : '') + '</div>' +
      bubbleHTML(inv, true) +
      (kids.length ? '<div class="invkids">' + kids.map(function (k) { return bubbleHTML(k, true); }).join('') + '</div>' : '') +
      (inv.closed_at ? closeSepHTML(inv) : '') +
      '</div>';
  }

  function threadGroupedHTML(messages) {
    var byInv = {}, loose = [], looseDone = [], out = '';
    messages.forEach(function (m) { if (m.kind === 'invoice') byInv[m.id] = []; });
    messages.forEach(function (m) {
      if (m.kind === 'item') {
        if (m.invoice_id && byInv[m.invoice_id]) byInv[m.invoice_id].push(m);
        else if (m.closed_at) looseDone.push(m);
        else loose.push(m);
      }
    });
    messages.forEach(function (m) {
      if (m.kind === 'invoice') out += invoiceBlockHTML(m, byInv[m.id] || []);
      else if (m.kind === 'item') return;
      else out += bubbleHTML(m, true);
    });
    if (loose.length) {
      out += '<div class="invgroup noloose"><div class="invsep"><b>أصناف من غير فاتورة</b><span class="lbl">' + cnt(loose.length) + '</span></div>' +
        '<div class="invkids">' + loose.map(function (k) { return bubbleHTML(k, true); }).join('') + '</div></div>';
    }
    if (looseDone.length) {
      out += '<div class="invgroup noloose"><div class="invsep done"><b>تمت الفاتورة</b><span class="lbl">أصناف من غير فاتورة · اتقفلت</span></div>' +
        '<div class="invkids">' + looseDone.map(function (k) { return bubbleHTML(k, true); }).join('') + '</div></div>';
    }
    return out;
  }

  function invSepHTML(m) {
    return '<div class="invsep"><b>فاتورة المورد #' + invCode(m.id) + '</b>' +
      '<span class="lbl">الأصناف اللي تحتها بتتبعها</span></div>';
  }

  function closeSepHTML(inv) {
    return '<div class="invsep done"><b>تمت فاتورة #' + invCode(inv.id) + '</b>' +
      '<span class="lbl">اتقفلت</span></div>';
  }

  function looseSepHTML() {
    return '<div class="invsep"><b>أصناف من غير فاتورة</b><span class="lbl">مش مربوطة بفاتورة</span></div>';
  }

  function closeBarHTML() {
    var open = null;
    B.messages.forEach(function (m) { if (m.kind === 'invoice') open = m; });
    var openInv = open && !open.closed_at ? open : null;
    var hasItems = openInv ? B.messages.some(function (m) { return m.kind === 'item' && m.invoice_id === openInv.id; }) : false;
    if (openInv && hasItems) {
      return '<div class="closebar"><div class="closebar-in">' +
        '<button class="btn btn-primary" id="doneInv" data-inv="' + esc(openInv.id) + '">تم الفاتورة #' + invCode(openInv.id) + '</button>' +
        '</div></div>';
    }
    var looseOpen = B.messages.filter(function (m) { return m.kind === 'item' && !m.invoice_id && !m.closed_at; });
    if (looseOpen.length) {
      return '<div class="closebar"><div class="closebar-in">' +
        '<button class="btn btn-primary" id="doneInv" data-inv="">تم الفاتورة · ' + cnt(looseOpen.length) + '</button>' +
        '</div></div>';
    }
    if (openInv) {
      return '<div class="closebar hint"><div class="closebar-in"><div class="chint">' +
        'صوّر <b>أصناف الفاتورة #' + invCode(openInv.id) + '</b> من زرار الكاميرا — أول ما ينزل صنف هيظهرلك زرار <b>تم الفاتورة</b>' +
        '</div></div></div>';
    }
    return '';
  }

  function threadHTML(messages, isAdmin) {
    if (!messages.length) {
      return '<div class="empty"><div class="ic">' +
        '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>' +
        '</div><b>لسه مفيش حاجة</b><span>صوّر باركود أي صنف مش على السيستم وابعته</span></div>';
    }
    var out = '', lastDay = '', curKey = '', byInv = {};
    messages.forEach(function (m) { if (m.kind === 'invoice') byInv[m.id] = m; });
    messages.forEach(function (m, i) {
      var d = dayOf(m.created_at);
      if (d !== lastDay) { out += '<div class="day">' + (sameDay(m.created_at, Date.now()) ? 'النهاردة' : d) + '</div>'; lastDay = d; }
      if (m.kind === 'invoice') {
        out += invSepHTML(m); curKey = m.id;
      } else if (m.kind === 'item') {
        var k = m.invoice_id || 'loose';
        if (k === 'loose' && curKey !== 'loose') { out += looseSepHTML(); }
        curKey = k;
      }
      out += bubbleHTML(m, isAdmin);
      if (m.kind === 'item') {
        var inv = byInv[m.invoice_id], nxt = messages[i + 1];
        var sameGroup = nxt && nxt.kind === 'item' && nxt.invoice_id === m.invoice_id;
        if (inv && inv.closed_at && !sameGroup) out += closeSepHTML(inv);
      }
    });
    return out;
  }

  /* ================= branch ================= */
  var B = { token: '', branch: null, messages: [], loading: true, sheet: null, poll: null, lastCount: -1 };

  function startBranch(token) {
    B.token = token;
    var cached = load('fs.branch.' + token);
    if (cached) B.branch = cached;
    renderBranch();
    refreshBranch();
    startPoll();
  }

  async function refreshBranch() {
    var typed = $('#txt') ? $('#txt').value : '';
    try {
      var d = await getBranchState(B.token);
      if (!d || !d.branch) {
        if (load('fs.branch') === B.token) unstore('fs.branch');
        renderEnterCode('اللينك ده مش متسجل — الصق لينك فرع جديد');
        return;
      }
      B.branch = d.branch;
      store('fs.branch.' + B.token, d.branch);
      B.messages = d.messages || [];
      B.loading = false;
      renderBranch();
      var t2 = $('#txt');
      if (t2 && typed) { t2.value = typed; var s2 = $('#sendT'); if (s2) s2.disabled = !typed.trim(); }
    } catch (e) {
      B.loading = false;
      renderBranch();
      toast('مش قادر أوصل، جرّب تحديث', true);
      console.error(e);
    }
  }

  function composerHTML() {
    return VCSS +
      '<div class="recbar" id="recbar" hidden><span class="rdot"></span><span id="rectime">0:00</span>' +
      '<span style="flex:1"></span>' +
      '<button class="btn btn-sm" id="recCancel">إلغاء</button>' +
      '<button class="btn btn-sm btn-primary" id="recSend">إرسال</button></div>' +
      '<div class="composer"><div class="composer-in">' +
      '<button class="cbtn primary" id="cam" aria-label="صوّر الباركود">' + ICON.cam + '</button>' +
      '<button class="cbtn" id="mic" aria-label="رسالة صوتية">' + ICON.mic + '</button>' +
      '<button class="cbtn clip" id="att" aria-label="فاتورة المورد">' + ICON.clip + '<span>أصل الفاتورة</span></button>' +
      '<input class="cin" id="txt" placeholder="اكتب رسالة…" autocomplete="off">' +
      '<button class="csend" id="sendT" disabled aria-label="إرسال">' + ICON.send + '</button>' +
      '</div></div>' +
      '<input type="file" id="camInput" accept="image/*" capture="environment" hidden>' +
      '<input type="file" id="invInput" accept="image/*,application/pdf" hidden>';
  }

  function renderBranch() {
    var name = B.branch ? B.branch.name : '';
    var sub = '<span class="dot"></span><b>فرع ' + esc(name || '…') + '</b><span class="grow"></span>' +
      (B.messages.length ? '<span class="lbl">' + cnt(B.messages.filter(function (m) { return m.kind === 'item'; }).length) + ' النهاردة</span>' : '');
    var bar = B.loading ? '' : closeBarHTML();
    app.innerHTML = topbarHTML(sub, '<button class="tb-btn" id="rep" aria-label="تقارير">' + ICON.chart + '</button>' +
      '<button class="tb-btn" id="refresh" aria-label="تحديث">' + ICON.refresh + '</button>') +
      '<div class="thread' + (bar ? ' hasbar' : '') + '" id="thread">' +
        (B.loading ? '<div class="skel"></div><div class="skel"></div><div class="skel"></div>' : threadHTML(B.messages, false)) +
      '</div>' + bar + composerHTML();
    paintImages(app);
    bindBranch();
    scrollBottom(B.lastCount !== B.messages.length);
    B.lastCount = B.messages.length;
  }

  function scrollBottom(force) {
    if (!document.getElementById('thread')) return;
    var near = (window.innerHeight + window.scrollY) >= (document.body.scrollHeight - 240);
    if (force || near) window.scrollTo(0, document.body.scrollHeight);
  }

  function openBranchReports() {
    var inv = B.messages.filter(function (m) { return m.kind === 'invoice'; });
    var done = inv.filter(function (m) { return m.status === 'sent'; }).length;
    var pend = inv.length - done;
    var today = inv.filter(function (m) { return sameDay(m.created_at, Date.now()); }).length;
    var old = document.getElementById('repBg'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.className = 'calc-bg'; wrap.id = 'repBg';
    wrap.innerHTML = '<div class="calc">' +
      '<div class="calc-h"><b>تقارير الفرع</b><span style="flex:1"></span>' +
      '<button class="tb-btn" id="repX" aria-label="إغلاق">✕</button></div>' +
      '<div class="statgrid">' +
        '<div class="stat"><div class="stat-v">' + today + '</div><div class="stat-l">فواتير النهاردة</div></div>' +
        '<div class="stat"><div class="stat-v ok">' + done + '</div><div class="stat-l">خلصت</div></div>' +
        '<div class="stat"><div class="stat-v warn">' + pend + '</div><div class="stat-l">لسه</div></div>' +
        '<div class="stat"><div class="stat-v">' + inv.length + '</div><div class="stat-l">كل الفواتير</div></div>' +
      '</div>' +
      '<div class="pv" style="font-size:12px;color:#9aa1b0;text-align:center">بيتحدث لوحده أول ما الإدارة تأكد الفاتورة</div>' +
      '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.remove(); });
    var x = document.getElementById('repX'); if (x) x.addEventListener('click', function () { wrap.remove(); });
  }

  function startPoll() {
    if (B.poll) clearInterval(B.poll);
    B.poll = setInterval(function () {
      if (document.hidden || !B.token) return;
      if (document.querySelector('.calc-bg') || document.querySelector('.sheet-bg')) return;
      refreshBranch();
    }, 10000);
  }

  function bindBranch() {
    var rf = $('#refresh'); if (rf) rf.addEventListener('click', refreshBranch);
    var di = $('#doneInv');
    if (di) di.addEventListener('click', async function () {
      var invId = di.getAttribute('data-inv') || null;
      di.disabled = true; di.textContent = 'بنقفل الفاتورة…';
      try { await closeInvoice(B.token, invId); await refreshBranch(); toast('الفاتورة اتقفلت'); }
      catch (e) { di.disabled = false; di.textContent = 'تم الفاتورة'; toast('مقدرتش أقفل الفاتورة', true); console.error(e); }
    });
    var cam = $('#cam'); if (cam) cam.addEventListener('click', function () { $('#camInput').click(); });
    var mic = $('#mic'); if (mic) mic.addEventListener('click', micTap);
    var rc = $('#recCancel'); if (rc) rc.addEventListener('click', cancelRec);
    var rs = $('#recSend'); if (rs) rs.addEventListener('click', finishRec);
    $$('.ifin').forEach(function (inp) {
      inp.addEventListener('change', function () { saveItemField(inp); });
    });
    $$('[data-datepick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var inp = document.querySelector('.ifin[data-m="' + b.getAttribute('data-datepick') + '"][data-f="date"]');
        if (inp) openDatePicker(inp);
      });
    });
    $$('.icalc').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-m'), f = b.getAttribute('data-calc');
        if (!f) return;
        var inp = document.querySelector('.ifin[data-m="' + id + '"][data-f="' + f + '"]');
        if (inp) openCalc(inp);
      });
    });
    var rp = $('#rep'); if (rp) rp.addEventListener('click', openBranchReports);
    var att = $('#att'); if (att) att.addEventListener('click', function () { $('#invInput').click(); });
    var ci = $('#camInput'); if (ci) ci.addEventListener('change', function () { if (ci.files[0]) openSheet(ci.files[0]); ci.value = ''; });
    var ii = $('#invInput'); if (ii) ii.addEventListener('change', function () { if (ii.files[0]) openSheet(ii.files[0], 'invoice'); ii.value = ''; });
    var txt = $('#txt'), snd = $('#sendT');
    if (txt) {
      txt.addEventListener('input', function () { snd.disabled = !txt.value.trim(); });
      txt.addEventListener('keydown', function (e) { if (e.key === 'Enter' && txt.value.trim()) sendText(); });
    }
    if (snd) snd.addEventListener('click', sendText);
    $$('.bub[data-photo]').forEach(function (b) {
      var p = b.getAttribute('data-photo');
      if (p) b.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') openPhoto(p); });
    });
  }

  async function sendText() {
    var txt = $('#txt');
    var v = (txt.value || '').trim();
    if (!v) return;
    txt.value = ''; $('#sendT').disabled = true;
    try { await sendBranchMessage(B.token, { kind: 'text', note: v }); await refreshBranch(); }
    catch (e) { toast('الإرسال فشل، جرّب تاني', true); console.error(e); }
  }

  async function closeInvoice(token, id) {
    if (DEMO) {
      var db = demoDB(), now = new Date().toISOString();
      db.messages.forEach(function (m) {
        if (id) { if (m.id === id) m.closed_at = now; }
        else if (m.kind === 'item' && !m.invoice_id && !m.closed_at) m.closed_at = now;
      });
      saveDB(db); return { ok: true };
    }
    return rpc('branch_close_invoice', { p_token: token, p_message_id: id });
  }

  async function sendInvoice(file) {
    toast('بنرفع الفاتورة…');
    try {
      var up = await uploadPhoto(B.token, file);
      await sendBranchMessage(B.token, { kind: 'invoice', photo_path: up.path, file_name: up.name });
      await refreshBranch();
      toast('الفاتورة وصلت');
    } catch (e) { toast('الرفع فشل، جرّب تاني', true); console.error(e); }
  }

  function openSheet(file, defMode) {
    var startMode = defMode === 'invoice' ? 'invoice' : 'item';
    var url = URL.createObjectURL(file);
    var wrap = document.createElement('div');
    wrap.className = 'sheet-bg';
    wrap.innerHTML = '<div class="sheet">' +
      '<div class="sheet-h"><b>الصورة دي إيه؟</b><button class="btn btn-sm btn-ghost" id="sx">إلغاء</button></div>' +
      '<img class="sheet-img" src="' + url + '" alt="">' +
      '<div class="seg" id="sMode"><button data-mode="item"' + (startMode === 'item' ? ' class="on"' : '') + '>صنف</button><button data-mode="invoice"' + (startMode === 'invoice' ? ' class="on"' : '') + '>دي فاتورة المورد</button></div>' +
      '<div id="sFields">' +
        '<div class="field"><label>الباركود</label><input class="inp" id="sBarcode" inputmode="numeric" placeholder="لو مش مقروء اكتبه" dir="ltr"></div>' +
        '<div class="two">' +
          '<div class="field"><label>الكمية</label><input class="inp" id="sQty" inputmode="decimal" placeholder="0"></div>' +
          '<div class="field"><label>السعر</label><input class="inp" id="sPrice" inputmode="decimal" placeholder="0.00"></div>' +
        '</div>' +
      '</div>' +
      '<div id="sInvFields" style="display:none">' +
        '<div class="field"><label>اسم المورد (اختياري)</label><input class="inp" id="sSupplier" placeholder="مثال: كابيتال تريد" autocomplete="off"></div>' +
        '<div class="two">' +
          '<div class="field"><label>رقم فاتورة المورد (اختياري)</label><input class="inp" id="sInvNo" dir="ltr" placeholder="020106" autocomplete="off"></div>' +
          '<div class="field"><label>تاريخ الفاتورة (اختياري)</label><input class="inp" id="sInvDate" dir="ltr" type="date"></div>' +
        '</div>' +
      '</div>' +
      '<button class="btn btn-primary btn-block" id="sSend">إرسال الصنف</button>' +
      '</div>';
    document.body.appendChild(wrap);
    if (startMode === 'invoice') {
      var sf0 = $('#sFields', wrap); if (sf0) sf0.style.display = 'none';
      var iv0 = $('#sInvFields', wrap); if (iv0) iv0.style.display = '';
      var sb0 = $('#sSend', wrap); if (sb0) sb0.textContent = 'إرسال الفاتورة';
    }
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    function close() { URL.revokeObjectURL(url); wrap.remove(); }
    $('#sx', wrap).addEventListener('click', close);
    var mode = startMode;
    $$('#sMode button', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-mode');
        $$('#sMode button', wrap).forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        $('#sFields', wrap).style.display = mode === 'item' ? '' : 'none';
        var ivf = $('#sInvFields', wrap); if (ivf) ivf.style.display = mode === 'invoice' ? '' : 'none';
        $('#sSend', wrap).textContent = mode === 'item' ? 'إرسال الصنف' : 'إرسال الفاتورة';
      });
    });
    decodeFile(file).then(function (code) { if (code) { var f = $('#sBarcode', wrap); if (f && !f.value) { f.value = code; toast('الباركود اتقرأ'); } } });
    $('#sSend', wrap).addEventListener('click', async function () {
      var btn = this;
      if (mode === 'invoice') {
        btn.disabled = true; btn.textContent = 'جاري الإرسال…';
        try {
          var sup = ($('#sSupplier', wrap).value || '').trim();
          var invno = ($('#sInvNo', wrap).value || '').trim();
          var invdt = ($('#sInvDate', wrap).value || '').trim();
          var upi = await uploadPhoto(B.token, file);
          var sent = await sendBranchMessage(B.token, { kind: 'invoice', photo_path: upi.path, file_name: upi.name });
          if ((sup || invno || invdt) && sent && sent.id) {
            try {
              await rpc('branch_invoice_header', { p_token: B.token, p_message_id: sent.id, p_supplier: sup || null, p_supplier_no: invno || null, p_inv_date: invdt || null });
            } catch (e2) { console.error(e2); toast('الفاتورة اتبعتت، بس بياناتها مش اتحفظت', true); }
          }
          close();
          await refreshBranch();
          toast('الفاتورة اتبعتت، الأصناف اللي جاية هتتعلق بيها');
        } catch (e) { btn.disabled = false; btn.textContent = 'إرسال الفاتورة'; toast('الإرسال فشل، جرّب تاني', true); console.error(e); }
        return;
      }
      var bc = $('#sBarcode', wrap).value.trim();
      var q = $('#sQty', wrap).value.trim();
      var p = $('#sPrice', wrap).value.trim();
      if (!q) { toast('الكمية ناقصة', true); return; }
      if (!p) { toast('السعر ناقص', true); return; }
      btn.disabled = true; btn.textContent = 'جاري الإرسال…';
      try {
        var up = await uploadPhoto(B.token, file);
        await sendBranchMessage(B.token, { kind: 'item', photo_path: up.path, file_name: up.name, barcode: bc, qty: num(q), price: num(p) });
        close();
        await refreshBranch();
      } catch (e) { btn.disabled = false; btn.textContent = 'إرسال الصنف'; toast('الإرسال فشل، جرّب تاني', true); console.error(e); }
    });
    setTimeout(function () { var q = $('#sQty', wrap); if (q) q.focus(); }, 250);
  }

  async function decodeFile(file) {
    try {
      if ('BarcodeDetector' in window && typeof window.BarcodeDetector === 'function') {
        var bmp = await createImageBitmap(file);
        var det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] });
        var codes = await det.detect(bmp);
        if (codes && codes.length) return codes[0].rawValue;
      }
    } catch (e) {}
    return '';
  }

  function openPhoto(path) {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="modal-in"><div class="modal-h"><b style="font-size:14px">الصورة</b>' +
      '<button class="btn btn-sm btn-ghost" id="mx" style="margin-inline-start:auto">إغلاق</button></div>' +
      '<div class="modal-b"><div class="skel" style="height:200px;margin:12px"></div></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    $('#mx', m).addEventListener('click', function () { m.remove(); });
    fileUrl(path).then(function (u) { $('.modal-b', m).innerHTML = '<img src="' + esc(u) + '" alt="">'; });
  }

  function sha256hex(s) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('nocrypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }

  function pinOk(v) { v = String(v || '').trim(); return /^[0-9]{4,6}$/.test(v) ? v : ''; }

  async function ownerState() { try { return await rpc('owner_pin_state', {}); } catch (e) { return null; } }

  async function ownerLoginWithCode(code) {
    var st = await ownerState();
    if (!st || !st.set) return { ok: false, error: 'nosetup' };
    var h = await sha256hex(st.salt + ':' + code);
    var dev = newDeviceToken();
    var r = await rpc('owner_pin_login', { p_hash: h, p_device: dev });
    if (r && r.ok) { store('fs.device', dev); store('fs.mode', 'admin'); A.token = dev; }
    return r || { ok: false, error: 'x' };
  }

  async function ownerSetCode(code) {
    var salt = newDeviceToken() + newDeviceToken();
    var h = await sha256hex(salt + ':' + code);
    return rpc('owner_pin_set', { p_device: A.token || '', p_salt: salt, p_hash: h });
  }

  async function fillOwnerBox() {
    var box = $('#ownerBox'); if (!box) return;
    var st = await ownerState();
    if (st && st.set) {
      box.innerHTML = '<div style="font-size:13px;font-weight:700;color:#123262;text-align:center;margin-bottom:8px">المالك</div>' +
        '<div class="field"><label>كود المالك</label><input class="inp" id="opcode" dir="ltr" inputmode="numeric" maxlength="6" placeholder="••••" autocomplete="off"></div>' +
        '<button class="btn btn-primary btn-block" id="opgo">دخول الإدارة</button>' +
        '<div style="font-size:11px;color:#7A8296;text-align:center;margin-top:8px">جهاز جديد؟ افتح لينك المالك مرة واحدة.</div>';
      var g = $('#opgo');
      if (g) g.addEventListener('click', async function () {
        var c = pinOk($('#opcode').value);
        if (!c) { toast('اكتب الكود', true); return; }
        this.disabled = true; this.textContent = '…';
        try {
          var r = await ownerLoginWithCode(c);
          if (r && r.ok) { startAdmin(); return; }
          var e = (r && r.error) || '';
          toast(e === 'locked' ? 'جرّب تاني بعد ربع ساعة' : e === 'nosetup' ? 'مفيش كود متسجل — افتح لينك المالك' : 'الكود غلط', true);
        } catch (err) { toast('مش قادر أوصل', true); }
        this.disabled = false; this.textContent = 'دخول الإدارة';
      });
      return;
    }
    box.innerHTML = '<div style="font-size:13px;font-weight:700;color:#123262;text-align:center;margin-bottom:8px">المالك</div>' +
      '<div style="font-size:12px;color:#54607A;text-align:center;line-height:1.7">لو ده جهاز المالك: افتح لينك المالك مرة واحدة من الخانة اللي فوق، وبعد كده حدّد كودك من الإعدادات. الجهاز هيفتح على الإدارة لوحده بعد كده.</div>';
  }

  function renderEnterCode(msg) {
    if (B.poll) { clearInterval(B.poll); B.poll = null; }
    app.innerHTML = topbarHTML('<b>فواتير صناع</b>', '') +
      '<div class="login"><div class="login-card">' +
      '<div style="text-align:center;margin-bottom:14px"><img src="icon-192.png" style="width:54px;height:54px;border-radius:12px" alt="">' +
      '<div style="font-weight:700;font-size:16px;margin-top:8px">فواتير صناع</div>' +
      '<div style="font-size:12px;color:#7A8296">فتح الفرع على الجهاز ده</div></div>' +
      (msg ? '<div style="font-size:12px;color:#B42318;text-align:center;margin-bottom:10px">' + esc(msg) + '</div>' : '') +
      '<div style="font-size:13px;color:#1F2430;text-align:center;line-height:1.7">الصق لينك الفرع اللي جالك من المسؤول مرة واحدة، وبعد كده هيفتح على طول من غير أي حاجة.</div>' +
      '<div class="field" style="margin-top:12px"><label>لينك الفرع، الكود، أو لينك المالك</label><input class="inp" id="blink" dir="ltr" placeholder="https://...?b=xxxx أو ?k=xxxx" autocomplete="off"></div>' +
      '<button class="btn btn-primary btn-block" id="bgo">افتح الفرع</button>' +
      '<div id="ownerBox" style="margin-top:16px;border-top:1px solid #E6E9F0;padding-top:12px"></div>' +
      '</div></div>';
    fillOwnerBox();
    var go = $('#bgo');
    if (go) go.addEventListener('click', function () {
      var raw = $('#blink').value;
      var k = parseOwnerInput(raw);
      if (k) {
        store('fs.device', k);
        store('fs.mode', 'admin');
        A.token = k;
        try { history.replaceState(null, '', location.pathname + '#/admin'); } catch (e) {}
        startAdmin();
        return;
      }
      var t = parseBranchInput(raw);
      if (!t) { toast('اللينك مش مفهوم — الصق لينك الفرع أو لينك المالك كامل', true); return; }
      rememberBranch(t);
      startBranch(t);
    });
  }

  /* ================= admin ================= */
  var A = { view: 'list', branchId: '', branchName: '', messages: [], threads: [], loading: true, token: '', tab: 'chats', newName: '', stats: null, statsLoading: false, keyMeta: null, lastAdded: null, accTab: 'inv', invoices: [], newItems: [], accLoading: false, invId: '', invDoc: null, totals: null, supName: '', supDetail: null };

  function startAdmin() {
    store('fs.mode', 'admin');
    if (DEMO) { A.view = 'list'; renderAdmin(); refreshThreads(); return; }
    renderAdmin(); refreshThreads();
    adminCleanup().then(function (r) { if (r && r.deleted) console.log('cleanup', r.deleted); }).catch(function () {});
  }

  function newDeviceToken() {
    var s = '', a = new Uint8Array(24);
    if (window.crypto && crypto.getRandomValues) { crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2); }
    else { s = String(Date.now()) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
    return s;
  }

  async function claimDevice(code) {
    app.innerHTML = '<div class="login"><div class="login-card"><div style="text-align:center;color:#123262;font-weight:700">بنجهز الجهاز…</div></div></div>';
    var dev = newDeviceToken();
    try {
      var r = await rpc('admin_claim_device', { p_code: code, p_device: dev });
      if (r && r.ok) {
        store('fs.device', dev);
        A.token = dev;
        try { history.replaceState(null, '', location.pathname + '#/admin'); } catch (e) { location.hash = '#/admin'; }
        startAdmin();
        return;
      }
      renderClaim(r && r.error === 'used' ? 'اللينك ده اتستخدم قبل كده. اطلب لينك جديد.' : 'اللينك مش صح. اطلب لينك جديد.');
    } catch (e) { renderClaim('مش قادر أجهز الجهاز، جرّب تاني.'); }
  }

  function renderNoKey() {
    app.innerHTML = '<div class="login"><div class="login-card">' +
      '<div style="text-align:center;margin-bottom:14px"><img src="icon-192.png" style="width:54px;height:54px;border-radius:12px" alt="">' +
      '<div style="font-weight:700;font-size:16px;margin-top:8px">فواتير صناع</div>' +
      '<div style="font-size:12px;color:#7A8296">حساب الإدارة</div></div>' +
      '<div style="font-size:13px;color:#1F2430;text-align:center;line-height:1.7">الصفحة دي للإدارة بس. افتح لينك الإدارة اللي معاك.</div>' +
      '</div></div>';
  }

  function renderClaim(msg) {
    app.innerHTML = '<div class="login"><div class="login-card">' +
      '<div style="text-align:center;margin-bottom:14px"><img src="icon-192.png" style="width:54px;height:54px;border-radius:12px" alt="">' +
      '<div style="font-weight:700;font-size:16px;margin-top:8px">فواتير صناع</div>' +
      '<div style="font-size:12px;color:#7A8296">حساب الإدارة</div></div>' +
      (msg ? '<div style="font-size:12px;color:#B42318;text-align:center;margin-bottom:10px">' + esc(msg) + '</div>' : '') +
      '<div style="font-size:13px;color:#1F2430;text-align:center;line-height:1.6">الجهاز ده مش متسجل. افتح لينك الإدارة اللي معاك من المسؤول مرة واحدة، وبعدها هيدخل على طول من غير أي حاجة.</div>' +
      '<div class="field" style="margin-top:12px"><label>أو الصق كود الجهاز</label><input class="inp" id="ccode" dir="ltr" placeholder="code" autocomplete="off"></div>' +
      '<button class="btn btn-primary btn-block" id="cgo">تجهيز الجهاز</button>' +
      '</div></div>';
    var go = $('#cgo');
    if (go) go.addEventListener('click', function () {
      var v = ($('#ccode').value || '').trim();
      if (!v) { toast('اكتب الكود', true); return; }
      claimDevice(v);
    });
  }

  function renderLogin() {
    app.innerHTML = '<div class="login"><div class="login-card">' +
      '<div style="text-align:center;margin-bottom:14px"><img src="icon-192.png" style="width:54px;height:54px;border-radius:12px" alt="">' +
      '<div style="font-weight:700;font-size:16px;margin-top:8px">فواتير صناع</div>' +
      '<div style="font-size:12px;color:#7A8296">حساب الحسابات</div></div>' +
      '<div class="field"><label>المستخدم</label><input class="inp" id="em" placeholder="admin" dir="ltr" autocomplete="username"></div>' +
      '<div class="field"><label>كلمة السر</label><input class="inp" id="pw" type="password" placeholder="••••••" dir="ltr" autocomplete="current-password"></div>' +
      '<button class="btn btn-primary btn-block" id="go">دخول</button>' +
      '</div></div>';
    $('#go').addEventListener('click', async function () {
      var email = $('#em').value.trim(), pass = $('#pw').value;
      if (!email || !pass) { toast('اكتب المستخدم وكلمة السر', true); return; }
      this.disabled = true; this.textContent = '…';
      try {
        var r = await fetch(SB + '/auth/v1/token?grant_type=password', {
          method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: pass })
        });
        var d = await r.json();
        if (!r.ok) throw new Error(d.error_description || d.msg || 'login failed');
        session = { access_token: d.access_token, refresh_token: d.refresh_token, email: email, expires_at: Date.now() + (d.expires_in || 3600) * 1000 };
        store('fs.session', session);
        startAdmin();
      } catch (e) { this.disabled = false; this.textContent = 'دخول'; toast('الدخول فشل', true); console.error(e); }
    });
  }

  var ADMINCSS = '<style>' +
    '.nav{position:fixed;left:0;right:0;bottom:0;display:flex;gap:6px;background:#fff;border-top:1px solid #EDEFF3;padding:6px 10px 8px;z-index:30;max-width:520px;margin:0 auto}' +
    '.nav button{flex:1;border:0;background:transparent;padding:7px 4px;border-radius:12px;font:inherit;font-size:12px;color:#7A8296;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer}' +
    '.nav button.on{color:#123262;background:#F2F5FA;font-weight:700}' +
    '.nav svg{width:21px;height:21px}' +
    '.list.hasnav{padding-bottom:86px}' +
    '.setpage{padding:12px 12px 86px}' +
    '.cardbox{background:#fff;border:1px solid #EDEFF3;border-radius:16px;padding:14px;margin-bottom:12px}' +
    '.cardhd{font-weight:700;font-size:14px;margin-bottom:10px;color:#123262}' +
    '.setrow{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid #F2F4F8}' +
    '.setrow:last-child{border-bottom:0}' +
    '.setrow .mid{flex:1;min-width:0}' +
    '.setrow .nm{font-size:14px;font-weight:600;color:#1F2430}' +
    '.setrow .pv{font-size:11px;color:#9aa1b0;direction:ltr;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.linkbox{margin-top:10px;background:#F7F9FC;border:1px dashed #C9D3E4;border-radius:12px;padding:10px;font-size:11px;direction:ltr;word-break:break-all;color:#123262;text-align:left}' +
    '</style>';

  function baseUrl() { return location.origin + location.pathname; }
  function branchLink(token) { return baseUrl() + '?b=' + token; }

  function navHTML() {
    return '<nav class="nav">' +
      '<button id="tabChats" class="' + (A.tab === 'chats' ? 'on' : '') + '">' + ICON.chat + 'محادثات</button>' +
      '<button id="tabAcc" class="' + (A.tab === 'acc' ? 'on' : '') + '">' + ICON.receipt + 'المحاسب</button>' +
      '<button id="tabRep" class="' + (A.tab === 'reports' ? 'on' : '') + '">' + ICON.chart + 'تقارير</button>' +
      '<button id="tabSet" class="' + (A.tab === 'settings' ? 'on' : '') + '">' + ICON.gear + 'إعدادات</button>' +
      '</nav>';
  }

  function bindNav() {
    var a = $('#tabChats'); if (a) a.addEventListener('click', function () { A.tab = 'chats'; renderAdmin(); });
    var b = $('#tabRep'); if (b) b.addEventListener('click', function () { A.tab = 'reports'; renderAdmin(); loadStats(); });
    var ac = $('#tabAcc'); if (ac) ac.addEventListener('click', function () { A.tab = 'acc'; renderAdmin(); loadAcc(); });
    var c = $('#tabSet'); if (c) c.addEventListener('click', function () { A.tab = 'settings'; renderAdmin(); });
  }

  async function adminStats() {
    if (DEMO) {
      var db = demoDB(), inv = db.messages.filter(function (m) { return m.kind === 'invoice'; });
      return {
        invoices_total: inv.length,
        invoices_today: inv.filter(function (m) { return sameDay(m.created_at, Date.now()); }).length,
        done: inv.filter(function (m) { return m.status === 'sent'; }).length,
        pending: inv.filter(function (m) { return m.status !== 'sent'; }).length,
        branches_total: BRANCHES.length,
        branches_sent_today: 1,
        items_today: db.messages.filter(function (m) { return m.kind === 'item' && sameDay(m.created_at, Date.now()); }).length
      };
    }
    return rpc('admin_stats', { p_token: A.token || null });
  }

  async function loadStats() {
    A.statsLoading = true;
    if (A.tab === 'reports') renderAdmin();
    try { A.stats = await adminStats(); } catch (e) { A.stats = null; console.error(e); }
    A.statsLoading = false;
    if (A.tab === 'reports') renderAdmin();
  }

  function reportsHTML() {
    if (A.statsLoading && !A.stats) return '<div class="setpage"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>';
    var s = A.stats;
    if (!s) return '<div class="setpage"><div class="cardbox"><div class="cardhd">مش قادر أجيب الأرقام</div>' +
      '<button class="btn btn-block" id="repRefresh">جرّب تاني</button></div></div>';
    return '<div class="setpage">' +
      '<div class="statgrid">' +
        '<div class="stat"><div class="stat-v">' + (s.invoices_today || 0) + '</div><div class="stat-l">فواتير النهاردة</div></div>' +
        '<div class="stat"><div class="stat-v ok">' + (s.done || 0) + '</div><div class="stat-l">خلصت</div></div>' +
        '<div class="stat"><div class="stat-v warn">' + (s.pending || 0) + '</div><div class="stat-l">لسه</div></div>' +
        '<div class="stat"><div class="stat-v">' + (s.branches_sent_today || 0) + ' / ' + (s.branches_total || 0) + '</div><div class="stat-l">فروع بعتت النهاردة</div></div>' +
      '</div>' +
      '<div id="repTotals">' + (A.totals ? totalsHTML() : '<div class="skel"></div>') + '</div>' +
      '<div class="cardbox"><div class="cardhd">الإجمالي</div>' +
        '<div class="setrow"><div class="mid"><div class="nm">كل الفواتير</div></div><b style="color:#123262">' + (s.invoices_total || 0) + '</b></div>' +
        '<div class="setrow"><div class="mid"><div class="nm">أصناف النهاردة</div></div><b style="color:#123262">' + (s.items_today || 0) + '</b></div>' +
      '</div>' +
      '<button class="btn btn-block" id="repRefresh">تحديث الأرقام</button>' +
      '</div>';
  }

  async function adminTotals() { if (DEMO) return null; return rpc('admin_totals', { p_token: A.token || null }); }

  function totalsHTML() {
    var t = A.totals || { total: 0, invoices: 0, branches: [], suppliers: [] };
    function rows(arr, empty) {
      if (!arr || !arr.length) return '<div class="pv" style="font-size:12px;color:#9aa1b0">' + empty + '</div>';
      return arr.map(function (x) {
        var rv = Number(x.return_value || 0), net = (x.net == null ? Number(x.total || 0) : Number(x.net));
        return '<div class="setrow"><div class="mid"><div class="nm">' + esc(x.name || 'من غير اسم') + '</div>' +
          '<div class="pv">' + (x.count || 0) + ' فاتورة' + (rv > 0 ? ' · مرتجع ' + money2(rv) : '') + '</div></div>' +
          '<b style="color:#123262">' + money2(net) + '</b></div>';
      }).join('');
    }
    var supRows = (t.suppliers || []).map(function (x) {
      var rv = Number(x.return_value || 0), net = (x.net == null ? Number(x.total || 0) : Number(x.net));
      return '<tr data-sup="' + esc(x.name || '') + '" style="cursor:pointer">' +
        '<td>' + esc(x.name || 'من غير اسم') + '</td>' +
        '<td>' + money2(x.total) + '</td><td>' + money2(rv) + '</td><td><b style="color:#123262">' + money2(net) + '</b></td>' +
        '<td>' + (x.count || 0) + '</td></tr>';
    }).join('');
    return '<div class="cardbox"><div class="cardhd">إجمالي المشتريات</div>' +
        '<div class="stat-v" style="color:#123262">' + money2(t.total) + '</div>' +
        '<div class="pv" style="font-size:12px;color:#54607A">' + (t.invoices || 0) + ' فاتورة · مرتجع ' + money2(t.return_total) + ' · صافي ' + money2(t.net == null ? t.total : t.net) + '</div></div>' +
      '<div class="cardbox"><div class="cardhd">إجمالي كل فرع</div>' + rows(t.branches, 'مفيش فواتير لسه') + '</div>' +
      '<div class="cardbox"><div class="cardhd">كل مورد — المشتريات · المرتجع · الصافي</div>' +
        (supRows ? '<table class="invtbl" style="font-size:12px"><thead><tr><th>المورد</th><th>المشتريات</th><th>المرتجع</th><th>الصافي</th><th>فواتير</th></tr></thead><tbody>' + supRows + '</tbody></table>'
                 : '<div class="pv" style="font-size:12px;color:#9aa1b0">مفيش موردين متسجلين لسه</div>') + '</div>';
  }

  async function loadTotals(force) {
    if (A.totals && !force) return;
    try { A.totals = await adminTotals(); } catch (e) { console.error(e); return; }
    if (A.tab === 'reports') renderAdmin();
  }

  function money2(n) { var v = Number(n || 0); return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  async function accInvoices() { if (DEMO) return []; return rpc('admin_invoices', { p_token: A.token || null }); }
  async function accNewItems() { if (DEMO) return []; return rpc('admin_new_items', { p_token: A.token || null }); }
  async function itemSet(barcode, name, category, registered) {
    if (DEMO) return { ok: true };
    return rpc('admin_item_set', { p_token: A.token || null, p_barcode: barcode, p_name: name, p_category: category, p_registered: registered });
  }
  async function itemReturn(id, qty) {
    if (DEMO) return { ok: true };
    return rpc('admin_item_return', { p_token: A.token || null, p_message_id: id, p_qty: qty });
  }
  async function invoiceApprove(id, on) {
    if (DEMO) return { ok: true };
    return rpc('admin_invoice_approve', { p_token: A.token || null, p_message_id: id, p_on: !!on });
  }
  async function supplierDetail(name) {
    if (DEMO) return null;
    return rpc('admin_supplier_detail', { p_token: A.token || null, p_supplier: name });
  }

  async function loadAcc() {
    A.accLoading = true; if (A.tab === 'acc') renderAdmin();
    try {
      if (A.accTab === 'inv') A.invoices = (await accInvoices()) || [];
      else A.newItems = (await accNewItems()) || [];
    } catch (e) { console.error(e); }
    A.accLoading = false; if (A.tab === 'acc') renderAdmin();
  }

  function accSubtabsHTML() {
    var tabs = [['inv', 'فواتير الموردين'], ['new', 'أصناف جديدة']];
    return '<div class="subtabs">' + tabs.map(function (t) {
      return '<button class="subtab' + (A.accTab === t[0] ? ' on' : '') + '" data-acc="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';
  }

  function accItems() {
    return A.newItems || [];
  }

  function invCode(id) { return String(id || '').replace(/-/g, '').slice(0, 6).toUpperCase(); }

  async function accInvoiceDetail(id) { if (DEMO) return { ok: false }; return rpc('admin_invoice_detail', { p_token: A.token || null, p_id: id }); }

  function openInvoice(id) {
    A.view = 'invoice'; A.invId = id; A.invDoc = null; renderAdmin();
    accInvoiceDetail(id).then(function (d) {
      A.invDoc = d || { ok: false };
      if (A.view === 'invoice') renderAdmin();
    }).catch(function (e) {
      console.error(e); A.invDoc = { ok: false };
      if (A.view === 'invoice') renderAdmin();
    });
  }

  function invDocStyles() {
    return '<style>' +
      '@page{size:A4;margin:14mm}' +
      '.invdoc{background:#fff;color:#111;font-family:"Segoe UI",Tahoma,Arial,sans-serif;max-width:820px;margin:0 auto;padding:18px}' +
      '.invhead{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid #123262;padding-bottom:10px;margin-bottom:14px}' +
      '.ih-sup{font-size:22px;font-weight:800;color:#123262}' +
      '.ih-sub{font-size:12px;color:#54607A;margin-top:4px}' +
      '.ih-l div{display:flex;justify-content:space-between;gap:14px;font-size:12px;color:#33405A;margin-bottom:4px}' +
      '.invtbl{width:100%;border-collapse:collapse;font-size:13px}' +
      '.invtbl th,.invtbl td{border:1px solid #D8DEEA;padding:7px 8px;text-align:right}' +
      '.invtbl th{background:#F3F6FB;color:#123262;font-weight:700}' +
      '.invtbl tfoot td{font-weight:800;background:#F7FAFF}' +
      '@media print{body{background:#fff!important;margin:0}' +
      '.topbar,.subbar,.nav,.no-print{display:none!important}' +
      '.setpage{padding:0!important}' +
      '.invdoc{max-width:none!important;box-shadow:none!important;padding:0!important}}' +
      '</style>';
  }

  function invDocBodyHTML(forPrint) {
    var d = A.invDoc;
    if (!d) return '<div class="skel"></div>';
    if (!d.ok) return '<div class="cardbox"><div class="cardhd">الفاتورة مش موجودة</div></div>';
    var h = d.header || {};
    var items = d.items || [];
    var st = h.approved ? 'معتمدة' : 'معلقة';
    var rows = items.map(function (it, ix) {
      var cell;
      if (it.name) { cell = esc(it.name); }
      else {
        cell = '<span style="color:#B26A00" dir="ltr">' + esc(it.barcode || '') + '</span>';
        if (!forPrint) {
          cell += '<div style="margin-top:6px;display:flex;gap:6px"><input class="inp" id="nm' + ix + '" placeholder="اسم الصنف من السيستم" style="height:30px;font-size:12px"><button class="btn btn-sm" data-name="' + esc(it.barcode || '') + '" data-ix="' + ix + '">حفظ</button></div>';
        }
      }
      var ret = Number(it.returned || 0);
      var retCell = forPrint
        ? '<td>' + (ret ? ret : '—') + '</td>'
        : '<td><input class="inp rq" id="rq' + ix + '" type="number" min="0" max="' + (it.qty == null ? 0 : it.qty) + '" step="1" value="' + ret + '" data-ret="' + esc(it.id || '') + '" data-ix="' + ix + '" data-max="' + (it.qty == null ? 0 : it.qty) + '" style="height:32px;font-size:13px;width:74px;text-align:center"></td>';
      return '<tr><td>' + (ix + 1) + '</td><td dir="ltr" style="font-family:monospace">' + esc(it.barcode || '') + '</td><td>' + cell + '</td>' +
        '<td>' + (it.qty == null ? '' : it.qty) + '</td>' + retCell + '<td>' + money2(it.price) + '</td><td>' + money2(it.total) + '</td></tr>';
    }).join('');
    return '<div class="invdoc">' +
      '<div class="invhead"><div class="ih-r"><div class="ih-sup">' + esc(h.supplier || 'فاتورة مورد') + '</div>' +
        '<div class="ih-sub">فاتورة مورد · ' + st + '</div></div>' +
        '<div class="ih-l">' +
          '<div><span>رقم فاتورتنا</span><b dir="ltr">' + esc(h.our_no || invCode(h.id)) + '</b></div>' +
          '<div><span>رقم فاتورة المورد</span><b dir="ltr">' + (h.supplier_no ? esc(h.supplier_no) : '—') + '</b></div>' +
          '<div><span>تاريخ الفاتورة</span><b>' + esc(String(h.inv_date || h.created_at || '').slice(0, 10)) + '</b></div>' +
          '<div><span>الفرع</span><b>' + esc(h.branch || '') + '</b></div>' +
        '</div></div>' +
      '<table class="invtbl"><thead><tr><th>#</th><th>الباركود</th><th>الصنف</th><th>الكمية</th><th>مرتجع</th><th>السعر</th><th>الإجمالي</th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="7" style="text-align:center;color:#9aa1b0">مفيش أصناف على الفاتورة</td></tr>') + '</tbody>' +
      '<tfoot>' +
        '<tr><td colspan="6">إجمالي الفاتورة</td><td>' + money2(d.total) + '</td></tr>' +
        '<tr><td colspan="6">قيمة المرتجع</td><td>' + money2(d.return_total) + '</td></tr>' +
        '<tr><td colspan="6">صافي المستلم</td><td>' + money2(d.net) + '</td></tr>' +
      '</tfoot></table>' +
      '</div>';
  }

  function renderInvoiceView() {
    var d = A.invDoc || {};
    var appr = !!(d.header && d.header.approved);
    return '<div class="setpage">' +
      '<div class="no-print" style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' +
        '<button class="btn btn-sm" id="invBack">رجوع</button>' +
        '<button class="btn btn-sm" id="invPrint">طباعة / PDF</button>' +
        '<button class="btn btn-sm ' + (appr ? '' : 'btn-primary') + '" id="invApprove">' + (appr ? 'إلغاء الاعتماد' : 'اعتماد الفاتورة') + '</button>' +
      '</div>' + invDocStyles() + '<div id="invDocWrap">' + invDocBodyHTML(false) + '</div></div>';
  }

  function bindInvoiceView() {
    var b = $('#invBack'); if (b) b.addEventListener('click', function () { A.view = 'list'; A.tab = 'acc'; loadAcc(); renderAdmin(); });
    var p = $('#invPrint'); if (p) p.addEventListener('click', printInvoice);
    var ap = $('#invApprove');
    if (ap) ap.addEventListener('click', async function () {
      var d = A.invDoc || {}; var on = !(d.header && d.header.approved);
      if (!window.confirm(on ? 'اعتماد الفاتورة بالأرقام دي؟' : 'إلغاء اعتماد الفاتورة؟')) return;
      ap.disabled = true;
      try { await invoiceApprove(A.invId, on); toast(on ? 'الفاتورة اتعمدت' : 'الاعتماد اتلغي'); openInvoice(A.invId); }
      catch (e) { ap.disabled = false; toast('مش قادر أحفظ', true); console.error(e); }
    });
    $$('.rq').forEach(function (inp) {
      inp.addEventListener('change', async function () {
        var ix = inp.getAttribute('data-ix');
        var q = Math.max(0, Math.min(Number(inp.value || 0), Number(inp.getAttribute('data-max') || 0)));
        var it = (A.invDoc && A.invDoc.items) ? A.invDoc.items[Number(ix)] : null;
        if (!it || !it.id) { toast('الصنف مش متسجل', true); return; }
        inp.disabled = true;
        try { await itemReturn(it.id, q); toast('المرتجع اتحفظ'); openInvoice(A.invId); }
        catch (e) { inp.disabled = false; toast('مش قادر أحفظ', true); console.error(e); }
      });
    });
    $$('[data-name]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var bc = btn.getAttribute('data-name'), ix = btn.getAttribute('data-ix');
        var inp = $('#nm' + ix); var nm = inp ? (inp.value || '').trim() : '';
        if (!nm) { toast('اكتب اسم الصنف', true); return; }
        btn.disabled = true;
        try { await itemSet(bc, nm, null, true); toast('اتحفظ الاسم'); openInvoice(A.invId); }
        catch (e) { btn.disabled = false; toast('مش قادر أحفظ', true); console.error(e); }
      });
    });
  }

  function printInvoice() {
    var w = null;
    try { w = window.open('', '_blank'); } catch (e) { w = null; }
    if (!w) { toast('بنطبع من الصفحة دي…'); setTimeout(function () { try { window.print(); } catch (e) { toast('الطباعة مش متاحة على المتصفح ده', true); } }, 300); return; }
    var h = (A.invDoc && A.invDoc.header) || {};
    var title = 'فاتورة ' + (h.supplier || '') + ' ' + (h.supplier_no || '');
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' + invDocStyles() + '</head><body>' + invDocBodyHTML(true) + '</body></html>');
    w.document.close();
    w.focus();
    setTimeout(function () { try { w.print(); } catch (e) { console.error(e); } }, 500);
  }

  function invoicesHTML() {
    var list = A.invoices || [];
    if (!list.length) return '<div class="cardbox"><div class="cardhd">مفيش فواتير لسه</div><div class="pv" style="font-size:12px;color:#9aa1b0">أول ما يبعت فرع فاتورة مورد هتظهر هنا، معلقة لحد ما تتعتمد</div></div>';
    var pend = list.filter(function (v) { return (v.state || 'approved') === 'pending'; }).length;
    var head = '<div class="accbar"><span class="lbl">' + list.length + ' فاتورة</span>' +
      (pend ? '<span class="pill new" style="margin-inline-start:6px">' + pend + ' معلقة</span>' : '') +
      '<span style="flex:1"></span></div>';
    return head + list.map(function (v) {
      var st = v.state || 'approved';
      var pill = st === 'pending' ? '<span class="pill new">معلقة</span>' : '<span class="pill matched">معتمدة</span>';
      var title = (v.source === 'branch' ? (v.supplier || v.branch_name || 'فرع') : (v.supplier || 'مورد'));
      var d = String(v.inv_date || v.created_at || '').slice(0, 10);
      var rows;
      if (v.source === 'branch') {
        rows = '<div class="invrow"><span>الفرع</span><b>' + esc(v.branch_name || '') + '</b></div>' +
          '<div class="invrow"><span>عدد الأصناف</span><b>' + (v.items_count || 0) + '</b></div>' +
          '<div class="invrow"><span>إجمالي الفاتورة</span><b>' + money2(v.total) + '</b></div>' +
          (Number(v.return_value || 0) > 0 ? '<div class="invrow"><span>قيمة المرتجع</span><b class="warn">' + money2(v.return_value) + '</b></div>' +
            '<div class="invrow net"><span>صافي المستلم</span><b>' + money2(v.net) + '</b></div>' : '') +
          '<div class="invrow"><span>رقم فاتورة المورد</span><b dir="ltr">' + (v.supplier_no ? esc(v.supplier_no) : '—') + '</b></div>' +
          '<div class="invrow"><span>وقت الإرسال</span><b>' + esc(timeOf(String(v.created_at || ''))) + '</b></div>';
      } else {
        rows = '<div class="invrow"><span>رقم فاتورتنا</span><b>' + esc(v.our_no || '-') + '</b></div>' +
          '<div class="invrow"><span>رقم فاتورة المورد</span><b>' + esc(v.supplier_no || '-') + '</b></div>' +
          '<div class="invrow"><span>الإجمالي المستلم</span><b>' + money2(v.received_total) + '</b></div>' +
          '<div class="invrow"><span>المرتجع' + (v.return_name ? ' · ' + esc(v.return_name) : '') + '</span><b class="warn">' + money2(v.return_value) + '</b></div>' +
          '<div class="invrow net"><span>الصافي</span><b>' + money2(v.net) + '</b></div>';
      }
      return '<div class="invcard" data-open="' + esc(v.id) + '" style="cursor:pointer">' +
        '<div class="invh"><b>' + esc(title) + '</b>' + pill + '</div>' +
        '<div class="invrow"><span>التاريخ</span><b>' + esc(d) + '</b></div>' +
        rows + '</div>';
    }).join('');
  }

  function newItemsHTML() {
    var items = accItems();
    var head = '<div class="accbar"><span class="lbl">' + items.length + ' صنف</span><span style="flex:1"></span>' +
      '<button class="btn btn-sm" id="accXls">Excel</button></div>';
    if (!items.length) return head + '<div class="cardbox"><div class="cardhd">مفيش أصناف هنا</div><div class="pv" style="font-size:12px;color:#9aa1b0">أي صنف جديد يدخل من فرع بكود مش متعرّف عليه هيظهر هنا</div></div>';
    return head + items.map(function (i) {
      var d = i.inv_at || i.item_date || i.created_at;
      return '<div class="invcard">' +
        '<div class="invh"><b dir="ltr" style="font-family:monospace">' + esc(i.barcode || '') + '</b>' +
        '<span class="pill ' + (i.inv_code ? 'matched' : 'new') + '">' + (i.inv_code ? 'فاتورة #' + esc(i.inv_code) : 'من غير فاتورة') + '</span></div>' +
        '<div class="invrow"><span>الفرع</span><b>' + esc(i.branch || '') + '</b></div>' +
        '<div class="invrow"><span>الكمية × السعر</span><b>' + (i.qty || 0) + ' × ' + money2(i.price) + '</b></div>' +
        '<div class="invrow"><span>تاريخ الفاتورة</span><b>' + esc(String(d || '').slice(0, 10)) + '</b></div>' +
        '<div class="invrow"><span>رقم فاتورة المورد</span><b dir="ltr">' + (i.inv_supplier_no ? esc(i.inv_supplier_no) : '—') + '</b></div>' +
        '<button class="btn btn-sm btn-block" data-done="' + esc(i.barcode) + '" style="margin-top:8px">تم التعريف على منصة الضرايب</button>' +
        '</div>';
    }).join('');
  }

  function accHTML() {
    var body = A.accLoading ? '<div class="skel"></div><div class="skel"></div>'
      : (A.accTab === 'inv' ? invoicesHTML() : newItemsHTML());
    return '<div class="setpage">' + accSubtabsHTML() + body + '</div>';
  }

  function accExport() {
    var items = accItems();
    if (!items.length) { toast('مفيش أصناف', true); return; }
    var head = ['الباركود', 'الصنف', 'كود الفاتورة', 'الفرع', 'الكمية', 'السعر', 'الإجمالي', 'التاريخ'];
    var lines = [head.map(function (h) { return '"' + h + '"'; }).join(',')];
    items.forEach(function (i) {
      lines.push(['"' + (i.barcode || '') + '"', '"' + (i.item_name || '') + '"', '"' + (i.inv_code || '') + '"',
        '"' + (i.branch || '') + '"',
        i.qty || 0, i.price || 0, (i.qty || 0) * (i.price || 0),
        '"' + String(i.inv_at || i.item_date || i.created_at || '').slice(0, 10) + '"'].join(','));
    });
    var csv = '\ufeff' + lines.join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'أصناف-جديدة-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('الملف نزل');
  }

  function bindAcc() {
    $$('.subtab').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-acc');
        if (t === A.accTab) return;
        A.accTab = t; renderAdmin(); loadAcc();
      });
    });
    var x = $('#accXls'); if (x) x.addEventListener('click', accExport);
    $$('[data-open]').forEach(function (c) {
      c.addEventListener('click', function () { openInvoice(c.getAttribute('data-open')); });
    });
    $$('[data-done]').forEach(function (b) {
      b.addEventListener('click', async function () {
        this.disabled = true;
        try { await itemSet(b.getAttribute('data-done'), null, null, true); toast('اتعلّم كمتعرّف'); loadAcc(); }
        catch (e) { toast('التعديل فشل', true); console.error(e); this.disabled = false; }
      });
    });
  }

  function bindReports() {
    var r = $('#repRefresh'); if (r) r.addEventListener('click', function () { loadStats(); loadTotals(true); });
    $$('[data-sup]').forEach(function (row) {
      row.addEventListener('click', function () { openSupplier(row.getAttribute('data-sup')); });
    });
    loadTotals(false);
  }

  async function adminSetInvoiceNo(id, no) { if (DEMO) return { ok: true }; return rpc('admin_set_invoice_no', { p_token: A.token || null, p_message_id: id, p_no: no }); }

  async function adminGetSettings() { if (DEMO) return { retention_days: 0 }; return rpc('admin_get_settings', { p_token: A.token || null }); }
  async function adminSetRetention(d) { if (DEMO) return { retention_days: d }; return rpc('admin_set_retention', { p_days: d, p_token: A.token || null }); }
  async function adminCleanup() { if (DEMO) return { deleted: 0 }; return rpc('admin_cleanup', { p_token: A.token || null }); }

  async function keyMeta() { if (DEMO) return { set: false }; return rpc('admin_key_meta', { p_token: A.token || null }); }
  async function setKey(k) { if (DEMO) return { ok: true, masked: '••••' + k.slice(-4) }; return rpc('admin_set_openai_key', { p_key: k, p_token: A.token || null }); }
  async function clearKey() { if (DEMO) return { ok: true }; return rpc('admin_clear_openai_key', { p_token: A.token || null }); }
  async function testKey() { if (DEMO) return { ok: true }; return rpc('admin_test_openai_key', { p_token: A.token || null }); }
  async function testCheck(id) { return rpc('admin_test_check', { p_token: A.token || null, p_request_id: id }); }

  function renderKeyState() {
    var el = $('#keyState'); if (!el) return;
    var m = A.keyMeta;
    if (!m || !m.set) { el.innerHTML = '<div class="pv" style="font-size:12px;color:#B26A00">مفيش مفتاح محفوظ</div>'; return; }
    el.innerHTML = '<div class="pv" style="font-size:12px;color:#0E7C5A">محفوظ · ' + esc(m.masked || '') + '</div>';
  }

  function settingsHTML() {
    var rows = A.threads.map(function (t) {
      return '<div class="setrow"><div class="mid"><div class="nm">' + esc(t.name) + '</div>' +
        '<div class="pv">' + esc(t.token ? branchLink(t.token) : '') + '</div></div>' +
        (t.token ? '<button class="btn btn-sm cp" data-t="' + esc(t.token) + '">نسخ</button>' : '') + '</div>';
    }).join('');
    return '<div class="setpage">' +
      '<div class="cardbox"><div class="cardhd">إضافة فرع</div>' +
        '<div class="field"><label>اسم الفرع</label><input class="inp" id="nbname" placeholder="مثال: فرع المعادي ٣" value="' + esc(A.newName || '') + '"></div>' +
        '<button class="btn btn-primary btn-block" id="nbadd">إضافة الفرع</button>' +
        '<div id="nbout">' + (A.lastAdded ? '<div class="linkbox">' + esc(branchLink(A.lastAdded.token)) + '</div>' +
          '<button class="btn btn-sm btn-block" id="nbcopy" style="margin-top:8px">نسخ لينك ' + esc(A.lastAdded.name) + '</button>' : '') + '</div>' +
      '</div>' +
      '<div class="cardbox"><div class="cardhd">مستخدمين</div><div id="users">' + (rows || '<div class="pv" style="font-size:12px;color:#9aa1b0">مفيش فروع لسه</div>') + '</div></div>' +
      '<div class="cardbox"><div class="cardhd">مفتاح OpenAI</div>' +
        '<div id="keyState"></div>' +
        '<div class="field" style="margin-top:8px"><label>المفتاح</label><input class="inp" id="okey" placeholder="sk-..." dir="ltr" autocomplete="off" spellcheck="false"></div>' +
        '<button class="btn btn-primary btn-block" id="okeySave">حفظ المفتاح</button>' +
        '<div style="display:flex;gap:8px;margin-top:8px">' +
          '<button class="btn btn-sm btn-block" id="okeyTest">اختبار المفتاح</button>' +
          '<button class="btn btn-sm btn-block" id="okeyDel">مسح المفتاح</button>' +
        '</div>' +
        '<div class="pv" id="okeyMsg" style="font-size:12px;margin-top:8px;color:#7A8296">المفتاح بيتحفظ في السيرفر وبس، ومبيتعرضش تاني بعد الحفظ.</div>' +
      '</div>' +
      '<div class="cardbox"><div class="cardhd">مسح الشات تلقائي</div>' +
        '<div class="chips" id="retChips">' +
          [[0, 'من غير مسح'], [30, '٣٠ يوم'], [60, '٦٠ يوم'], [90, '٩٠ يوم']].map(function (c) {
            return '<button class="chip2" data-ret="' + c[0] + '">' + c[1] + '</button>';
          }).join('') +
        '</div>' +
        '<div style="font-size:12px;color:#54607A;line-height:1.8;margin-top:10px">' +
          '<b style="color:#123262">اللي بيتمسح:</b> الرسائل النصية والرسائل الصوتية الأقدم من المدة المختارة.<br>' +
          '<b style="color:#123262">اللي مش بيتمسح:</b> الأصناف والفواتير والأرقام المرتبطة بيها، وصور الفواتير، وحسابات الفروع.' +
        '</div>' +
        '<button class="btn btn-sm btn-block" id="retRun" style="margin-top:8px">نظّف دلوقتي</button>' +
      '</div>' +
      '<div class="cardbox"><div class="cardhd">كود المالك</div>' +
        '<div style="font-size:12px;color:#54607A;line-height:1.7">كود من 4 لـ 6 أرقام بيفتح الإدارة على أي جهاز من غير لينك. غيّره وقت ما تحب.</div>' +
        '<div class="field" style="margin-top:8px"><label>كود جديد</label><input class="inp" id="opn1" dir="ltr" inputmode="numeric" maxlength="6" placeholder="4-6 أرقام" autocomplete="off"></div>' +
        '<div class="field"><label>أكّد الكود</label><input class="inp" id="opn2" dir="ltr" inputmode="numeric" maxlength="6" autocomplete="off"></div>' +
        '<button class="btn btn-primary btn-block" id="opnsave">حفظ كود المالك</button>' +
      '</div>' +
      '<button class="btn btn-block" id="logout">تسجيل خروج</button>' +
      '</div>';
  }

  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast('اتنسخ'); }).catch(function () { toast(t); });
    } else { toast(t); }
  }

  function bindSettings() {
    var nb = $('#nbname'); if (nb) nb.addEventListener('input', function () { A.newName = nb.value; });
    var add = $('#nbadd');
    if (add) add.addEventListener('click', async function () {
      var nm = ($('#nbname').value || '').trim();
      if (!nm) { toast('اكتب اسم الفرع', true); return; }
      this.disabled = true; this.textContent = '…';
      try {
        var d = await adminAddBranch(nm);
        A.newName = ''; A.lastAdded = { name: nm, token: d.token };
        $('#nbout').innerHTML = '<div class="linkbox">' + esc(branchLink(d.token)) + '</div>' +
          '<button class="btn btn-sm btn-block" id="nbcopy" style="margin-top:8px">نسخ اللينك</button>';
        var c = $('#nbcopy');
        if (c) c.addEventListener('click', function () { copyText(branchLink(d.token)); });
        toast('الفرع اتضاف');
        await refreshThreads();
      } catch (e) { toast('الإضافة فشلت', true); console.error(e); }
      this.disabled = false; this.textContent = 'إضافة الفرع';
    });
    var nc = $('#nbcopy');
    if (nc && A.lastAdded) nc.addEventListener('click', function () { copyText(branchLink(A.lastAdded.token)); });
    $$('.cp').forEach(function (b) {
      b.addEventListener('click', function () { copyText(branchLink(b.getAttribute('data-t'))); });
    });
    renderKeyState();
    keyMeta().then(function (m) { A.keyMeta = m; renderKeyState(); }).catch(function () {});
    function paintRet(days) {
      $$('.chip2').forEach(function (b) { b.classList[(Number(b.getAttribute('data-ret')) === Number(days)) ? 'add' : 'remove']('on'); });
    }
    adminGetSettings().then(function (st) { paintRet((st && st.retention_days) || 0); }).catch(function () {});
    $$('.chip2').forEach(function (b) {
      b.addEventListener('click', async function () {
        var d = Number(b.getAttribute('data-ret'));
        try { await adminSetRetention(d); paintRet(d); toast(d ? 'هيتمسح بعد ' + d + ' يوم' : 'المسح التلقائي متوقف'); }
        catch (e) { toast('الحفظ فشل', true); console.error(e); }
      });
    });
    var rr = $('#retRun');
    if (rr) rr.addEventListener('click', async function () {
      this.disabled = true;
      try { var r = await adminCleanup(); toast(r && r.deleted ? 'اتمسح ' + r.deleted + ' رسالة' : 'مفيش حاجة قديمة تتمسح'); }
      catch (e) { toast('المسح فشل', true); console.error(e); }
      this.disabled = false;
    });
    var sv = $('#okeySave');
    if (sv) sv.addEventListener('click', async function () {
      var k = ($('#okey') || {}).value || '';
      k = k.trim();
      if (!k) { toast('الصق المفتاح الأول', true); return; }
      this.disabled = true; this.textContent = '…';
      try {
        var r = await setKey(k);
        var el = $('#okey'); if (el) el.value = '';
        A.keyMeta = { set: true, masked: (r && r.masked) || '' };
        renderKeyState();
        toast('المفتاح اتحفظ');
      } catch (e) { toast('الحفظ فشل، جرّب تاني', true); console.error(e); }
      this.disabled = false; this.textContent = 'حفظ المفتاح';
    });
    var tk = $('#okeyTest');
    if (tk) tk.addEventListener('click', async function () {
      var msg = $('#okeyMsg');
      msg.style.color = '#7A8296'; msg.textContent = 'بنجرب المفتاح…';
      try {
        var r = await testKey();
        if (!r || !r.request_id) { msg.textContent = (r && r.error === 'no_key') ? 'مفيش مفتاح محفوظ' : 'مش قادر أجرب'; return; }
        var tries = 0;
        var iv = setInterval(async function () {
          tries++;
          try {
            var c = await testCheck(r.request_id);
            if (c && c.done) {
              clearInterval(iv);
              msg.textContent = c.ok ? 'المفتاح شغال ✓' : 'المفتاح مش شغال (كود ' + c.status + ')';
              msg.style.color = c.ok ? '#0E7C5A' : '#B42318';
            } else if (tries > 10) { clearInterval(iv); msg.textContent = 'التجربة اتأخرت، جرّب تاني'; }
          } catch (e) { clearInterval(iv); msg.textContent = 'التجربة فشلت'; }
        }, 1500);
      } catch (e) { msg.textContent = 'التجربة فشلت'; console.error(e); }
    });
    var dk = $('#okeyDel');
    if (dk) dk.addEventListener('click', async function () {
      this.disabled = true;
      try { await clearKey(); A.keyMeta = { set: false }; renderKeyState(); toast('المفتاح اتمسح'); }
      catch (e) { toast('المسح فشل', true); console.error(e); }
      this.disabled = false;
    });
    var ops = $('#opnsave');
    if (ops) ops.addEventListener('click', async function () {
      var p1 = pinOk(($('#opn1') || {}).value), p2 = pinOk(($('#opn2') || {}).value);
      if (!p1) { toast('الكود 4-6 أرقام', true); return; }
      if (p1 !== p2) { toast('الكودين مش زي بعض', true); return; }
      this.disabled = true; this.textContent = '…';
      try {
        var r = await ownerSetCode(p1);
        if (r && r.ok) { toast('اتحفظ كود المالك'); $('#opn1').value = ''; $('#opn2').value = ''; }
        else toast('مش قادر أحفظ', true);
      } catch (e) { toast('مش قادر أوصل', true); }
      this.disabled = false; this.textContent = 'حفظ كود المالك';
    });
    var lo = $('#logout');
    if (lo) lo.addEventListener('click', function () {
      unstore('fs.session'); unstore('fs.adminkey'); unstore('fs.device'); unstore('fs.mode');
      session = null; A.token = ''; A.threads = [];
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
      renderEnterCode('');
      toast('اتقفل على الجهاز ده');
    });
  }

  async function adminAddBranch(name) {
    if (DEMO) {
      var tok = Math.random().toString(36).slice(2, 11);
      var b = { id: uid(), name: name, token: tok, sort: BRANCHES.length + 1 };
      BRANCHES.push(b);
      return b;
    }
    return rpc('admin_add_branch', { p_name: name, p_token: A.token || null });
  }

  function openSupplier(name) {
    A.view = 'supplier'; A.supName = name || ''; A.supDetail = null; renderAdmin();
    supplierDetail(name).then(function (d) {
      A.supDetail = d || {}; if (A.view === 'supplier') renderAdmin();
    }).catch(function (e) { console.error(e); A.supDetail = {}; if (A.view === 'supplier') renderAdmin(); });
  }

  function renderSupplierView() {
    var d = A.supDetail;
    var head = '<div class="no-print" style="display:flex;gap:8px;margin-bottom:10px">' +
      '<button class="btn btn-sm" id="supBack">رجوع</button></div>';
    if (!d) return '<div class="setpage">' + head + '<div class="skel"></div></div>';
    var invs = d.invoices || [];
    var body = invs.map(function (v) {
      var lines = (v.items || []).map(function (it) {
        return '<tr><td>' + esc(it.name || it.barcode || '') + '</td><td>' + (it.qty == null ? '' : it.qty) + '</td>' +
          '<td>' + (Number(it.returned || 0) || '—') + '</td><td>' + (it.received == null ? '' : it.received) + '</td>' +
          '<td>' + money2(it.price) + '</td><td>' + money2(it.total) + '</td></tr>';
      }).join('');
      return '<div class="cardbox" style="margin-bottom:10px">' +
        '<div class="cardhd">' + esc(String(v.inv_date || '').slice(0, 10)) + ' · فاتورة ' + esc(v.supplier_no || '—') + ' · ' + esc(v.branch || '') + (v.approved ? ' · معتمدة' : ' · معلقة') + '</div>' +
        '<table class="invtbl" style="font-size:12px"><thead><tr><th>الصنف</th><th>الكمية</th><th>مرتجع</th><th>المستلم</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
        (lines || '<tr><td colspan="6" style="text-align:center;color:#9aa1b0">مفيش أصناف</td></tr>') + '</tbody>' +
        '<tfoot><tr><td colspan="5">إجمالي ' + money2(v.total) + ' · مرتجع ' + money2(v.return_value) + '</td><td>صافي ' + money2(v.net) + '</td></tr></tfoot></table>' +
        '</div>';
    }).join('');
    return '<div class="setpage">' + head +
      '<div class="cardbox"><div class="cardhd">' + esc(d.supplier || A.supName || '') + '</div>' +
        '<table class="invtbl" style="font-size:12px"><thead><tr><th>المشتريات</th><th>المرتجع</th><th>الصافي</th></tr></thead>' +
        '<tbody><tr><td>' + money2(d.total) + '</td><td>' + money2(d.return_value) + '</td><td><b style="color:#123262">' + money2(d.net) + '</b></td></tr></tbody></table>' +
      '</div>' + (body || '<div class="cardbox"><div class="cardhd">مفيش فواتير للمورد ده</div></div>') + '</div>';
  }

  function bindSupplierView() {
    var b = $('#supBack'); if (b) b.addEventListener('click', function () { A.view = 'list'; A.tab = 'reports'; renderAdmin(); });
  }

  function renderAdmin() {
    if (A.view === 'thread') return renderThread();
    if (A.view === 'supplier') {
      app.innerHTML = ADMINCSS + VCSS + topbarHTML('<b>كشف مورد</b><span class="grow"></span>', '') + renderSupplierView() + navHTML();
      bindNav(); bindSupplierView(); return;
    }
    if (A.view === 'invoice') {
      app.innerHTML = ADMINCSS + VCSS + topbarHTML('<b>فاتورة مورد</b><span class="grow"></span>', '') + renderInvoiceView() + navHTML();
      bindNav();
      bindInvoiceView();
      return;
    }
    var unread = A.threads.reduce(function (s, t) { return s + (t.unread || 0); }, 0);
    var sub;
    if (A.tab === 'settings') {
      sub = '<b>الإعدادات</b><span class="grow"></span>';
    } else {
      sub = '<b>كل الفروع</b><span class="grow"></span>' +
        (unread ? '<span class="lbl">' + unread + ' جديد</span>' : '<span class="lbl">' + A.threads.length + ' فروع</span>');
    }
    var body = A.tab === 'settings' ? settingsHTML() : A.tab === 'reports' ? reportsHTML() : A.tab === 'acc' ? accHTML() :
      '<div class="list hasnav">' +
        '<div class="tools">' +
          '<button class="btn btn-sm" id="csv">Excel</button>' +
          '<button class="btn btn-sm" id="prt">طباعة</button>' +
        '</div>' +
        '<div id="convs">' + (A.loading ? '<div class="skel"></div><div class="skel"></div>' : convsHTML()) + '</div>' +
      '</div>';
    app.innerHTML = ADMINCSS + VCSS + topbarHTML(sub, '') + body + navHTML();
    bindNav();
    if (A.tab === 'settings') bindSettings(); else if (A.tab === 'reports') bindReports(); else if (A.tab === 'acc') bindAcc(); else bindAdminList();
  }

  function convsHTML() {
    if (!A.threads.length) return '<div class="empty"><b>مفيش فروع</b><span>ضيف الفروع من قاعدة البيانات</span></div>';
    return A.threads.map(function (t) {
      var nm2 = (t.name || '').trim().replace(/^ال/, '');
      var initial = nm2.charAt(0) || (t.name || '').charAt(0);
      var has = !!t.last_at;
      var pv = has ? (t.last_preview || '') : 'لسه مبعتش حاجة';
      return '<div class="conv" data-b="' + esc(t.id) + '">' +
        '<div class="av"' + (has ? '' : ' style="opacity:.5"') + '>' + esc(initial) + '</div>' +
        '<div class="mid"><div class="nm">' + esc(t.name) + '</div><div class="pv"' + (has ? '' : ' style="color:#9aa1b0"') + '>' + esc(pv) + '</div></div>' +
        '<div class="end"><div class="tm">' + (has ? timeOf(t.last_at) : '') + '</div>' +
        (t.unread ? '<span class="badge">' + t.unread + '</span>' : '') + '</div>' +
        '</div>';
    }).join('');
  }

  function bindAdminList() {
    var out = $('#out');
    if (out) out.addEventListener('click', function () { unstore('fs.session'); session = null; location.href = location.pathname + '#/admin'; location.reload(); });
    $$('.conv').forEach(function (c) {
      c.addEventListener('click', function () { openThread(c.getAttribute('data-b')); });
    });
    var csv = $('#csv'); if (csv) csv.addEventListener('click', exportCsv);
    var prt = $('#prt'); if (prt) prt.addEventListener('click', function () { window.print(); });
  }

  async function refreshThreads() {
    try { A.threads = (await adminThreads()) || []; }
    catch (e) {
      A.threads = [];
      if (String((e && e.message) || '').indexOf('not allowed') >= 0) {
        unstore('fs.mode');
        renderEnterCode('دخول الإدارة محتاج لينك المالك');
        return;
      }
      console.error(e);
    }
    A.loading = false;
    if (A.view === 'list') renderAdmin();
  }

  async function openThread(id) {
    A.view = 'thread'; A.branchId = id; A.messages = []; A.loading = true;
    renderThread();
    try {
      var d = await adminOpen(id);
      if (!d || !d.branch) { A.view = 'list'; renderAdmin(); return; }
      A.branchName = d.branch.name;
      A.messages = d.messages || [];
      A.loading = false;
      renderThread();
      refreshThreads();
    } catch (e) { A.loading = false; renderThread(); toast('مش قادر أفتح المحادثة', true); console.error(e); }
  }

  function renderThread() {
    var items = A.messages.filter(function (m) { return m.kind === 'item'; });
    var sub = '<button class="tb-btn" id="back" style="width:28px;height:28px;min-height:28px;background:transparent;border:0;padding:0">' + ICON.back + '</button>' +
      '<b>' + esc(A.branchName || '') + '</b><span class="grow"></span>' +
      '<span class="lbl">' + cnt(items.length) + '</span>';
    app.innerHTML = VCSS + topbarHTML(sub, '<button class="tb-btn" id="refreshT" aria-label="تحديث">' + ICON.refresh + '</button>') +
      '<div class="thread" id="thread">' +
        (A.loading ? '<div class="skel"></div><div class="skel"></div>' : threadGroupedHTML(A.messages)) +
      '</div>' +
      '<div class="composer"><div class="composer-in">' +
        '<input class="cin" id="txt" placeholder="رد على الفرع…" autocomplete="off">' +
        '<button class="csend" id="sendT" disabled aria-label="إرسال">' + ICON.send + '</button>' +
      '</div></div>';
    paintImages(app);
    $('#back').addEventListener('click', function () { A.view = 'list'; renderAdmin(); refreshThreads(); });
    $('#refreshT').addEventListener('click', function () { openThread(A.branchId); });
    $$('[data-recv]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-recv');
        var cur = null;
        A.messages.forEach(function (m) { if (m.id === id) cur = m; });
        var to = !(cur && cur.received !== false);
        b.className = 'chip ' + (to ? 'on' : 'off');
        b.textContent = to ? 'وصل' : 'مش مستلم';
        if (cur) cur.received = to;
        try { await adminPatch(id, { received: to }); } catch (e) { toast('التعديل فشل', true); console.error(e); }
      });
    });
    $$('[data-invno]').forEach(function (inp) {
      inp.addEventListener('change', async function () {
        try { await adminSetInvoiceNo(inp.getAttribute('data-invno'), inp.value.trim()); toast('رقم الفاتورة اتحفظ'); openThread(A.branchId); }
        catch (e) { toast('الحفظ فشل', true); console.error(e); }
      });
    });
    $$('[data-inv]').forEach(function (seg) {
      $$('button', seg).forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var id = seg.getAttribute('data-inv'), st = btn.getAttribute('data-st');
          $$('button', seg).forEach(function (x) { x.classList.remove('on'); });
          btn.classList.add('on');
          A.messages.forEach(function (m) { if (m.id === id) m.status = st; });
          try { await adminPatch(id, { status: st }); } catch (e) { toast('التعديل فشل', true); console.error(e); }
        });
      });
    });
    $$('.bub[data-photo]').forEach(function (b) {
      var p = b.getAttribute('data-photo');
      if (p) b.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') openPhoto(p); });
    });
    var txt = $('#txt'), snd = $('#sendT');
    txt.addEventListener('input', function () { snd.disabled = !txt.value.trim(); });
    txt.addEventListener('keydown', function (e) { if (e.key === 'Enter' && txt.value.trim()) sendReply(); });
    snd.addEventListener('click', sendReply);
  }

  async function sendReply() {
    var txt = $('#txt'), v = (txt.value || '').trim();
    if (!v) return;
    txt.value = ''; $('#sendT').disabled = true;
    try { await adminSend(A.branchId, v); await openThread(A.branchId); }
    catch (e) { toast('الإرسال فشل', true); console.error(e); }
  }

  async function exportCsv() {
    var rows = await adminExport();
    if (!rows.length) { toast('مفيش بيانات', true); return; }
    var head = ['التاريخ', 'الوقت', 'الفرع', 'الباركود', 'الكمية', 'المرتجع', 'المستلم', 'السعر', 'الإجمالي', 'وصل', 'الحالة', 'ملاحظة'];
    var st = { new: 'جديد', matched: 'مطابق', sent: 'مرسل للحسابات' };
    var lines = [head.map(function (h) { return '"' + h + '"'; }).join(',')];
    rows.forEach(function (r) {
      lines.push([
        '"' + dayOf(r.created_at) + '"', '"' + timeOf(r.created_at) + '"', '"' + (r.branch || '') + '"',
        '"' + (r.barcode || '') + '"', r.qty || 0, r.returned_qty || 0, (r.received_qty == null ? (r.qty || 0) - (r.returned_qty || 0) : r.received_qty), r.price || 0, (r.qty || 0) * (r.price || 0),
        '"' + (r.received ? 'وصل' : 'مش مستلم') + '"', '"' + (st[r.status] || st.new) + '"', '"' + (r.note || '') + '"'
      ].join(','));
    });
    var csv = '\ufeff' + lines.join('\r\n');
    var d = new Date();
    var name = 'فواتير-صناع-' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.csv';
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('الملف نزل');
  }

  /* ================= boot ================= */
  function parseOwnerInput(v) {
    v = String(v || '').trim();
    if (!v) return '';
    var m = v.match(/[?&]k=([A-Za-z0-9_-]{10,})/);
    if (m) return m[1];
    if (/^[0-9a-fA-F]{40}$/.test(v)) return v.toLowerCase();
    return '';
  }

  function parseBranchInput(v) {
    v = String(v || '').trim();
    if (!v) return '';
    var m = v.match(/[?&]b=([A-Za-z0-9]+)/);
    if (m) return m[1].toLowerCase();
    if (/^[A-Za-z0-9]{5,20}$/.test(v)) return v.toLowerCase();
    return '';
  }

  function rememberBranch(token) {
    store('fs.mode', 'branch');
    store('fs.branch', token);
    try { history.replaceState(null, '', location.pathname + '#/b'); } catch (e) {}
  }

  function boot() {
    var q = new URLSearchParams(location.search);
    var h = location.hash.replace(/^#/, '');
    var k = String(q.get('k') || '').trim();
    if (k) {
      store('fs.device', k);
      store('fs.mode', 'admin');
      A.token = k;
      try { history.replaceState(null, '', location.pathname + '#/admin'); } catch (e) {}
      startAdmin();
      return;
    }
    if (h.indexOf('/admin') === 0) {
      A.token = load('fs.device') || '';
      startAdmin();
      return;
    }
    var token = q.get('b');
    if (!token && h.indexOf('b=') === 0) token = h.slice(2);
    token = parseBranchInput(token || '');
    if (token) { rememberBranch(token); startBranch(token); return; }
    var saved = load('fs.branch');
    if (saved) { startBranch(saved); return; }
    if (load('fs.mode') === 'admin') { A.token = load('fs.device') || ''; startAdmin(); return; }
    if (DEMO) { startAdmin(); return; }
    renderEnterCode('');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
