// عرض السعر PDF من موبايل المندوب (sql/085): الورقة بتترسم على canvas (الموبايل نفسه بيظبط الحروف العربي) بنفس ترتيب ورقة البرنامج
// وعلى خلفية عرض السعر المتسجلة على السيرفر (sql/086 — مفيش = ورقة بيضا باسم الشركة)، وكل صفحة صورة جوه ملف PDF من غير أي مكتبة.
const QuotePdf = (() => {
  const W = 1654, H = 2339, MM = W / 210;          // A4
  const FONT = 'Tahoma,"Segoe UI","Noto Sans Arabic","Geeza Pro",sans-serif', INK = '#14213d';
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('الخلفية متحملتش')); i.src = src; });

  // bg = { img, top, bottom, side } أو null. x = { company,  number, date, customer:{name,address,phone,tax,site}, seller:{name,address,tax,commercial}|null, lines:[{item,code,qty,price,per,sum}], totals:[[label,value,big]], notes:[نص], foot }
  function pages(x, bg) {
    const out = [], TOP = bg ? bg.top : 24, BOTTOM = bg ? bg.bottom : 18, SIDE = bg ? bg.side : 13;
    let g, y;
    const mm = v => v * MM, L = SIDE, R = 210 - SIDE, END = 297 - BOTTOM;
    const font = (size, bold) => { g.font = `${bold ? 'bold ' : ''}${mm(size)}px ${FONT}`; };
    const text = (s, px, py, size, { bold, color = '#111', align = 'right' } = {}) => { font(size, bold); g.fillStyle = color; g.textAlign = align; g.fillText(String(s), mm(px), mm(py)); };
    // بيقسم الكلام على سطور بعرض محدد (والكلمة الأطول من العرض بتتقسم)
    const wrap = (s, w, size, bold) => {
      font(size, bold); const max = mm(w), rows = [];
      for (const para of String(s ?? '').split('\n')) {
        let cur = '';
        for (let word of para.split(/\s+/).filter(Boolean)) {
          if (g.measureText(cur ? cur + ' ' + word : word).width <= max) { cur = cur ? cur + ' ' + word : word; continue; }
          if (cur) rows.push(cur);
          while (word.length > 1 && g.measureText(word).width > max) { let n = word.length - 1; while (n > 1 && g.measureText(word.slice(0, n)).width > max) n--; rows.push(word.slice(0, n)); word = word.slice(n); }
          cur = word;
        }
        if (cur) rows.push(cur);
      }
      return rows;
    };
    const box = (px, py, w, h, { fill = 'rgba(255,255,255,.88)', stroke = '#9aa3b2', lw = 0.25 } = {}) => { g.fillStyle = fill; g.fillRect(mm(px), mm(py), mm(w), mm(h)); g.strokeStyle = stroke; g.lineWidth = mm(lw); g.strokeRect(mm(px), mm(py), mm(w), mm(h)); };
    const newPage = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d', { willReadFrequently: true }); g.direction = 'rtl'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); if (bg) g.drawImage(bg.img, 0, 0, W, H); else if (x.company) text(x.company, R, 16, 5, { bold: true }); out.push(c); y = TOP; };
    const need = h => { if (y + h > END) { newPage(); return true; } return false; };

    newPage();
    text('عرض سعر', R, y + 8, 7.4, { bold: true, color: INK });
    [['رقم العرض', x.number], ['التاريخ', x.date]].reverse().forEach(([l, v], i) => { box(L + i * 37, y, 34, 12.5, { stroke: INK, lw: 0.5 }); text(l, L + i * 37 + 17, y + 4.3, 2.9, { color: '#555', align: 'center' }); text(v, L + i * 37 + 17, y + 10, 4.2, { bold: true, align: 'center' }); });
    y += 15.5; g.fillStyle = INK; g.fillRect(mm(L), mm(y), mm(R - L), mm(0.8)); y += 4;

    // العميل (والبائع في الضريبية)
    const half = (R - L - 4) / 2, party = (label, p) => [[label, 2.9, false, '#666'], ...wrap(p.name, half - 6, 4, true).map(s => [s, 4, true, '#111']),
      ...[p.site && '📍 الموقع: ' + p.site, p.address, p.phone, p.tax && 'الرقم الضريبي: ' + p.tax, p.commercial && 'سجل تجاري: ' + p.commercial].filter(Boolean).flatMap(s => wrap(s, half - 6, 3.4).map(t => [t, 3.4, false, '#111']))];
    const parts = [party('السادة', x.customer), ...(x.seller ? [party('البائع', x.seller)] : [])], ph = Math.max(...parts.map(p => p.length)) * 5.4 + 3;
    parts.forEach((p, i) => { const right = R - i * (half + 4); box(right - half, y, half, ph, { stroke: '#c9ced8' }); p.forEach(([s, sz, b, col], k) => text(s, right - 3, y + 5 + k * 5.4, sz, { bold: b, color: col })); });
    y += ph + 4;

    // الجدول (العناوين بتتكرر في كل صفحة)
    const cols = [['#', 9], ...[['الصنف', 49], ['الكود', 25], ['الكمية', 41], ['السعر', 29], ['الإجمالي', 31]].map(([t, w]) => [t, w * (R - L - 9) / 175])];   // (بعرض الورقة حسب المسافة من الجنب)
    const cells = (h, draw, opts) => { let right = R; cols.forEach(([, w], i) => { box(right - w, y, w, h, opts); draw(i, right, w); right -= w; }); y += h; };
    const head = () => cells(8, (i, right, w) => text(cols[i][0], i > 3 ? right - w + 2 : right - 2, y + 5.4, 3.7, { bold: true, color: INK, align: i > 3 ? 'left' : 'right' }), { fill: '#eef1f6' });
    head();
    x.lines.forEach((l, n) => {
      const vals = [String(n + 1), l.item, l.code || '', l.qty, l.price, l.sum].map((v, i) => wrap(v, cols[i][1] - 4, 3.6, i === 5));
      const h = Math.max(...vals.map((v, i) => v.length + (i === 4 ? 1 : 0)), 1) * 5 + 3;
      if (need(h)) head();
      cells(h, (i, right, w) => { const left = i > 3, px = left ? right - w + 2 : right - 2;
        vals[i].forEach((s, k) => text(s, px, y + 5 + k * 5, 3.6, { bold: i === 5, align: left ? 'left' : 'right' }));
        if (i === 4) text(l.per, px, y + 4.6 + vals[i].length * 5, 2.9, { color: '#666', align: 'left' }); });
    });
    y += 4;

    // الإجماليات على الشمال والملاحظات على اليمين
    const tw = 87, th = x.totals.length * 7.5, notes = (x.notes || []).flatMap(s => wrap(s, R - L - tw - 6, 3.5));
    need(Math.max(th, Math.min(notes.length * 5.6, 60)) + 6);
    let ty = y; for (const [l, v, big] of x.totals) { box(L + tw / 2, ty, tw / 2, 7.5, big ? { fill: '#eef1f6' } : {}); box(L, ty, tw / 2, 7.5, big ? { fill: '#eef1f6' } : {});
      const o = { bold: big, color: big ? INK : '#111' }; text(l, L + tw - 2, ty + 5.1, big ? 4 : 3.6, o); text(v, L + 2, ty + 5.1, big ? 4.2 : 3.7, { ...o, align: 'left' }); ty += 7.5; }
    const low = out.length; for (const s of notes) { if (y + 5.6 > END) newPage(); text(s, R, y + 4.2, 3.5); y += 5.6; }
    if (out.length === low) y = Math.max(y, ty);
    if (x.foot) { need(6); text(x.foot, L, y + 5, 2.9, { color: '#666', align: 'left' }); }
    if (out.length > 1) out.forEach((c, i) => { g = c.getContext('2d'); text(`صفحة ${i + 1} من ${out.length}`, 105, END + 4, 2.9, { color: '#666', align: 'center' }); });
    return out;
  }

  // كل canvas ← JPEG ← صفحة A4 في PDF
  async function pdf(canvases) {
    const enc = new TextEncoder(), parts = [], at = []; let len = 0;
    const add = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
    const obj = (n, body, bin) => { at[n] = len; add(`${n} 0 obj\n${body}`); if (bin) { add('\nstream\n'); add(bin); add('\nendstream'); } add('\nendobj\n'); };
    add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${canvases.length} /Kids [${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
    for (const [i, c] of canvases.entries()) {
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)), jpg = new Uint8Array(await blob.arrayBuffer()), n = 3 + i * 3, draw = enc.encode('q 595.28 0 0 841.89 0 0 cm /P Do Q');
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
      obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
      obj(n + 2, `<< /Length ${draw.length} >>`, draw);
    }
    const size = at.length, xref = len;
    add(`xref\n0 ${size}\n0000000000 65535 f \n${at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  return { pages, pdf, load };
})();
