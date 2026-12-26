// صفحة التصنيع — 🏬 المخزن: الكميات (من غير أسعار) وموزعة على أنهي مخزن، «🔄 تحويل بين المخازن» (sql/071)، وفحص مرتجعات «مواصفات فنية».
// (نفس فورمات دفتر اميك — والعملية بتتسجل في الإدارة باسم موظف التصنيع. المخازن الجديدة بتتعمل من البرنامج)
const storesOf = () => (S() && S().stores && S().stores.length ? S().stores : [{ key: 'factory', name: 'مخزن المصنع' }]);
const storeName = k => (storesOf().find(s => s.key === (k || 'factory')) || { name: k }).name;
const storeOptions = sel => { const list = storesOf(), k = list.some(s => s.key === sel) ? sel : 'factory';
  return list.map(s => `<option value="${esc(s.key)}"${s.key === k ? ' selected' : ''}>${esc(s.name)}</option>`).join(''); };
const qtyIn = (r, k) => (r.stores ? Number(r.stores[k || 'factory'] || 0) : Number(r.qty));
const unitQty = (isMat, q) => isMat ? qtyText(q) + ' كجم' : qtyText(q) + ' قطعة';
const lineQty = (l, q) => unitQty(l.unit === 'kg', q);
const transferOf = id => S().transfers.find(t => Number(t.id) === Number(id)) || null;
const isLowF = r => r.active && r.min != null && Number(r.qty) < Number(r.min);
// المرتجع: الكمية زي ما اترجعت (طن أو عبوات)
const retQtyText = l => l.unit === 'ton' ? `${qtyText(Number(l.kg) / 1000)} طن` : `${qtyText(l.count)} ${l.type} × ${qtyText(l.weight)} كجم`;

const STORE_TABS = [['materials', 'الخامات'], ['packaging', 'مستلزمات التعبئة'], ['leftovers', '♻️ الرواكد'], ['transfers', '🔄 التحويلات'], ['returns', '🔬 مرتجعات للفحص']];
Tabs.store = (el, params) => {
  const st = S(), many = storesOf().length > 1, tabs = STORE_TABS.filter(x => x[0] !== 'transfers' || many || st.transfers.length), tab = tabs.some(x => x[0] === params.tab) ? params.tab : 'materials';
  const count = { returns: st.returns.length,
    materials: st.materials.filter(isLowF).length, packaging: st.packaging.filter(isLowF).length };
  el.innerHTML = `<div class="panel"><div class="panel-head"><h2>🏬 المخزن</h2>
      <div class="tools">${tab === 'materials' || tab === 'packaging' ? `<input type="search" id="stSearch" placeholder="بحث بالاسم" style="width:220px" value="${esc(params.q || '')}">` : ''}
        ${many ? '<button type="button" class="primary" data-act="transfer">🔄 تحويل بين المخازن</button>' : ''}</div></div>
      <div class="chips" id="stChips">${tabs.map(([k, l]) => `<button type="button" class="chip${k === tab ? ' active' : ''}" data-stab="${k}">${esc(l)}${count[k] ? ` <span class="nav-count">${count[k]}</span>` : ''}</button>`).join('')}</div>
      <div id="stBody" style="margin-top:12px"></div></div>`;
  const body = $('#stBody', el);
  if (tab === 'materials' || tab === 'packaging') {
    const isMat = tab === 'materials';
    const paint = () => {
      const q = normDigits(($('#stSearch', el) || {}).value || '').toLowerCase();
      const list = (isMat ? st.materials : st.packaging).filter(r => (r.active || Number(r.qty)) && (!q || String(r.name).toLowerCase().includes(q)))
        .sort((a, b) => (isLowF(b) ? 1 : 0) - (isLowF(a) ? 1 : 0));
      body.innerHTML = list.length ? `<div class="table-wrap"><table><thead><tr><th>${isMat ? 'الخامة' : 'الصنف'}</th>${isMat ? '' : '<th>النوع</th>'}<th class="num">الرصيد</th>${many ? '<th>موزع على</th>' : ''}<th class="num">حد التنبيه</th></tr></thead><tbody>
        ${list.map(r => `<tr><td><b>${esc(r.name)}</b>${r.active ? '' : ` <span class="badge st-cancelled">${isMat ? 'متوقفة' : 'متوقف'}</span>`}${isLowF(r) ? ' <span class="badge st-rejected">قربت تخلص</span>' : ''}</td>
          ${isMat ? '' : `<td>${r.role === 'inner' ? 'مستلزم داخلي' : 'عبوة'}</td>`}
          <td class="num"><b class="${Number(r.qty) < 0 ? 'out' : ''}">${esc(unitQty(isMat, r.qty))}</b></td>
          ${many ? `<td>${storesOf().filter(s => qtyIn(r, s.key)).map(s => `<div class="nowrap" style="font-size:13px">${esc(s.name)}: <b>${esc(unitQty(isMat, qtyIn(r, s.key)))}</b></div>`).join('') || '<span class="muted">—</span>'}</td>` : ''}
          <td class="num">${r.min != null ? esc(unitQty(isMat, r.min)) : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div>
        <div class="muted" style="font-size:12px;margin-top:8px">المشتريات بتدخل مخزن المصنع، والخامات بتتسحب من مخزن الباتش لما يتعلّم «تم التنفيذ».</div>`
        : '<div class="empty">مفيش أصناف هنا</div>';
    };
    paint();
    $('#stSearch', el).addEventListener('input', () => { F.params = { ...params, q: $('#stSearch', el).value }; paint(); });
  } else if (tab === 'leftovers') {
    const list = st.leftovers;
    body.innerHTML = `<div class="notice">الرواكد بتتسجل عند «تم التنفيذ» («فيه زيادة؟ كام كيلو») أو من فحص المرتجعات (اللي اتصلّح)، وبتتستخدم في أي باتش جديد من «♻️ رواكد داخلة في الباتش».</div>
      ${list.length ? `<div class="table-wrap"><table><thead><tr><th>الرواكد</th><th class="num">الرصيد</th><th class="num">محجوز لباتشات</th><th class="num">متاح</th><th>اتسجلت</th></tr></thead><tbody>
        ${list.map(r => `<tr><td><b>${esc(r.name || r.product_name)}</b>${r.kind === 'return' ? ' <span class="badge st-approved">من مرتجع</span>' : ''}</td>
          <td class="num"><b>${esc(kgText(r.balance))}</b></td><td class="num">${Number(r.planned) ? esc(kgText(r.planned)) : '<span class="muted">—</span>'}</td>
          <td class="num">${esc(kgText(Math.max(0, Number(r.balance) - Number(r.planned))))}</td>
          <td class="nowrap">${esc(fmtDate(r.created_at))}${r.note ? `<div class="muted" style="font-size:12px">${esc(r.note)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">مفيش رواكد في مخزن المصنع</div>'}`;
  } else if (tab === 'transfers') {
    const pend = pendingOf('stock_transfer'), list = st.transfers.filter(t => t.status === 'received');
    const what = t => t.lines.slice(0, 3).map(l => `${l.name} ${lineQty(l, transferQtyOf(l))}`).join('، ') + (t.lines.length > 3 ? ` +${t.lines.length - 3}` : '');
    body.innerHTML = `${pend.length ? `<div class="notice warn">⏳ اتبعت ولسه الإدارة مسجّلتهوش: ${pend.map(opLabel).join('، ')}</div>` : ''}
      ${list.length ? `<div class="table-wrap"><table><thead><tr><th>رقم</th><th>من ← إلى</th><th>الأصناف</th><th>عمله</th><th>التاريخ</th></tr></thead><tbody>
        ${list.map(t => `<tr class="row-click" data-tr="${t.id}"><td class="nowrap"><b>${esc(t.number)}</b></td><td class="nowrap">${esc(t.from_name)} ← ${esc(t.to_name)}</td><td>${esc(what(t))}</td>
          <td class="nowrap">${esc(t.done_by || '')}</td><td class="nowrap">${esc(fmtDateTime(t.received_at || t.issued_at))}</td></tr>`).join('')}</tbody></table></div>
        <div class="muted" style="font-size:12px;margin-top:8px">هنا آخر 14 يوم بس — الأقدم في البرنامج عند الإدارة.</div>` : '<div class="empty">مفيش تحويلات في آخر 14 يوم</div>'}`;
  } else {
    const list = [...st.returns].reverse(), pend = pendingOf('return_inspect');   // (0.55.0) الأحدث فوق
    body.innerHTML = `${pend.length ? `<div class="notice warn">⏳ اتبعت ولسه الإدارة مسجّلتهوش: ${pend.map(opLabel).join('، ')}</div>` : ''}
      ${list.length ? `<div class="notice">${list.length} مرتجع «مواصفات فنية» اتوافق عليه ومستني الفحص. افحص البضاعة ودوس «🔬 افحص»: كل صنف اتصلّح (بيدخل الرواكد) ولا تالف.</div>
      <div class="table-wrap"><table><thead><tr><th>المرتجع</th><th>الأصناف</th><th></th></tr></thead><tbody>
        ${list.map(r => `<tr><td><b>${esc(r.number)}</b> — ${esc(r.customer_name)}<div class="muted" style="font-size:12px">فاتورة ${esc(r.invoice_number)} — اتوافق ${esc(timeAgo(r.decided_at))}</div></td>
          <td>${(r.lines || []).map(l => `${esc(l.item)}${l.code ? ` <span class="muted">(${esc(l.code)})</span>` : ''} — ${esc(retQtyText(l))}${l.batch ? ` — <span class="batch-no">${esc(l.batch)}</span>` : ''}`).join('<br>')}
            <div class="muted" style="font-size:12px">السبب: ${esc(r.reason)}</div></td>
          <td class="nowrap"><button type="button" class="good small" data-insp="${r.id}">🔬 افحص</button></td></tr>`).join('')}</tbody></table></div>`
      : '<div class="empty">✓ مفيش مرتجعات مستنية الفحص</div>'}`;
  }
  el.addEventListener('click', e => {
    const c = e.target.closest('[data-stab]'); if (c) return go('store', { tab: c.dataset.stab });
    if (e.target.closest('[data-act=transfer]')) return transferForm();
    const tr = e.target.closest('tr[data-tr]'); if (tr) return showTransfer(+tr.dataset.tr);
    const ins = e.target.closest('[data-insp]'); if (ins) { const r = st.returns.find(x => Number(x.id) === +ins.dataset.insp); return r && inspectReturnForm(r); }
  });
};

// ---------- إذن التحويل (خطوة واحدة: بيخرج من مخزن ويدخل التاني)
const transferQtyOf = l => l.received != null ? l.received : l.requested;
function transferLinesHtml(t) {
  return `<table><thead><tr><th>#</th><th>الصنف</th><th class="num">الكمية</th></tr></thead><tbody>
    ${t.lines.map(l => `<tr><td>${l.line_no}</td><td>${esc(l.name)}</td><td class="num"><b>${esc(lineQty(l, transferQtyOf(l)))}</b></td></tr>`).join('')}</tbody></table>`;
}
function transferSheetHtml(t) {
  return `<div class="sheet">
    <div class="sheet-head"><div><div class="sheet-title">إذن تحويل</div><div class="sheet-sub">من ${esc(t.from_name)} إلى ${esc(t.to_name)}</div></div>
      <div class="sheet-no"><small>رقم الإذن</small><b>${esc(t.number)}</b></div></div>
    <div class="sheet-info">
      <div><small>التاريخ</small><b>${esc(fmtDateTime(t.received_at || t.issued_at))}</b></div>
      <div><small>عمله</small><b>${esc(t.done_by || '—')}</b></div>
      <div><small>ملاحظة</small><b>${esc(t.note || '—')}</b></div>
    </div>
    ${transferLinesHtml(t).replace('<table>', '<table class="report-table">')}
    <div class="sheet-sign"><div>${esc(t.from_name)}<span></span></div><div>اللي نقل<span></span></div><div>${esc(t.to_name)}<span></span></div></div>
    <div class="sheet-foot">اتطبع ${esc(fmtDateTime(new Date().toISOString()))} — ${esc(S().actor)}</div></div>`;
}
function showTransfer(id) {
  const t = transferOf(id); if (!t) return;
  const m = openModal({
    title: 'إذن تحويل ' + t.number, small: `من ${t.from_name} إلى ${t.to_name}`, wide: true,
    body: `<div class="table-wrap">${transferLinesHtml(t)}</div>
      <div class="muted" style="margin-top:8px">🔄 ${esc(t.done_by || '')} — ${esc(fmtDateTime(t.received_at || t.issued_at))}${t.note ? ` — ${esc(t.note)}` : ''}</div>
      <div class="modal-actions"><button type="button" class="secondary" data-act="print">🖨️ طباعة</button></div>`,
  });
  $('[data-act=print]', m.el).addEventListener('click', () => printHtml(transferSheetHtml(t)));
}

// 🔄 تحويل بين المخازن (from ← to المختارين الأول)
function transferForm(from = 'factory', to = null) {
  const st = S(), list = storesOf();
  if (list.length < 2) return;
  if (!to || to === from) to = list.find(s => s.key !== from).key;
  const items = st.materials.map(r => ({ ...r, key: 'm:' + r.id, mat: true })).concat(st.packaging.map(r => ({ ...r, key: 'p:' + r.id, mat: false })));
  const m = openModal({
    title: '🔄 تحويل بين المخازن', wide: true,
    body: `<div class="form"><label>من<select id="tfFrom">${storeOptions(from)}</select></label><label>إلى<select id="tfTo">${storeOptions(to)}</select></label></div>
      <div class="table-wrap" style="margin-top:12px"><table class="lines-edit"><thead><tr><th>الصنف</th><th class="col-qty">الكمية</th><th class="num" id="tfHFrom"></th><th class="num" id="tfHTo"></th><th class="col-x"></th></tr></thead><tbody id="tfRows"></tbody></table></div>
      <button type="button" class="secondary small" id="tfAdd" style="margin-top:8px">+ صنف</button>
      <label style="margin-top:12px">ملاحظة (اختياري)<input id="tfNote" maxlength="300" placeholder="مثلًا: لباتشات الأسبوع"></label>
      <div class="form-error hidden" id="tfErr"></div>
      <div class="modal-actions"><button type="button" class="primary" id="tfOk">🔄 حوّل</button><button type="button" class="secondary" id="tfBack">رجوع</button></div>`,
  });
  const b = m.el, tbody = $('#tfRows', b), A = () => $('#tfFrom', b).value, Z = () => $('#tfTo', b).value;
  const optsHtml = sel => { const g = (mat, l) => { const ls = items.filter(r => r.mat === mat && qtyIn(r, A()) > 0); return ls.length ? `<optgroup label="${l}">${ls.map(r => `<option value="${r.key}"${r.key === sel ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</optgroup>` : ''; };
    const o = g(true, 'الخامات (بالكيلو)') + g(false, 'مستلزمات التعبئة (بالقطعة)');
    return `<option value="">${o ? 'اختار الصنف' : 'المخزن ده فاضي'}</option>${o}`; };
  const itemOf = tr => items.find(r => r.key === $('[data-f=item]', tr).value) || null;
  const sync = tr => { const r = itemOf(tr);
    $('[data-a]', tr).textContent = r ? unitQty(r.mat, qtyIn(r, A())) : '—'; $('[data-z]', tr).textContent = r ? unitQty(r.mat, qtyIn(r, Z())) : '—';
    $('[data-f=qty]', tr).placeholder = r ? (r.mat ? 'كجم' : 'قطعة') : ''; };
  const add = () => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td style="min-width:150px"><select data-f="item" aria-label="الصنف">${optsHtml('')}</select></td><td><input data-f="qty" inputmode="decimal" dir="ltr" aria-label="الكمية"></td>
      <td class="num" data-a>—</td><td class="num" data-z>—</td><td><button type="button" class="danger small" data-del title="شيل">×</button></td>`;
    tbody.appendChild(tr); return tr;
  };
  const heads = () => { $('#tfHFrom', b).textContent = 'في ' + storeName(A()); $('#tfHTo', b).textContent = 'في ' + storeName(Z()); };
  const storeChanged = which => {
    if (A() === Z()) $(which === 'from' ? '#tfTo' : '#tfFrom', b).value = list.find(s => s.key !== A()).key;
    heads();
    $$('tr', tbody).forEach(tr => { const s = $('[data-f=item]', tr); s.innerHTML = optsHtml(s.value); sync(tr); });
  };
  $('#tfFrom', b).addEventListener('change', () => storeChanged('from')); $('#tfTo', b).addEventListener('change', () => storeChanged('to'));
  tbody.addEventListener('change', e => { const tr = e.target.closest('tr'); if (tr) sync(tr); });
  tbody.addEventListener('click', e => { if (!e.target.closest('[data-del]')) return; const tr = e.target.closest('tr');
    if ($$('tr', tbody).length > 1) tr.remove(); else { $('[data-f=item]', tr).value = ''; $('[data-f=qty]', tr).value = ''; sync(tr); } });
  $('#tfAdd', b).addEventListener('click', () => $('[data-f=item]', add()).focus());
  $('#tfBack', b).addEventListener('click', () => m.close());
  heads(); add();
  $('#tfOk', b).addEventListener('click', async e => {
    const btn = e.currentTarget, err = $('#tfErr', b); err.classList.add('hidden');
    const out = [], names = [], seen = new Set(); let problem = null;
    $$('tr', tbody).forEach((tr, i) => {
      if (problem) return;
      const r = itemOf(tr), raw = $('[data-f=qty]', tr).value.trim();
      if (!r && !raw) return;
      if (!r) { problem = `اختار الصنف في السطر رقم ${i + 1}`; return; }
      if (seen.has(r.key)) { problem = `«${r.name}» متكرر`; return; }
      seen.add(r.key);
      const sc = r.mat ? 3 : 0, q = parseScaled(raw, sc);
      if (q == null || q <= 0n) { problem = `كمية «${r.name}» مش مظبوطة${r.mat ? '' : ' (عدد صحيح)'}`; return; }
      if (Number(scaledToString(q, sc)) > qtyIn(r, A())) { problem = `رصيد «${r.name}» في ${storeName(A())} ${unitQty(r.mat, qtyIn(r, A()))} بس`; return; }
      out.push({ [r.mat ? 'material_id' : 'packaging_id']: r.id, qty: scaledToString(q, sc) });
      names.push(r.name);
    });
    if (!problem && !out.length) problem = 'اختار صنف واحد على الأقل';
    if (problem) return showError(err, problem);
    await busy(btn, async () => {
      const toName = storeName(Z());
      const r = await submitOp({ op: 'stock_transfer', from: A(), to: Z(), lines: out, note: $('#tfNote', b).value.trim() || null,
        label: `🔄 تحويل إلى ${toName} — ${names.slice(0, 3).join('، ')}${names.length > 3 ? ` +${names.length - 3}` : ''}` });
      if (r.state === 'failed') return showError(err, r.error);
      m.close(); afterSubmit(r, `✅ اتحوّل ${out.length} صنف إلى ${toName}`);
      if (F.tab === 'store') go('store', { tab: 'transfers' });
    });
  });
}

// ---------- 🔬 فحص مرتجع «مواصفات فنية»: كل صنف اتصلّح (بالكيلو اللي دخل الرواكد) ولا تالف — و«بيتشتري جاهز» سليم ولا تالف
function inspectReturnForm(r) {
  const condSel = l => l.goods
    ? `<option value="">اختار</option><option value="good">✓ سليم — يرجع المخزن</option><option value="damaged">✗ تالف</option>`
    : `<option value="">اختار</option><option value="repaired">♻️ اتصلّح — يدخل الرواكد</option><option value="damaged">✗ تالف</option>`;
  const m = openModal({
    title: '🔬 فحص المرتجع ' + r.number, small: `${r.customer_name || ''}${r.invoice_number ? ' — فاتورة ' + r.invoice_number : ''}`, wide: true,
    body: `<div class="notice">مرتجع «مواصفات فنية»: علّم كل صنف — <b>♻️ اتصلّح</b> واكتب الكيلوهات اللي اتصلّحت (بتدخل «♻️ الرواكد» في مخزن المصنع وتتستخدم في أي باتش)، أو <b>✗ تالف</b>.</div>
      <div class="muted" style="margin-bottom:8px">السبب: ${esc(r.reason || '')}</div>
      <div class="table-wrap"><table><thead><tr><th>الصنف</th><th>النتيجة</th></tr></thead><tbody>
        ${r.lines.map(l => `<tr data-ln="${l.line_no}" data-total="${esc(String(l.total_kg))}"><td><b>${esc(l.item)}</b>${l.code ? ` <span class="muted">(${esc(l.code)})</span>` : ''}
            <div class="muted" style="font-size:12px">${l.goods ? esc(retQtyText(l)) : l.unit === 'ton' ? esc(kgText(l.total_kg)) : `${esc(retQtyText(l))} = ${esc(qtyText(l.total_kg))} كجم`}${l.batch ? ` — باتش <span class="batch-no">${esc(l.batch)}</span>` : ''}</div></td>
          <td><select data-cond style="width:auto" aria-label="نتيجة فحص ${esc(l.item)}">${condSel(l)}</select>
            ${l.goods ? '' : `<label class="hidden" data-kg-box style="margin-top:6px">اتصلّح كام كيلو<input data-kg inputmode="decimal" dir="ltr" style="width:110px" value="${esc(String(Number(l.total_kg)))}"></label>`}</td></tr>`).join('')}</tbody></table></div>
      <label style="margin-top:10px">ملاحظة (اختياري)<input id="riNote" maxlength="300" placeholder="زي: اتظبط اللون بإضافة صبغة"></label>
      <div class="form-error hidden" id="riErr"></div>
      <div class="modal-actions"><button type="button" class="good" id="riOk">🔬 تأكيد الفحص</button><button type="button" class="secondary" id="riBack">رجوع</button></div>`,
  });
  const b = m.el;
  b.addEventListener('change', e => {
    const s = e.target.closest('[data-cond]'); if (!s) return;
    const box = $('[data-kg-box]', s.closest('tr')); if (box) box.classList.toggle('hidden', s.value !== 'repaired');
  });
  $('#riBack', b).addEventListener('click', () => m.close());
  $('#riOk', b).addEventListener('click', async e => {
    const btn = e.currentTarget, err = $('#riErr', b);
    const lines = [];
    for (const tr of $$('tr[data-ln]', b)) {
      const cond = $('[data-cond]', tr).value, name = $('td b', tr).textContent;
      if (!cond) return showError(err, `«${name}»: علّم ${$('[data-kg-box]', tr) ? 'اتصلّح ولا تالف' : 'سليم ولا تالف'}`);
      const line = { line_no: +tr.dataset.ln, condition: cond };
      if (cond === 'repaired') {
        const raw = normDigits($('[data-kg]', tr).value).trim(), g = parseScaled(raw, 3), total = parseScaled(String(tr.dataset.total), 3);
        if (g == null || g <= 0n) return showError(err, `«${name}»: اكتب الكيلوهات اللي اتصلّحت (لحد 3 أرقام بعد العلامة)`);
        if (total != null && g > total) return showError(err, `«${name}»: اللي اتصلّح أكتر من اللي رجع (${kgText(tr.dataset.total)})`);
        line.kg = scaledToString(g, 3);
      }
      lines.push(line);
    }
    const rep = lines.filter(l => l.condition === 'repaired'), bad = lines.filter(l => l.condition === 'damaged').length, ok = lines.filter(l => l.condition === 'good').length;
    const repKg = rep.reduce((s, l) => s + Number(l.kg), 0);
    if (!await confirmBox('تأكيد فحص المرتجع ' + r.number, `اتصلّح ${rep.length}${rep.length ? ` (${esc(kgText(repKg))} للرواكد)` : ''}${ok ? ` — سليم ${ok}` : ''} — تالف ${bad}`, { ok: 'تأكيد', cls: 'good' })) return;
    await busy(btn, async () => {
      const res = await submitOp({ op: 'return_inspect', return_id: String(r.id), lines, note: $('#riNote', b).value.trim() || null, label: `🔬 فحص المرتجع ${r.number}` });
      if (res.state === 'failed') return showError(err, res.error);
      m.close(); afterSubmit(res, rep.length ? '✅ اتفحص — اللي اتصلّح دخل الرواكد' : '✅ اتفحص');
    });
  });
}
