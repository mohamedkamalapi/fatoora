(function () {
  'use strict';

  var CFG = window.FATOORA_CONFIG || {};
  var SB = String(CFG.supabaseUrl || '').replace(/\/$/, '');
  var KEY = CFG.supabaseAnonKey || '';
  var DEMO = !SB || CFG.demo === true;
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
    out: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h9"/></svg>'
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
  var session = load('fs.session');
  function api(path, opts) {
    opts = opts || {};
    var headers = { apikey: KEY, 'Content-Type': 'application/json' };
    headers.Authorization = 'Bearer ' + (session && session.access_token ? session.access_token : KEY);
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
        if (session && session.access_token && !DEMO) {
          fetch(u, { headers: { apikey: KEY, Authorization: 'Bearer ' + session.access_token } })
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
    return m.note || '';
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
        '</div>' +
        (isAdmin ? '<div class="recv">' +
          '<button class="chip ' + (m.received !== false ? 'on' : 'off') + '" data-recv="' + esc(m.id) + '">' +
          (m.received !== false ? 'وصل' : 'مش مستلم') + '</button></div>' : '');
    } else if (m.kind === 'invoice') {
      inner = (m.photo_path ? '<img class="ph tall" data-img="' + esc(m.photo_path) + '" alt="">' : '') +
        '<div class="att"><div><div class="nm">فاتورة المورد</div><div class="bcode">' + timeOf(m.created_at) + '</div></div>' +
        (isAdmin ? '' : '<span style="margin-inline-start:auto">' + statusPill(m.status) + '</span>') + '</div>' +
        (isAdmin ? '<div class="seg" data-inv="' + esc(m.id) + '">' +
          ['new', 'matched', 'sent'].map(function (k) {
            return '<button data-st="' + k + '" class="' + ((m.status || 'new') === k ? 'on' : '') + '">' +
              ({ new: 'جديد', matched: 'مطابق', sent: 'مرسل' })[k] + '</button>';
          }).join('') + '</div>' : '');
    } else {
      inner = '<div class="txt">' + esc(m.note || '') + '</div>';
    }
    return '<div class="row ' + side + '"><div class="bub" data-photo="' + esc(m.photo_path || '') + '">' + inner + '</div></div>';
  }
  function threadHTML(messages, isAdmin) {
    if (!messages.length) {
      return '<div class="empty"><div class="ic">' +
        '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>' +
        '</div><b>لسه مفيش حاجة</b><span>صوّر باركود أي صنف مش على السيستم وابعته</span></div>';
    }
    var out = '', lastDay = '';
    messages.forEach(function (m) {
      var d = dayOf(m.created_at);
      if (d !== lastDay) { out += '<div class="day">' + (sameDay(m.created_at, Date.now()) ? 'النهاردة' : d) + '</div>'; lastDay = d; }
      out += bubbleHTML(m, isAdmin);
    });
    return out;
  }

  /* ================= branch ================= */
  var B = { token: '', branch: null, messages: [], loading: true, sheet: null };

  function startBranch(token) {
    B.token = token;
    var cached = load('fs.branch.' + token);
    if (cached) B.branch = cached;
    renderBranch();
    refreshBranch();
  }

  async function refreshBranch() {
    try {
      var d = await getBranchState(B.token);
      if (!d || !d.branch) { renderNoLink(); return; }
      B.branch = d.branch;
      store('fs.branch.' + B.token, d.branch);
      B.messages = d.messages || [];
      B.loading = false;
      renderBranch();
    } catch (e) {
      B.loading = false;
      renderBranch();
      toast('مش قادر أوصل، جرّب تحديث', true);
      console.error(e);
    }
  }

  function composerHTML() {
    return '<div class="composer"><div class="composer-in">' +
      '<button class="cbtn primary" id="cam" aria-label="صوّر الباركود">' + ICON.cam + '</button>' +
      '<button class="cbtn" id="att" aria-label="فاتورة المورد">' + ICON.clip + '</button>' +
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
    app.innerHTML = topbarHTML(sub, '<button class="tb-btn" id="refresh" aria-label="تحديث">' + ICON.refresh + '</button>') +
      '<div class="thread" id="thread">' +
        (B.loading ? '<div class="skel"></div><div class="skel"></div><div class="skel"></div>' : threadHTML(B.messages, false)) +
      '</div>' + composerHTML();
    paintImages(app);
    bindBranch();
    scrollBottom();
  }

  function scrollBottom() {
    var t = $('#thread');
    if (t) window.scrollTo(0, document.body.scrollHeight);
  }

  function bindBranch() {
    var rf = $('#refresh'); if (rf) rf.addEventListener('click', refreshBranch);
    var cam = $('#cam'); if (cam) cam.addEventListener('click', function () { $('#camInput').click(); });
    var att = $('#att'); if (att) att.addEventListener('click', function () { $('#invInput').click(); });
    var ci = $('#camInput'); if (ci) ci.addEventListener('change', function () { if (ci.files[0]) openSheet(ci.files[0]); ci.value = ''; });
    var ii = $('#invInput'); if (ii) ii.addEventListener('change', function () { if (ii.files[0]) sendInvoice(ii.files[0]); ii.value = ''; });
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

  async function sendInvoice(file) {
    toast('بنرفع الفاتورة…');
    try {
      var up = await uploadPhoto(B.token, file);
      await sendBranchMessage(B.token, { kind: 'invoice', photo_path: up.path, file_name: up.name });
      await refreshBranch();
      toast('الفاتورة وصلت');
    } catch (e) { toast('الرفع فشل، جرّب تاني', true); console.error(e); }
  }

  function openSheet(file) {
    var url = URL.createObjectURL(file);
    var wrap = document.createElement('div');
    wrap.className = 'sheet-bg';
    wrap.innerHTML = '<div class="sheet">' +
      '<div class="sheet-h"><b>صنف جديد</b><button class="btn btn-sm btn-ghost" id="sx">إلغاء</button></div>' +
      '<img class="sheet-img" src="' + url + '" alt="">' +
      '<div class="field"><label>الباركود</label><input class="inp" id="sBarcode" inputmode="numeric" placeholder="لو مش مقروء اكتبه" dir="ltr"></div>' +
      '<div class="two">' +
        '<div class="field"><label>الكمية</label><input class="inp" id="sQty" inputmode="decimal" placeholder="0"></div>' +
        '<div class="field"><label>السعر</label><input class="inp" id="sPrice" inputmode="decimal" placeholder="0.00"></div>' +
      '</div>' +
      '<button class="btn btn-primary btn-block" id="sSend">إرسال الصنف</button>' +
      '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    function close() { URL.revokeObjectURL(url); wrap.remove(); }
    $('#sx', wrap).addEventListener('click', close);
    decodeFile(file).then(function (code) { if (code) { var f = $('#sBarcode', wrap); if (f && !f.value) { f.value = code; toast('الباركود اتقرأ'); } } });
    $('#sSend', wrap).addEventListener('click', async function () {
      var bc = $('#sBarcode', wrap).value.trim();
      var q = $('#sQty', wrap).value.trim();
      var p = $('#sPrice', wrap).value.trim();
      if (!q) { toast('الكمية ناقصة', true); return; }
      if (!p) { toast('السعر ناقص', true); return; }
      var btn = this; btn.disabled = true; btn.textContent = 'جاري الإرسال…';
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

  function renderNoLink() {
    app.innerHTML = topbarHTML('<b>لينك غير معروف</b>', '') +
      '<div class="thread"><div class="empty" style="padding-top:70px"><b>اللينك ده مش متسجل</b><span>خد اللينك من المسؤول</span></div></div>';
  }

  /* ================= admin ================= */
  var A = { view: 'list', branchId: '', branchName: '', messages: [], threads: [], loading: true, token: '' };

  function startAdmin() {
    if (DEMO) { A.view = 'list'; renderAdmin(); refreshThreads(); return; }
    if ((!session || !session.access_token) && !A.token) { renderLogin(); return; }
    renderAdmin(); refreshThreads();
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

  function renderAdmin() {
    if (A.view === 'thread') return renderThread();
    var unread = A.threads.reduce(function (s, t) { return s + (t.unread || 0); }, 0);
    var sub = '<b>كل الفروع</b><span class="grow"></span>' +
      (unread ? '<span class="lbl">' + unread + ' جديد</span>' : '<span class="lbl">' + A.threads.length + ' فروع</span>');
    app.innerHTML = topbarHTML(sub, '<button class="tb-btn" id="out" aria-label="خروج">' + ICON.out + '</button>') +
      '<div class="list">' +
        '<div class="tools">' +
          '<button class="btn btn-sm" id="csv">Excel</button>' +
          '<button class="btn btn-sm" id="prt">طباعة</button>' +
        '</div>' +
        '<div id="convs">' + (A.loading ? '<div class="skel"></div><div class="skel"></div>' : convsHTML()) + '</div>' +
      '</div>';
    bindAdminList();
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
    if (out) out.addEventListener('click', function () { unstore('fs.session'); session = null; renderLogin(); });
    $$('.conv').forEach(function (c) {
      c.addEventListener('click', function () { openThread(c.getAttribute('data-b')); });
    });
    var csv = $('#csv'); if (csv) csv.addEventListener('click', exportCsv);
    var prt = $('#prt'); if (prt) prt.addEventListener('click', function () { window.print(); });
  }

  async function refreshThreads() {
    try { A.threads = (await adminThreads()) || []; } catch (e) { A.threads = []; console.error(e); }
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
    app.innerHTML = topbarHTML(sub, '<button class="tb-btn" id="refreshT" aria-label="تحديث">' + ICON.refresh + '</button>') +
      '<div class="thread" id="thread">' +
        (A.loading ? '<div class="skel"></div><div class="skel"></div>' : threadHTML(A.messages, true)) +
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
    var head = ['التاريخ', 'الوقت', 'الفرع', 'الباركود', 'الكمية', 'السعر', 'الإجمالي', 'وصل', 'الحالة', 'ملاحظة'];
    var st = { new: 'جديد', matched: 'مطابق', sent: 'مرسل للحسابات' };
    var lines = [head.map(function (h) { return '"' + h + '"'; }).join(',')];
    rows.forEach(function (r) {
      lines.push([
        '"' + dayOf(r.created_at) + '"', '"' + timeOf(r.created_at) + '"', '"' + (r.branch || '') + '"',
        '"' + (r.barcode || '') + '"', r.qty || 0, r.price || 0, (r.qty || 0) * (r.price || 0),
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
  function boot() {
    var q = new URLSearchParams(location.search);
    var token = q.get('b');
    var h = location.hash.replace(/^#/, '');
    if (h.indexOf('/admin') === 0) {
      var parts = h.split('/');
      var tk = (parts[2] || '').trim();
      if (tk) { A.token = tk; store('fs.adminkey', tk); }
      else { A.token = load('fs.adminkey') || ''; }
      startAdmin(); return;
    }
    if (token) { startBranch(token); return; }
    if (DEMO) { startAdmin(); return; }
    renderNoLink();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
