// (sql/088) «🖨️ طلبات العملاء» للطباعة من غير أسعار: التصنيع بيطبع طلبات العميل مجمّعة في ورقة واحدة للمخزن عشان يحمّل العربية.
// مشترك بين البرنامج وصفحة التصنيع (build-portal بينقله) — الورقة نفسها: PL_SPEC.order في البرنامج، وorderSheetHtml في factory-batches.js.
const orderQty = l => l.price_unit === 'ton' ? Number(l.quantity_kg) : Number(l.package_count);
const orderLineKg = l => l.price_unit === 'ton' ? Number(l.quantity_kg) : Number(l.package_count) * Number(l.unit_weight_kg);
// سطور الطلب اللي هتتطبع: الباقي بعد اللي اتفوتر، ولو كله اتفوتر ← الطلب كله (العربية لسه بتتحمّل)
const orderPaperLeft = o => !o.open ? o.lines : o.lines.map(l => ({ ...l, ...(l.left_kg == null && l.left_count == null ? {} : l.price_unit === 'ton' ? { quantity_kg: l.left_kg } : { package_count: l.left_count }) })).filter(l => orderQty(l) > 0.0005);
// طلب أو أكتر لنفس العميل ← الصنف المتكرر سطر واحد بمجموعه وأرقام طلباته (وعملاء الفرع كل واحد لوحده)
function orderPaperLines(orders) {
  const rows = new Map();
  orders.slice().sort((a, b) => Number(a.id) - Number(b.id)).forEach(o => orderPaperLeft(o).forEach(l => {
    const k = [l.description, l.code || '', l.pebble || '', l.price_unit, String(l.package_type || '').trim(), Number(l.unit_weight_kg || 0), o.end_customer || ''].join('|').toLowerCase();
    const r = rows.get(k);
    if (!r) return rows.set(k, { ...l, orders: [o.number], cust: o.end_customer || '' });
    if (l.price_unit === 'ton') r.quantity_kg = Math.round((Number(r.quantity_kg) + Number(l.quantity_kg)) * 1000) / 1000; else r.package_count = Number(r.package_count) + Number(l.package_count);
    if (!r.orders.includes(o.number)) r.orders.push(o.number);
  }));
  return [...rows.values()].map((r, i) => ({ ...r, line_no: i + 1 }));
}
// (طلبات فرع لكذا عميل ← عمود «العميل». عميل واحد ← اسمه فوق بس)
const orderPaperManyCust = lines => new Set(lines.map(l => l.cust || '')).size > 1;

// الاختيار: الطلبات تحت اسم كل عميل، وبيتعلّم على اللي هيتحمّل
function ordersPrintForm(orders, onPrint) {
  let show = orders.some(o => o.open) || !orders.length ? 'open' : 'done';
  const off = new Set();                                                     // (كله متعلّم من الأول)
  const m = openModal({
    title: '🖨️ طلبات العملاء للطباعة', small: 'ورقة من غير أسعار للمخزن', wide: true, keep: false,
    body: `<div class="tools list-filters"><input type="search" data-q placeholder="بحث بالعميل أو رقم الطلب" style="width:240px">
        <span class="chips" data-kind><button type="button" class="chip" data-s="open"></button><button type="button" class="chip" data-s="done"></button></span></div><div data-list></div>`,
  });
  const b = m.el, q = $('[data-q]', b), list = $('[data-list]', b);
  const paint = () => {
    for (const c of $$('[data-s]', b)) {
      c.classList.toggle('active', c.dataset.s === show);
      c.textContent = `${c.dataset.s === 'open' ? 'لسه متسلّمش' : 'اتفوتر كله قريب'} (${orders.filter(o => o.open === (c.dataset.s === 'open')).length})`;
    }
    const key = arKey(q.value), rows = orders.filter(o => o.open === (show === 'open') && (!key || arKey([o.customer, o.end_customer, o.number].join(' ')).includes(key)));
    const byCust = new Map(); rows.forEach(o => { if (!byCust.has(o.customer_id)) byCust.set(o.customer_id, []); byCust.get(o.customer_id).push(o); });
    list.innerHTML = [...byCust].map(([cid, os]) => { const n = os.filter(o => !off.has(o.id)).length; return `<div class="order-box" style="margin-bottom:12px"><div class="panel-head" style="margin-bottom:6px"><h3 style="margin:0">${esc(os[0].customer)}</h3>
          <button type="button" class="primary small" data-print="${cid}"${n ? '' : ' disabled'}>🖨️ ${n > 1 ? `اطبع ${n} طلبات مجمّعة` : 'اطبع الطلب'}</button></div>
        <div class="table-wrap"><table><thead><tr><th class="col-x"></th><th>الطلب</th><th>الأصناف</th></tr></thead><tbody>
        ${os.map(o => `<tr><td><input type="checkbox" data-o="${o.id}"${off.has(o.id) ? '' : ' checked'} aria-label="الطلب ${esc(o.number)}"></td>
          <td class="nowrap"><b>${esc(o.number)}</b><div class="muted" style="font-size:12px">${esc(fmtDate(o.at))}</div>${o.end_customer ? `<div style="font-size:12px;white-space:normal">لـ ${esc(o.end_customer)}</div>` : ''}${o.status === 'pending' ? '<span class="badge st-pending">مستني موافقة المدير</span>' : o.partial ? '<span class="badge st-approved">الباقي منه</span>' : ''}</td>
          <td>${orderPaperLeft(o).map(l => `<div>${esc(l.description + (l.code ? ' — ' + l.code : '') + pebbleTag(l.pebble))} — <b>${esc(lineQtyText(l))}</b></div>`).join('')}${o.note ? `<div class="muted" style="font-size:12px">${esc(o.note)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`; }).join('')
      || `<div class="empty">${key ? 'مفيش نتايج' : 'مفيش طلبات هنا'}</div>`;
  };
  q.addEventListener('input', debounce(paint, 150));
  b.addEventListener('change', e => { const c = e.target.closest('[data-o]'); if (!c) return; if (c.checked) off.delete(+c.dataset.o); else off.add(+c.dataset.o); paint(); });
  b.addEventListener('click', e => {
    const s = e.target.closest('[data-s]'); if (s) { show = s.dataset.s; return paint(); }
    const p = e.target.closest('[data-print]'); if (!p) return;
    const key = arKey(q.value);
    onPrint(orders.filter(o => o.customer_id === +p.dataset.print && o.open === (show === 'open') && !off.has(o.id) && (!key || arKey([o.customer, o.end_customer, o.number].join(' ')).includes(key))));
  });
  paint();
}
