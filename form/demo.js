/* نسخة المعاينة: بيانات تجريبية في المتصفح، مفيش أي اتصال بسيرفر */
(function () {
  'use strict';
  var now = Date.now();
  function iso(min) { return new Date(now - min * 60000).toISOString(); }

  var NAMES = [['المهندسين','e5tq3ax5z'],['الرحاب','razzrfj5k'],['معادي 1','suhzkpfcj'],['معادي 2','89f7r9eu8'],
    ['المرغني 1','xgqda2kw2'],['المرغني 2','4hr444w2p'],['مكرم 1','ude97tx86'],['مكرم 2','mdhagdcjj'],
    ['الزهور 1','uwtdm3972'],['الزهور 2','7e4n86265'],['تيوليب التجمع','eqgmnu7ar'],['تيوليب الزهراء','q9dp2rjqs'],
    ['المقطم','j4qt4wuec'],['وادي دجلة','7t22x79a2'],['دار الدفاع','jndj9rkrw'],['اسكندرية','rcjbjr2xk']];
  var BRANCHES = NAMES.map(function (x, i) { return { name: x[0], token: x[1], sort: i + 1 }; });

  var inv1 = { id: 'i1', created_at: iso(140), status: 'matched', file_path: 'demo/a.svg', file_name: 'فاتورة المورد.jpg', note: '',
    items: [{ id: 'it1', barcode: '6221031400201', qty: 24, price: 37.5, received: true },
            { id: 'it2', barcode: '6221031900114', qty: 6, price: 112, received: false }] };
  var inv2 = { id: 'i2', created_at: iso(70), status: 'new', file_path: 'demo/b.svg', file_name: 'فاتورة ٢.jpg', note: '',
    items: [{ id: 'it3', barcode: '6223000701015', qty: 12, price: 58, received: true }] };
  var inv3 = { id: 'i3', created_at: iso(210), status: 'sent', file_path: 'demo/c.svg', file_name: 'فاتورة أمس.jpg', note: '',
    items: [{ id: 'it4', barcode: '6223001234567', qty: 48, price: 12.25, received: true }] };

  var branchState = { branch: { id: 'b2', name: 'الرحاب' }, invoices: [inv1, inv2] };
  var adminRows = [
    { id: 'i1', created_at: inv1.created_at, status: inv1.status, file_path: inv1.file_path, file_name: inv1.file_name, note: '', branch_id: 'b2', branches: { id: 'b2', name: 'الرحاب' }, items: inv1.items },
    { id: 'i2', created_at: inv2.created_at, status: inv2.status, file_path: inv2.file_path, file_name: inv2.file_name, note: '', branch_id: 'b2', branches: { id: 'b2', name: 'الرحاب' }, items: inv2.items },
    { id: 'i3', created_at: inv3.created_at, status: inv3.status, file_path: inv3.file_path, file_name: inv3.file_name, note: '', branch_id: 'b1', branches: { id: 'b1', name: 'المهندسين' }, items: inv3.items }
  ];

  function res(body, status) {
    return Promise.resolve(new Response(body === null ? 'null' : (typeof body === 'string' ? body : JSON.stringify(body)), {
      status: status || 200, headers: { 'Content-Type': 'application/json' }
    }));
  }

  window.fetch = function (url, opts) {
    var u = String(url), m = (opts && opts.method) || 'GET';
    if (u.indexOf('rpc/branch_state') >= 0) return res(branchState);
    if (u.indexOf('rpc/branch_submit') >= 0) return res('11111111-1111-1111-1111-111111111111');
    if (u.indexOf('/auth/v1/token') >= 0) return res({ access_token: 'demo', refresh_token: 'demo', expires_in: 86400 });
    if (u.indexOf('object/sign/') >= 0) return res({ signedURL: 'demo-invoice.svg' });
    if (u.indexOf('object/invoices/') >= 0) return res({ Key: 'demo' });
    if (u.indexOf('/rest/v1/branches') >= 0) return res(BRANCHES);
    if (u.indexOf('/rest/v1/invoices') >= 0) return m === 'GET' ? res(adminRows) : res(null);
    if (u.indexOf('/rest/v1/items') >= 0) return res(null);
    return res(null);
  };

  try {
    if (!localStorage.getItem('fs.session')) {
      localStorage.setItem('fs.session', JSON.stringify({ access_token: 'demo', refresh_token: 'demo', expires_at: Date.now() + 86400000, email: 'admin@fatoora' }));
    }
  } catch (e) {}
})();
