(function () {
  'use strict';

  var CFG = window.FATOORA_CONFIG || {};
  var SB = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var KEY = CFG.anonKey || '';
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  /* ---------------- helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'x' + Date.now() + Math.random().toString(16).slice(2);
  }
  function num(v) {
    var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function money(v) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(v || 0);
  }
  function timeOf(iso) {
    try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); }
    catch (e) { return ''; }
  }
  function dayOf(iso) {
    try { return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }).format(new Date(iso)); }
    catch (e) { return ''; }
  }
  function cnt(n) {
    if (n === 1) return 'فاتورة واحدة';
    if (n === 2) return 'فاتورتين';
    if (n >= 3 && n <= 10) return n + ' فواتير';
    return n + ' فاتورة';
  }
  var toastTimer = null;
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.className = 'toast on' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 3200);
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function unstore(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ---------------- supabase ---------------- */
  function session() {
    try { return JSON.parse(store('fs.session') || 'null'); } catch (e) { return null; }
  }
  function setSession(s) {
    if (s) store('fs.session', JSON.stringify(s)); else unstore('fs.session');
  }
  function authHeaders(token) {
    return { apikey: KEY, Authorization: 'Bearer ' + (token || KEY) };
  }
  async function refresh() {
    var s = session();
    if (!s || !s.refresh_token) throw new Error('no session');
    var res = await fetch(SB + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    });
    if (!res.ok) { setSession(null); throw new Error('session expired'); }
    var d = await res.json();
    setSession({
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: Date.now() + (d.expires_in || 3600) * 1000 - 30000,
      email: (d.user && d.user.email) || s.email
    });
    return session();
  }
  async function login(email, password) {
    var res = await fetch(SB + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password })
    });
    var d = await res.json();
    if (!res.ok) throw new Error(d.error_description || d.msg || d.message || 'بيانات الدخول غلط');
    setSession({
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: Date.now() + (d.expires_in || 3600) * 1000 - 30000,
      email: (d.user && d.user.email) || email
    });
    return session();
  }
  async function api(path, opts) {
    opts = opts || {};
    var s = session();
    if (s && s.expires_at && Date.now() > s.expires_at) { try { s = await refresh(); } catch (e) { s = null; } }
    var token = s && s.access_token ? s.access_token : KEY;
    var headers = Object.assign({ 'Content-Type': 'application/json' }, authHeaders(token), opts.headers || {});
    var res = await fetch(SB + path, Object.assign({}, opts, { headers: headers }));
    if (res.status === 401 && s) {
      try { s = await refresh(); } catch (e) { s = null; }
      if (s) {
        headers = Object.assign({ 'Content-Type': 'application/json' }, authHeaders(s.access_token), opts.headers || {});
        res = await fetch(SB + path, Object.assign({}, opts, { headers: headers }));
      }
    }
    if (!res.ok) {
      var msg = await res.text();
      throw new Error(msg || ('HTTP ' + res.status));
    }
    var txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }
  function rpc(fn, body) {
    return api('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(body || {}) });
  }

  /* ---------------- storage ---------------- */
  async function uploadInvoice(token, file) {
    var ext = (String(file.name || '').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!ext) ext = (file.type || '').indexOf('pdf') >= 0 ? 'pdf' : 'jpg';
    var path = token + '/' + uid() + '.' + ext;
    var res = await fetch(SB + '/storage/v1/object/invoices/' + path, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' },
      body: file
    });
    if (!res.ok) throw new Error('رفع الصورة فشل: ' + (await res.text()));
    return { path: path, name: file.name || ('invoice.' + ext) };
  }
  async function signUrl(path) {
    var d = await api('/storage/v1/object/sign/invoices/' + path, { method: 'POST', body: JSON.stringify({ expiresIn: 900 }) });
    var u = d.signedURL || d.signedUrl || '';
    if (u.charAt(0) === '/') u = '/storage/v1' + u;
    return SB + u;
  }

  /* ---------------- state ---------------- */
  var state = {
    token: null, branch: null, today: [], loading: true,
    draft: { file: null, items: [{ barcode: '', qty: '', price: '' }], note: '' },
    admin: { invoices: [], filter: 'all', branch: 'all', period: 'today', group: 'branch', loading: true }
  };

  var STATUS = {
    new: { label: 'جديد', cls: 'chip-new' },
    matched: { label: 'مطابق', cls: 'chip-matched' },
    sent: { label: 'مرسل للحسابات', cls: 'chip-sent' }
  };
  function statusChip(s) {
    var st = STATUS[s] || STATUS.new;
    return '<span class="chip ' + st.cls + '"><i class="dot"></i>' + st.label + '</span>';
  }

  /* ================= BRANCH ================= */
  function headerHTML(sub, actions) {
    return '' +
      '<div class="topbar"><div class="topbar-in">' +
        '<div class="brand"><img src="icons/icon-192.png" alt=""><b>فواتير صناع</b></div>' +
        '<div class="topbar-act">' + (actions || '') + '</div>' +
      '</div></div>' +
      '<div class="subbar"><div class="subbar-in"><span>' + esc(sub || '') + '</span></div></div>';
  }

  function branchShell() {
    app.innerHTML = headerHTML(state.branch ? state.branch.name : 'جاري التحميل', '') +
      '<main id="bmain"><div class="wrap"><div class="stack" style="margin-top:14px">' +
      '<div class="skel"></div><div class="skel"></div>' +
      '</div></div></main>';
  }

  function renderBranch() {
    var b = state.branch || { name: '' };
    var d = state.draft;
    var itemsHTML = d.items.map(function (it, i) {
      return '' +
        '<div class="item-edit" data-item="' + i + '">' +
          '<div class="item-head"><span class="n">' + (i + 1) + '</span>' +
            '<span class="small muted">الصنف اللي مش على السيستم</span>' +
            (d.items.length > 1 ? '<button class="btn btn-sm btn-ghost" data-del="' + i + '" style="margin-inline-start:auto">حذف</button>' : '') +
          '</div>' +
          '<div class="stack" style="gap:10px">' +
            '<div class="field"><label>الباركود</label>' +
              '<div class="scan-row">' +
                '<input class="inp" inputmode="numeric" autocomplete="off" placeholder="امسح الباركود أو اكتبه" data-f="barcode" value="' + esc(it.barcode) + '">' +
                '<button class="btn icon-btn" data-scan="' + i + '" title="كاميرا">' +
                  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2"/><path d="M3 12h18"/></svg>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="grid2">' +
              '<div class="field"><label>الكمية</label><input class="inp" inputmode="decimal" autocomplete="off" placeholder="0" data-f="qty" value="' + esc(it.qty) + '"></div>' +
              '<div class="field"><label>السعر</label><input class="inp" inputmode="decimal" autocomplete="off" placeholder="0.00" data-f="price" value="' + esc(it.price) + '"></div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }).join('');

    var fileHTML = d.file
      ? '<div class="drop has"><div class="filepill">' +
          (d.file.type && d.file.type.indexOf('image') === 0
            ? '<img class="thumb" id="fthumb" alt="">'
            : '<div class="thumb" style="display:grid;place-items:center;font-size:11px;font-weight:700;color:#B42318">PDF</div>') +
          '<div style="min-width:0"><div class="nm">' + esc(d.file.name || 'صورة الفاتورة') + '</div>' +
          '<div class="tiny muted">' + Math.max(1, Math.round(d.file.size / 1024)) + ' كيلوبايت</div></div>' +
          '<button class="btn btn-sm btn-ghost" id="clearFile" style="margin-inline-start:auto">تغيير</button>' +
        '</div></div>'
      : '<label class="drop">' +
          '<div class="d-ico"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#689F38" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/></svg></div>' +
          '<b>صورة فاتورة المورد</b>' +
          '<span>صوّر الفاتورة أو اختار PDF</span>' +
          '<input type="file" id="fileInput" accept="image/*,application/pdf" capture="environment">' +
        '</label>';

    var listHTML = state.loading
      ? '<div class="skel" style="height:90px"></div>'
      : (state.today.length ? state.today.map(branchInvoiceCard).join('')
        : '<div class="empty"><div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18v13H3z"/><path d="M3 7l2-4h14l2 4"/><path d="M9 12h6"/></svg></div><b>مفيش حاجة اتبعتت النهاردة</b><span class="small">أول فاتورة تبعتها هتظهر هنا</span></div>');

    app.innerHTML = headerHTML(b.name,
      '<button class="tb-btn" id="refresh" title="تحديث">' +
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg></button>') +
      '<main><div class="wrap">' +
        '<section class="card" style="margin-top:14px">' +
          '<div class="stack">' +
            fileHTML +
            '<div>' + itemsHTML + '</div>' +
            '<button class="btn btn-ghost btn-block" id="addItem">+ صنف تاني على نفس الفاتورة</button>' +
            '<div class="field"><label>ملاحظة (اختياري)</label><textarea class="inp" id="note" placeholder="أي حاجة تحب تضيفها">' + esc(d.note) + '</textarea></div>' +
          '</div>' +
        '</section>' +
        '<div class="sec-title">اللي اتبعت النهاردة <span class="count">' + (state.loading ? '' : cnt(state.today.length)) + '</span></div>' +
        '<div id="todayList">' + listHTML + '</div>' +
      '</div></main>' +
      '<div class="actionbar"><div class="actionbar-in"><button class="btn btn-primary" id="submit">إرسال الفاتورة</button></div></div>';

    bindBranch();
    if (d.file && d.file.type && d.file.type.indexOf('image') === 0) {
      var t = document.getElementById('fthumb');
      if (t) { t.src = URL.createObjectURL(d.file); }
    }
  }

  function branchInvoiceCard(inv) {
    var lines = (inv.items || []).map(function (it) {
      return '<div class="line' + (it.received === false ? ' miss' : '') + '">' +
        '<span class="bc">' + esc(it.barcode || '—') + '</span>' +
        '<span class="qty">× ' + esc(it.qty) + '</span>' +
        '<span class="pr">' + money(it.price) + '</span>' +
      '</div>';
    }).join('');
    var total = (inv.items || []).reduce(function (a, it) { return a + num(it.qty) * num(it.price); }, 0);
    return '<div class="inv">' +
      '<div class="inv-h">' +
        '<div><div class="t">' + timeOf(inv.created_at) + '</div><div class="s">' + esc(inv.file_name || 'فاتورة') + '</div></div>' +
        '<div style="margin-inline-start:auto">' + statusChip(inv.status) + '</div>' +
      '</div>' +
      '<div class="inv-b">' + lines + '</div>' +
      '<div class="inv-f"><span class="small muted">الإجمالي</span><span class="small" style="font-weight:700">' + money(total) + '</span></div>' +
    '</div>';
  }

  function bindBranch() {
    var d = state.draft;
    var fi = $('#fileInput');
    if (fi) fi.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > 10 * 1024 * 1024) { toast('الصورة أكبر من ١٠ ميجا، صغّرها شوية', true); return; }
      d.file = f; renderBranch();
    });
    var cf = $('#clearFile');
    if (cf) cf.addEventListener('click', function () { d.file = null; renderBranch(); });

    $$('[data-f]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var box = inp.closest('[data-item]');
        if (!box) return;
        var i = Number(box.getAttribute('data-item'));
        d.items[i][inp.getAttribute('data-f')] = inp.value;
      });
    });
    $$('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        d.items.splice(Number(b.getAttribute('data-del')), 1);
        if (!d.items.length) d.items.push({ barcode: '', qty: '', price: '' });
        renderBranch();
      });
    });
    $$('[data-scan]').forEach(function (b) {
      b.addEventListener('click', function () { startScan(Number(b.getAttribute('data-scan'))); });
    });
    var ai = $('#addItem');
    if (ai) ai.addEventListener('click', function () { d.items.push({ barcode: '', qty: '', price: '' }); renderBranch(); });
    var nt = $('#note');
    if (nt) nt.addEventListener('input', function () { d.note = nt.value; });
    var sb = $('#submit');
    if (sb) sb.addEventListener('click', submitInvoice);
    var rf = $('#refresh');
    if (rf) rf.addEventListener('click', function () { loadToday(); });
  }

  async function submitInvoice() {
    var d = state.draft;
    if (!d.file) { toast('ارفع صورة فاتورة المورد الأول', true); return; }
    var items = d.items.filter(function (it) { return String(it.barcode).trim() !== ''; });
    if (!items.length) { toast('اكتب باركود الصنف', true); return; }
    for (var i = 0; i < items.length; i++) {
      if (!num(items[i].qty)) { toast('كمية الصنف ناقصة', true); return; }
      if (items[i].price === '' || items[i].price == null) { toast('سعر الصنف ناقص', true); return; }
    }
    var btn = $('#submit');
    btn.disabled = true; btn.textContent = 'جاري الإرسال…';
    try {
      var up = await uploadInvoice(state.token, d.file);
      await rpc('branch_submit', {
        p_token: state.token,
        p_file_path: up.path,
        p_file_name: up.name,
        p_note: d.note || '',
        p_items: items.map(function (it) { return { barcode: String(it.barcode).trim(), qty: num(it.qty), price: num(it.price) }; })
      });
      state.draft = { file: null, items: [{ barcode: '', qty: '', price: '' }], note: '' };
      toast('تم إرسال الفاتورة');
      await loadToday();
    } catch (e) {
      btn.disabled = false; btn.textContent = 'إرسال الفاتورة';
      toast('الإرسال فشل، جرّب تاني', true);
      console.error(e);
    }
  }

  var zxPromise = null;
  function loadZxing() {
    if (window.ZXing) return Promise.resolve(window.ZXing);
    if (zxPromise) return zxPromise;
    zxPromise = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = 'vendor/zxing.min.js';
      sc.onload = function () { window.ZXing ? res(window.ZXing) : rej(new Error('zxing missing')); };
      sc.onerror = function () { rej(new Error('zxing load failed')); };
      document.head.appendChild(sc);
    });
    return zxPromise;
  }

  function startScan(index) {
    var wrap = document.createElement('div');
    wrap.className = 'scan-wrap';
    wrap.innerHTML = '<video playsinline muted></video><div class="scan-frame"></div><div class="scan-hint">وجّه الكاميرا ناحية الباركود</div><div class="scan-bar"><button class="btn" id="scanCancel">إلغاء</button></div>';
    document.body.appendChild(wrap);
    var video = wrap.querySelector('video');
    var stream = null, stop = false, raf = null, reader = null;
    function stopAll() {
      stop = true;
      if (raf) cancelAnimationFrame(raf);
      if (reader) { try { reader.reset(); } catch (e) {} }
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    }
    function done(val) {
      stopAll();
      wrap.remove();
      if (val) {
        state.draft.items[index].barcode = val;
        renderBranch();
        toast('تم قراءة الباركود');
      }
    }
    function fail() {
      stopAll();
      wrap.remove();
      toast('مش قادر أفتح الكاميرا، اكتب الباركود', true);
    }
    wrap.querySelector('#scanCancel').addEventListener('click', function () { done(null); });

    if (typeof window.BarcodeDetector === 'function') {
      var detector = new window.BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code']
      });
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
        stream = s; video.srcObject = s; video.play();
        var tick = function () {
          if (stop) return;
          detector.detect(video).then(function (codes) {
            if (codes && codes.length) { done(codes[0].rawValue); return; }
            raf = requestAnimationFrame(tick);
          }).catch(function () { raf = requestAnimationFrame(tick); });
        };
        raf = requestAnimationFrame(tick);
      }).catch(fail);
      return;
    }

    loadZxing().then(function (ZX) {
      if (stop) return;
      reader = new ZX.BrowserMultiFormatReader();
      reader.decodeFromVideoDevice(null, video, function (res) {
        if (res && !stop) done(res.getText());
      }).catch(fail);
    }).catch(function () {
      wrap.remove();
      toast('المتصفح مش بيدعم المسح، اكتب الباركود', true);
    });
  }

  async function loadToday() {
    try {
      var d = await rpc('branch_state', { p_token: state.token });
      if (!d || !d.branch) { renderUnknownLink(); return; }
      state.branch = d.branch;
      state.today = d.invoices || [];
      state.loading = false;
      renderBranch();
    } catch (e) {
      state.loading = false;
      state.today = [];
      renderBranch();
      toast('مش قادر أوصل للسيرفر', true);
      console.error(e);
    }
  }

  function renderUnknownLink() {
    app.innerHTML = headerHTML('لينك غير معروف', '') +
      '<main><div class="wrap"><div class="empty" style="padding-top:70px"><div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg></div><b>اللينك ده مش متسجل</b>' +
      '<span class="small">خد اللينك الصح من مسؤول السيستم</span></div></div></main>';
  }

  /* ================= ADMIN ================= */
  function renderLogin(err) {
    app.innerHTML = '' +
      '<div class="login"><div class="login-card">' +
        '<div class="login-logo">' +
          '<img src="icons/icon-192.png" alt="">' +
          '<b>فواتير صناع</b>' +
          '<span>حساب الحسابات</span>' +
        '</div>' +
        '<div class="card stack">' +
          '<div class="field"><label>المستخدم</label><input class="inp" id="u" autocomplete="username" placeholder="admin" autocapitalize="off" spellcheck="false"></div>' +
          '<div class="field"><label>كلمة السر</label><input class="inp" id="p" type="password" autocomplete="current-password" placeholder="••••••••"></div>' +
          (err ? '<div class="small" style="color:var(--red)">' + esc(err) + '</div>' : '') +
          '<button class="btn btn-primary btn-block" id="go">دخول</button>' +
        '</div>' +
      '</div></div>';
    function submit() {
      var u = $('#u').value.trim();
      var p = $('#p').value;
      if (!u || !p) { toast('اكتب المستخدم وكلمة السر', true); return; }
      var email = u.indexOf('@') > 0 ? u : (u + '@' + (CFG.adminDomain || 'fatoora-sunaa.app'));
      var btn = $('#go'); btn.disabled = true; btn.textContent = 'جاري الدخول…';
      login(email, p).then(function () { route(); }).catch(function (e) {
        btn.disabled = false; btn.textContent = 'دخول';
        renderLogin('بيانات الدخول غلط');
        console.error(e);
      });
    }
    $('#go').addEventListener('click', submit);
    $('#p').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  function adminShell() {
    app.innerHTML = headerHTML('حساب الحسابات',
      '<button class="tb-btn" id="branches" title="لينكات الفروع">' +
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg></button>' +
      '<button class="tb-btn" id="logout" title="خروج">' +
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M9 21H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h3M16 17l5-5-5-5M21 12H9"/></svg></button>') +
      '<main id="amain"><div class="wrap" id="awrap"></div></main>';
    $('#logout').addEventListener('click', function () { setSession(null); renderLogin(); });
    $('#branches').addEventListener('click', openBranches);
  }

  function adminFilters(inv) {
    var f = state.admin.filter, br = state.admin.branch;
    return inv.filter(function (i) {
      if (f !== 'all' && i.status !== f) return false;
      if (br !== 'all' && String(i.branch_id) !== String(br)) return false;
      return true;
    });
  }

  function renderAdmin() {
    var a = state.admin;
    var inv = adminFilters(a.invoices);
    var branches = {};
    a.invoices.forEach(function (i) { if (i.branches) branches[i.branches.id] = i.branches.name; });

    var counts = { all: a.invoices.length, 'new': 0, matched: 0, sent: 0 };
    a.invoices.forEach(function (i) { if (counts[i.status] != null) counts[i.status]++; });

    var fbtn = function (k, label) {
      return '<button class="fbtn' + (a.filter === k ? ' on' : '') + '" data-filter="' + k + '">' + label + '</button>';
    };
    var branchOpts = Object.keys(branches).map(function (id) {
      return '<option value="' + esc(id) + '"' + (a.branch === id ? ' selected' : '') + '>' + esc(branches[id]) + '</option>';
    }).join('');

    var body;
    if (a.loading) {
      body = '<div class="stack" style="margin-top:14px"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>';
    } else if (!inv.length) {
      body = '<div class="empty"><div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h4"/></svg></div><b>مفيش فواتير في الفلتر ده</b></div>';
    } else if (a.group === 'branch') {
      var byBranch = {};
      inv.forEach(function (i) {
        var k = i.branches ? i.branches.name : 'فرع غير معروف';
        (byBranch[k] = byBranch[k] || []).push(i);
      });
      body = Object.keys(byBranch).map(function (name) {
        var list = byBranch[name];
        return '<div class="branch-block"><div class="branch-name">' + esc(name) +
          '<span class="n">' + cnt(list.length) + '</span></div>' +
          list.map(adminInvoiceCard).join('') + '</div>';
      }).join('');
    } else {
      body = inv.map(adminInvoiceCard).join('');
    }

    $('#awrap').innerHTML = '' +
      '<div style="margin-top:14px">' +
        '<div class="filters">' + fbtn('all', 'الكل ' + counts.all) + fbtn('new', 'جديد ' + counts['new']) +
          fbtn('matched', 'مطابق ' + counts.matched) + fbtn('sent', 'مرسل ' + counts.sent) + '</div>' +
        '<div class="row" style="margin-top:10px;flex-wrap:wrap">' +
          '<select class="inp" id="branchSel" style="max-width:190px;min-height:38px;padding:8px 10px;font-size:13px">' +
            '<option value="all">كل الفروع</option>' + branchOpts + '</select>' +
          '<select class="inp" id="periodSel" style="max-width:150px;min-height:38px;padding:8px 10px;font-size:13px">' +
            '<option value="today"' + (a.period === 'today' ? ' selected' : '') + '>النهاردة</option>' +
            '<option value="week"' + (a.period === 'week' ? ' selected' : '') + '>٧ أيام</option>' +
            '<option value="all"' + (a.period === 'all' ? ' selected' : '') + '>كل الفترة</option>' +
          '</select>' +
          '<div class="spacer"></div>' +
          '<button class="btn btn-sm" id="csv">Excel</button>' +
          '<button class="btn btn-sm" id="prt">طباعة</button>' +
        '</div>' +
      '</div>' +
      body;

    $$('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () { state.admin.filter = b.getAttribute('data-filter'); renderAdmin(); });
    });
    var bs = $('#branchSel');
    if (bs) bs.addEventListener('change', function () { state.admin.branch = bs.value; renderAdmin(); });
    var ps = $('#periodSel');
    if (ps) ps.addEventListener('change', function () { state.admin.period = ps.value; loadAdmin(); });
    var cb = $('#csv');
    if (cb) cb.addEventListener('click', exportCsv);
    var pb = $('#prt');
    if (pb) pb.addEventListener('click', function () { window.print(); });
    bindAdminCards();
  }

  function adminInvoiceCard(inv) {
    var lines = (inv.items || []).map(function (it) {
      return '<div class="line' + (it.received === false ? ' miss' : '') + '">' +
        '<button class="btn btn-sm ' + (it.received === false ? 'btn-danger' : 'btn-ghost') + '" data-recv="' + esc(it.id) + '" data-val="' + (it.received === false ? '1' : '0') + '" style="min-width:0;padding:4px 8px;font-size:11px">' +
          (it.received === false ? 'مش مستلم' : 'وصل') + '</button>' +
        '<span class="bc">' + esc(it.barcode || '—') + '</span>' +
        '<span class="qty">× ' + esc(it.qty) + '</span>' +
        '<span class="pr">' + money(it.price) + '</span>' +
      '</div>';
    }).join('');
    var total = (inv.items || []).reduce(function (a, it) { return a + num(it.qty) * num(it.price); }, 0);
    var seg = ['new', 'matched', 'sent'].map(function (k) {
      return '<button data-status="' + esc(inv.id) + '" data-to="' + k + '" class="' + (inv.status === k ? 'on' : '') + '">' + STATUS[k].label + '</button>';
    }).join('');
    return '<div class="inv" data-inv="' + esc(inv.id) + '">' +
      '<div class="inv-h">' +
        '<div><div class="t">' + dayOf(inv.created_at) + ' · ' + timeOf(inv.created_at) + '</div>' +
        '<div class="s">' + esc(inv.branches ? inv.branches.name : '') + ' — ' + (inv.items || []).length + ' صنف</div></div>' +
        '<div style="margin-inline-start:auto">' + statusChip(inv.status) + '</div>' +
      '</div>' +
      '<div class="inv-b">' + lines + '</div>' +
      '<div class="inv-f">' +
        '<button class="btn btn-sm" data-view="' + esc(inv.file_path) + '">الفاتورة</button>' +
        '<span class="small muted" style="margin-inline-start:auto;align-self:center">الإجمالي <b style="color:var(--ink)">' + money(total) + '</b></span>' +
        '<div class="seg">' + seg + '</div>' +
      '</div>' +
    '</div>';
  }

  function bindAdminCards() {
    $$('[data-recv]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-recv');
        var to = b.getAttribute('data-val') === '1';
        b.disabled = true;
        try {
          await api('/rest/v1/items?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ received: to }) });
          var it = null;
          state.admin.invoices.forEach(function (v) { (v.items || []).forEach(function (x) { if (x.id === id) it = x; }); });
          if (it) it.received = to;
          renderAdmin();
        } catch (e) { b.disabled = false; toast('التعديل فشل', true); console.error(e); }
      });
    });
    $$('[data-status]').forEach(function (b) {
      b.addEventListener('click', async function () {
        var id = b.getAttribute('data-status');
        var to = b.getAttribute('data-to');
        try {
          await api('/rest/v1/invoices?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: to }) });
          state.admin.invoices.forEach(function (v) { if (v.id === id) v.status = to; });
          renderAdmin();
        } catch (e) { toast('التعديل فشل', true); console.error(e); }
      });
    });
    $$('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () { openInvoice(b.getAttribute('data-view')); });
    });
  }

  async function openInvoice(path) {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="modal-in"><div class="modal-h"><b style="font-size:14px">فاتورة المورد</b>' +
      '<button class="btn btn-sm btn-ghost" id="mx" style="margin-inline-start:auto">إغلاق</button></div>' +
      '<div class="modal-b"><div class="skel" style="height:220px"></div></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    m.querySelector('#mx').addEventListener('click', function () { m.remove(); });
    try {
      var url = await signUrl(path);
      var isPdf = /\.pdf$/i.test(path);
      m.querySelector('.modal-b').innerHTML = isPdf
        ? '<iframe src="' + esc(url) + '"></iframe>'
        : '<img src="' + esc(url) + '" alt="">';
    } catch (e) {
      m.querySelector('.modal-b').innerHTML = '<div class="empty"><b>مش قادر أفتح الفاتورة</b></div>';
      console.error(e);
    }
  }

  async function loadAdmin() {
    state.admin.loading = true;
    renderAdmin();
    var since = null;
    if (state.admin.period === 'today') {
      var d = new Date(); d.setHours(0, 0, 0, 0); since = d.toISOString();
    } else if (state.admin.period === 'week') {
      var w = new Date(Date.now() - 7 * 864e5); since = w.toISOString();
    }
    var q = '/rest/v1/invoices?select=id,created_at,file_path,file_name,note,status,branch_id,branches(id,name),items(id,barcode,qty,price,received)&order=created_at.desc&limit=300';
    if (since) q += '&created_at=gte.' + encodeURIComponent(since);
    try {
      var rows = await api(q);
      state.admin.invoices = rows || [];
      state.admin.loading = false;
      renderAdmin();
    } catch (e) {
      state.admin.loading = false;
      renderAdmin();
      toast('مش قادر أجيب الفواتير', true);
      console.error(e);
    }
  }

  async function openBranches() {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="modal-in"><div class="modal-h"><b style="font-size:13.5px">لينكات الفروع</b>' +
      '<button class="btn btn-sm btn-ghost" id="mx" style="margin-inline-start:auto">إغلاق</button></div>' +
      '<div class="modal-b"><div class="skel" style="height:160px"></div></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    m.querySelector('#mx').addEventListener('click', function () { m.remove(); });
    try {
      var rows = await api('/rest/v1/branches?select=name,token,sort&order=sort.asc');
      var base = location.origin + location.pathname;
      var html = (rows || []).map(function (b) {
        var link = base + '?b=' + b.token;
        return '<div class="line" style="border-top:1px solid var(--line-2)">' +
          '<span class="bc" style="font-weight:700">' + esc(b.name) + '</span>' +
          '<button class="btn btn-sm btn-ghost" data-copy="' + esc(link) + '" style="margin-inline-start:auto">نسخ اللينك</button>' +
        '</div>';
      }).join('');
      m.querySelector('.modal-b').innerHTML = html || '<div class="empty"><b>مفيش فروع</b></div>';
      Array.prototype.forEach.call(m.querySelectorAll('[data-copy]'), function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-copy');
          if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { toast('اتنسخ اللينك'); });
          else { window.prompt('اللينك', v); }
        });
      });
    } catch (e) {
      m.querySelector('.modal-b').innerHTML = '<div class="empty"><b>مش قادر أجيب الفروع</b></div>';
      console.error(e);
    }
  }

  function exportCsv() {
    var inv = adminFilters(state.admin.invoices);
    var rows = [['التاريخ', 'الوقت', 'الفرع', 'الباركود', 'الكمية', 'السعر', 'الإجمالي', 'وصل', 'الحالة', 'ملاحظة']];
    inv.forEach(function (v) {
      (v.items || []).forEach(function (it) {
        rows.push([
          dayOf(v.created_at), timeOf(v.created_at), (v.branches ? v.branches.name : ''),
          it.barcode || '', it.qty, it.price, num(it.qty) * num(it.price),
          it.received === false ? 'مش مستلم' : 'وصل',
          (STATUS[v.status] || STATUS['new']).label,
          v.note || ''
        ]);
      });
    });
    var csv = rows.map(function (r) {
      return r.map(function (c) { var s = String(c == null ? '' : c); return '"' + s.replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'فواتير-صناع-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('تم تنزيل الملف');
  }

  /* ================= router ================= */
  function tokenFromUrl() {
    var p = new URLSearchParams(location.search);
    var t = p.get('b') || p.get('branch');
    if (t) { store('fs.token', t); return t; }
    return store('fs.token');
  }

  function route() {
    var hash = (location.hash || '').replace(/^#\/?/, '');
    if (hash.indexOf('admin') === 0) {
      var s = session();
      if (!s) { renderLogin(); return; }
      adminShell();
      loadAdmin();
      return;
    }
    var t = tokenFromUrl();
    if (!t) {
      app.innerHTML = headerHTML('فواتير صناع', '') +
        '<main><div class="wrap"><div class="empty" style="padding-top:70px"><div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg></div><b>افتح لينك الفرع</b>' +
        '<span class="small">كل فرع له لينكه الخاص</span></div></div></main>';
      return;
    }
    state.token = t;
    state.loading = true;
    branchShell();
    loadToday();
  }

  window.addEventListener('hashchange', route);
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  route();
})();
