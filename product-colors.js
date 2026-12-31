// (sql/091) «🎨 ألوان المنتج» — مشترك بين البرنامج وصفحة التصنيع (build-portal بينسخه جنبها باسم product-colors.js).
// التركيبة الأساسية زي ما هي (طن أو 100 كيلو بالظبط)، وكل كود لون ليه أكاسيده (فوق الكمية) وبدل الرملة. الكميات بنفس أساس التركيبة.

// نفس _code_key في السيرفر: من غير مسافات ولا فرق حروف كبيرة وصغيرة ولا أرقام عربي
const colorKey = code => String(code ?? '').replace(/\s+/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).toLowerCase();
const colorOf = (colors, code) => { const k = colorKey(code); return (k && (colors || []).find(c => c.active !== false && colorKey(c.code) === k)) || null; };
// كود اللون زي ما هو متسجل (y310 ← Y 310) — والكود اللي مش متسجل زي ما اتكتب
const colorCode = (colors, code) => { const c = colorOf(colors, code); return c ? c.code : String(code || '').trim(); };
const colorOptions = colors => (colors || []).filter(c => c.active !== false).map(c => `<option value="${esc(c.code)}">${c.note ? esc(c.note) : ''}</option>`).join('');
// ليه الباتش ميتعملش باللون ده (نفس فحص create_batch_ex) — أو null
function colorProblem(p, code) {
  const c = colorOf(p.colors, code), t = String(code || '').trim();
  if (p.colors_required && !c) return t ? `الكود «${t}» مش متسجل في ألوان «${p.name}» — سجّله من «🎨 الألوان» الأول` : `اكتب كود اللون — «${p.name}» كل لون فيه ليه أكاسيده`;
  if (p.colors_required && !c.parts_set) return `الكود «${c.code}» لسه أكاسيده متكتبتش — اكتبها من «🎨 الألوان» الأول`;
  const gone = c && (c.swaps || []).find(s => !p.lines.some(l => l.material === s.from));
  return gone ? `اللون «${c.code}» بيبدّل «${gone.from}» وهي مبقتش في التركيبة — راجع اللون` : null;
}
// سطور التركيبة بعد بدل اللون (البديل الموجود أصلًا بيتجمع في سطر واحد — زي _color_formula)
function colorFormula(lines, c) {
  if (!c || !(c.swaps || []).length) return lines;
  const out = [];
  for (const l of lines) {
    const s = c.swaps.find(x => x.from === l.material), name = s ? s.to : l.material, had = out.find(x => x.material === name);
    if (had) { had.qty_per_ton = scaledToString(parseScaled(String(had.qty_per_ton), 3) + parseScaled(String(l.qty_per_ton), 3), 3); had.note = [had.note, l.note].filter(Boolean).join(' — '); }
    else out.push({ ...l, material: name, swapped: s ? s.from : null });
  }
  return out.map((l, i) => ({ ...l, line_no: i + 1 }));
}
// أكاسيد اللون لكمية تركيبة بالجرام ← [{material, g, kg, note}] (زي _color_g)
const colorParts = (c, fg) => ((c && c.parts) || []).map(x => { const g = (parseScaled(String(x.qty_per_ton), 3) * fg + 500000n) / 1000000n, v = g > 0n ? g : 1n; return { material: x.material, note: x.note, g: v, kg: scaledToString(v, 3) }; });
const colorPartsText = (c, B) => (c.parts || []).map(x => `${x.material} ${qtyInBasisText(x.qty_per_ton, B)}`).join(' + ');
const colorSwapsText = c => (c.swaps || []).map(s => `${s.to} بدل ${s.from}`).join('، ');
// في أمر التصنيع: سطر تحت الكود (اللون وأكاسيده، أو إنه مش متسجل)
function colorHintHtml(p, code) {
  const c = colorOf(p.colors, code), bad = colorProblem(p, code);
  if (bad) return `<div class="notice warn">🎨 ${esc(bad)}</div>`;
  if (!c) return '';
  const B = fBasis(p), t = [colorPartsText(c, B), colorSwapsText(c)].filter(Boolean).join(' — ');
  return `<div class="notice">🎨 اللون <b>${esc(c.code)}</b>: ${t ? esc(t) + (c.parts.length ? ` <span class="muted">(${esc(basisLabel(B))}، فوق الكمية)</span>` : '') : 'من غير أكاسيد'}</div>`;
}
const colorRowsHtml = (rows, code, extra = () => '') => rows.map(r => `<tr><td>🎨</td><td>${esc(r.material)}${extra(r)}</td><td class="num">—</td><td class="num"><b>${esc(qtyText(r.kg))}</b></td><td class="muted">لون ${esc(code)} — فوق الكمية${r.note ? ' — ' + esc(r.note) : ''}</td></tr>`).join('');

// ---------- «🎨 الألوان» بتاعة منتج. io: { edit, materials: [أسماء], load() ← الألوان دلوقتي, save(color), active(id, on), required(on), done() }
//   (save/active/required بيرموا الغلط بسببه)
function productColorsBox(p, io) {
  const B = fBasis(p);
  const m = openModal({
    title: '🎨 ألوان «' + p.name + '»', small: 'التركيبة الأساسية زي ما هي — وكل لون أكاسيده فوقها', wide: true, onClose: () => io.done && io.done(),
    body: `<div class="tools" style="flex-wrap:wrap;margin-bottom:10px"><input type="search" id="pcQ" placeholder="بحث بالكود أو الأكسيد" style="width:220px">
        ${io.edit ? '<button type="button" class="primary" id="pcNew">+ لون جديد</button>' : ''}</div>
      ${io.edit ? `<label class="check"><input type="checkbox" id="pcReq"${p.colors_required ? ' checked' : ''}> كل كود لازم يبقى متسجل هنا (كود مش متسجل: أمر التصنيع بيقف، والبيع بيروح لمدير الحسابات)</label>` : ''}
      <div class="table-wrap" id="pcList" style="margin-top:10px"></div>`,
  });
  const b = m.el;
  const paint = () => {
    const q = $('#pcQ', b).value.trim().toLowerCase(), all = p.colors || [];
    const list = all.filter(c => !q || colorKey(c.code).includes(colorKey(q)) || [c.note, ...(c.parts || []).map(x => x.material)].some(v => String(v || '').toLowerCase().includes(q)));
    $('#pcList', b).innerHTML = list.length ? `<table><thead><tr><th>الكود</th><th>الأكاسيد (${esc(basisLabel(B))})</th><th>بدل في التركيبة</th><th>الحالة</th>${io.edit ? '<th></th>' : ''}</tr></thead><tbody>
      ${list.map(c => `<tr><td><b>${esc(c.code)}</b>${c.note ? `<div class="muted" style="font-size:12px">${esc(c.note)}</div>` : ''}</td>
        <td>${(c.parts || []).length ? c.parts.map(x => `<div>${esc(x.material)} — <b>${esc(qtyInBasisText(x.qty_per_ton, B))}</b></div>`).join('') : c.parts_set ? '<span class="muted">من غير أكاسيد</span>' : '<span class="badge st-pending">⚠️ لسه متكتبتش</span>'}</td>
        <td>${(c.swaps || []).length ? c.swaps.map(s => `<div>${esc(s.to)} <span class="muted">بدل ${esc(s.from)}</span></div>`).join('') : '<span class="muted">—</span>'}</td>
        <td>${c.active === false ? '<span class="badge st-cancelled">متوقف</span>' : '<span class="badge st-paid">شغال</span>'}</td>
        ${io.edit ? `<td class="nowrap"><button type="button" class="secondary small" data-pc-ed="${c.id}">تعديل</button> <button type="button" class="${c.active === false ? 'secondary' : 'danger'} small" data-pc-act="${c.id}">${c.active === false ? '↩️ شغّله' : 'وقّف'}</button></td>` : ''}</tr>`).join('')}</tbody></table>`
      : `<div class="empty">${all.length ? 'مفيش لون بالبحث ده' : 'مفيش ألوان متسجلة لسه' + (io.edit ? ' — ابدأ بـ «+ لون جديد»' : '')}</div>`;
  };
  const reload = async () => { try { p.colors = await io.load(); } catch (_) {} if (b.isConnected) paint(); };
  paint();
  $('#pcQ', b).addEventListener('input', paint);
  if (!io.edit) return;
  $('#pcNew', b).addEventListener('click', () => colorForm(p, null, io, reload));
  $('#pcReq', b).addEventListener('change', async e => {
    const x = e.currentTarget, on = x.checked; x.disabled = true;
    try { await io.required(on); p.colors_required = on; x.defaultChecked = on; } catch (ex) { x.checked = !on; showError(null, ex); }
    x.disabled = false;
  });
  b.addEventListener('click', e => {
    const ed = e.target.closest('[data-pc-ed]'); if (ed) return colorForm(p, p.colors.find(c => Number(c.id) === +ed.dataset.pcEd), io, reload);
    const ac = e.target.closest('[data-pc-act]'); if (!ac) return;
    const c = p.colors.find(x => Number(x.id) === +ac.dataset.pcAct);
    busy(ac, async () => { try { await io.active(c.id, c.active === false); await reload(); } catch (ex) { showError(null, ex); } });
  });
}

function colorForm(p, c, io, saved) {
  const B = fBasis(p), sc = B === 100 ? 4 : 3, others = (p.colors || []).filter(x => (!c || x.id !== c.id) && ((x.parts || []).length || (x.swaps || []).length));
  const m = openModal({
    title: c ? 'تعديل اللون ' + c.code : 'لون جديد', small: p.name, wide: true,
    body: `<div class="form"><label>كود اللون<input id="cfCode" maxlength="60" dir="auto" value="${esc(c ? c.code : '')}"></label>
        <label>ملاحظة (اختياري)<input id="cfNote" maxlength="200" value="${esc((c && c.note) || '')}"></label>
        ${others.length ? `<label>انسخ أكاسيده من لون تاني<select id="cfCopy"><option value="">—</option>${others.map(x => `<option value="${x.id}">${esc(x.code)}</option>`).join('')}</select></label>` : ''}</div>
      <datalist id="cfMats">${io.materials.map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist>
      <h3>الأكاسيد <span class="muted" style="font-size:13px;font-weight:normal">— فوق ${B === 100 ? 'الـ100 كيلو' : 'الطن'}، مش من ضمن التركيبة</span></h3>
      <div class="table-wrap"><table class="lines-edit"><thead><tr><th class="col-mat" style="min-width:140px">الأكسيد</th><th class="col-qty">${esc(basisLabel(B))}</th><th style="min-width:100px">ملاحظات</th><th class="col-x"></th></tr></thead><tbody id="cfParts"></tbody></table></div>
      <button type="button" class="secondary small" id="cfAddPart" style="margin-top:8px">+ أكسيد</button>
      <h3>بدل خامة في التركيبة <span class="muted" style="font-size:13px;font-weight:normal">— زي رملة صفرا بدل البيضا، بنفس الكمية</span></h3>
      <div class="table-wrap"><table class="lines-edit"><thead><tr><th>شيل</th><th style="min-width:140px">وحط مكانها</th><th class="col-x"></th></tr></thead><tbody id="cfSwaps"></tbody></table></div>
      <button type="button" class="secondary small" id="cfAddSwap" style="margin-top:8px"${p.lines.length ? '' : ' disabled title="اكتب التركيبة الأول"'}>+ بدل</button>
      <div class="form-error hidden" id="cfErr"></div>
      <div class="modal-actions"><button type="button" class="primary" id="cfOk">حفظ اللون</button>${c ? '' : '<button type="button" class="secondary" id="cfMore">حفظ + لون تاني</button>'}<button type="button" class="secondary" id="cfBack">رجوع</button></div>`,
  });
  const b = m.el, parts = $('#cfParts', b), swaps = $('#cfSwaps', b), x = '<td><button type="button" class="danger small" data-del title="شيل">×</button></td>';
  const addPart = (v = {}) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><input data-f="material" list="cfMats" maxlength="80" value="${esc(v.material || '')}"></td><td><input data-f="qty" inputmode="decimal" dir="ltr" value="${esc(v.qty_per_ton != null ? qtyInBasis(v.qty_per_ton, B) : '')}"></td><td><input data-f="note" maxlength="200" value="${esc(v.note || '')}"></td>${x}`;
    parts.appendChild(tr); return tr;
  };
  const addSwap = (v = {}) => {
    const tr = document.createElement('tr'), names = p.lines.map(l => l.material);
    if (v.from && !names.includes(v.from)) names.push(v.from);
    tr.innerHTML = `<td><select data-f="from"><option value="">اختار من التركيبة</option>${names.map(nm => `<option value="${esc(nm)}"${nm === v.from ? ' selected' : ''}>${esc(nm)}</option>`).join('')}</select></td><td><input data-f="to" list="cfMats" maxlength="80" value="${esc(v.to || '')}"></td>${x}`;
    swaps.appendChild(tr); return tr;
  };
  const fill = v => { parts.innerHTML = ''; swaps.innerHTML = ''; ((v && v.parts && v.parts.length) ? v.parts : [{}]).forEach(r => addPart(r)); ((v && v.swaps) || []).forEach(r => addSwap(r)); };
  fill(c);
  b.addEventListener('click', e => { if (e.target.closest('[data-del]')) e.target.closest('tr').remove(); });
  $('#cfAddPart', b).addEventListener('click', () => $('[data-f=material]', addPart()).focus());
  $('#cfAddSwap', b).addEventListener('click', () => $('[data-f=from]', addSwap()).focus());
  if ($('#cfCopy', b)) $('#cfCopy', b).addEventListener('change', e => { const o = others.find(y => Number(y.id) === +e.target.value); if (o) fill(o); });
  $('#cfBack', b).addEventListener('click', () => m.close());
  const save = async (btn, more) => {
    const err = $('#cfErr', b); err.classList.add('hidden');
    const code = $('#cfCode', b).value.trim();
    const P = $$('tr', parts).map(tr => ({ material: $('[data-f=material]', tr).value.trim(), raw: normDigits($('[data-f=qty]', tr).value), note: $('[data-f=note]', tr).value.trim() })).filter(r => r.material || r.raw || r.note);
    const W = $$('tr', swaps).map(tr => ({ from: $('[data-f=from]', tr).value, to: $('[data-f=to]', tr).value.trim() })).filter(r => r.from || r.to);
    const bad = P.find(r => !(fQty(r.raw, sc) > 0n)), seen = P.map(r => r.material.replace(/\s+/g, ' ').toLowerCase());
    const problem = !colorKey(code) ? 'اكتب كود اللون' : P.some(r => !r.material) ? 'فيه سطر من غير اسم الأكسيد' : bad ? `كمية «${bad.material}» مش مظبوطة (رقم أكبر من صفر، لحد ${sc} أرقام بعد العلامة)`
      : seen.some((s, i) => seen.indexOf(s) !== i) ? 'فيه أكسيد مكتوب مرتين' : W.some(r => !r.from || !r.to) ? 'البدل: اختار الخامة اللي هتتشال واكتب اللي هتتحط مكانها' : null;
    if (problem) return showError(err, problem);
    await busy(btn, async () => {
      try {
        await io.save({ id: c ? c.id : null, product_id: p.id, code, note: $('#cfNote', b).value.trim() || null, parts: P.map(r => ({ material: r.material, qty_per_ton: scaledToString(fQty(r.raw, sc), 3), note: r.note || null })), swaps: W });
      } catch (ex) { return showError(err, ex); }
      m.close(); await saved();
      if (more) colorForm(p, null, io, saved);
    });
  };
  $('#cfOk', b).addEventListener('click', e => save(e.currentTarget, false));
  if ($('#cfMore', b)) $('#cfMore', b).addEventListener('click', e => save(e.currentTarget, true));
}
