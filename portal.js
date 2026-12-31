// صفحة المناديب على الموبايل (بتترفع على GitHub Pages). بتكلّم Supabase بس — بحساب المندوب (مش موظف):
//   - بتقرا «صورة المندوب» من المصنع (portal_my_state): عملاؤه وأرصدتهم، الأسعار، طلباته وحالتها، بلاغاته، والكشف الشهري.
//   - بتبعت طلب أو بلاغ تحصيل (portal_submit) — كل واحد ليه رقم (uid) من الموبايل، فلو اتبعت مرتين مبيتكررش.
// اللي بيتكتب والنت قاطع بيستنى على الموبايل (localStorage) ويتبعت لوحده أول ما النت يرجع.
// المندوب مبيشوفش نسبة العمولة ولا مبلغها — ولا أي حاجة تانية في البرنامج.
(() => {
  const C = PORTAL_CONFIG;
  const sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'emek-portal-auth' } });
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const normDigits = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g, '.').replace(/[٬,]/g, '').trim();
  // رقم عشري بالظبط (BigInt × 10^scale) — null لو مش رقم أو فيه كسور أكتر من المسموح
  const parseScaled = (s, scale) => { const t = normDigits(s); if (!/^\d+(\.\d+)?$/.test(t)) return null; const [i, f = ''] = t.split('.'); if (f.length > scale) return null; return BigInt(i + f.padEnd(scale, '0')); };
  const scaledToString = (v, scale) => { let s = v.toString().padStart(scale + 1, '0'); return scale ? s.slice(0, -scale) + '.' + s.slice(-scale) : s; };
  const money = n => { const v = Number(n || 0); const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (v < 0 ? '-' : '') + s + ' ج.م'; };
  const moneyHtml = (n, cls = '') => `<span class="money ${cls}">${esc(money(n))}</span>`;
  const qty = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 3 });
  const tons = kg => qty(Number(kg || 0) / 1000) + ' طن';
  // «الحصوة» لكل صنف (زي المصنع) — فاضي = بدون
  const PEBBLES = ['ناعم', 'خشن', 'نص مللي', '1 مللي', '1.5 مللي', '2 مللي', '3 مللي'];
  const pebbleOpts = sel => '<option value="">بدون</option>' + PEBBLES.map(p => `<option value="${p}"${p === sel ? ' selected' : ''}>${p}</option>`).join('');
  const fmtDate = t => t ? new Date(t).toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short' }) : '';
  const fmtDateTime = t => t ? new Date(t).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  const ago = t => { const s = Math.max(0, (Date.now() - Date.parse(t)) / 1000); return s < 90 ? 'دلوقتي' : s < 3600 ? `من ${Math.round(s / 60)} دقيقة` : s < 86400 ? `من ${Math.round(s / 3600)} ساعة` : fmtDateTime(t); };
  const monthName = ym => { const [y, m] = String(ym).split('-').map(Number); return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric', timeZone: 'UTC' }); };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
  const toEmail = v => { const s = String(v || '').trim(); return s.includes('@') ? s : s.toLowerCase() + '@' + C.USERNAME_DOMAIN; };
  // ترتيب الأسامي أبجدي: الحروف المتشابهة ورا بعض (أ إ آ ا — ة ه — ى ي — ؤ و)، والأرقام بقيمتها (5 قبل 25)
  const arKey = s => String(s ?? '').normalize('NFC').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/\s+/g, ' ').trim();
  const arCollator = new Intl.Collator('ar', { numeric: true });
  const arCmp = (a, b) => arCollator.compare(arKey(a), arKey(b)) || arCollator.compare(String(a ?? ''), String(b ?? ''));
  const sortState = d => { const s = d && d.state; if (s) for (const k of ['products', 'customers']) if (Array.isArray(s[k])) s[k].sort((a, b) => arCmp(a.name, b.name)); return d; };
  const waLink = (phone, t) => { const p = String(phone || '').replace(/[^0-9]/g, ''); return p ? 'https://wa.me/' + (p.startsWith('0') ? '2' + p : p) + (t ? '?text=' + encodeURIComponent(t) : '') : ''; };
  const isNetwork = e => /Failed to fetch|NetworkError|Load failed|network|fetch failed|ERR_|timed? ?out/i.test(String((e && (e.message || e)) || ''));

  let user = null, data = null, tab = 'home', online = true, sending = false, refreshTimer = null, orderDraft = null;

  // ---------- اللي على الموبايل: الطلبات اللي لسه متبعتتش، وآخر صورة من المصنع (عشان الصفحة تفتح من غير نت)
  const key = k => `emek-portal-${k}:${user ? user.id : ''}`;
  const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(key(k)) || 'null') ?? d; } catch (_) { return d; } };
  const outbox = () => readJson('outbox', []);
  function saveOutbox(list) {
    try { localStorage.setItem(key('outbox'), JSON.stringify(list)); }
    catch (_) { throw new Error('الموبايل مش قادر يحفظ الطلب (المساحة مليانة؟) — جرّب من غير صورة'); }
  }
  const dropOut = uid => saveOutbox(outbox().filter(x => x.uid !== uid));
  // (sql/070) «تشغيل فعلي» في المصنع ← كل اللي قبله بيتمسح من الموبايل: اللي مستني يتبعت، والطلب اللي بيتكتب، وأي شيت مفتوح.
  // (بيانات المندوب نفسها بتتبدّل بالجديدة من المصنع: المنتجات والأسعار بس)
  const LIVE_MSG = 'المصنع بدأ التشغيل الفعلي والبيانات القديمة اتمسحت — اكتبه من جديد';
  const ts = v => v ? Date.parse(v) : 0;
  const wiped = new Set();
  function wipeOld(live) {
    if (!live || ts(readJson('live', null)) === ts(live)) return false;
    const old = x => { const p = x.payload || {}; return 'live' in p ? ts(p.live) !== ts(live) : ts(p.phone_at || x.created_at) < ts(live); };
    const list = outbox(), gone = list.filter(old);
    try { saveOutbox(list.filter(x => !old(x))); localStorage.setItem(key('live'), JSON.stringify(live)); } catch (_) { return false; }
    gone.forEach(x => wiped.add(x.uid));
    orderDraft = null; tab = 'home'; $('#sheetRoot').innerHTML = '';
    return true;
  }

  function toast(msg, kind = '') {
    const t = $('#toast'); t.textContent = msg; t.className = 'toast ' + kind;
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), kind === 'bad' ? 6500 : 3200);
  }
  function setOnline(v) {
    online = v;
    const n = outbox().filter(x => x.state !== 'failed').length;
    const bar = $('#netBar');
    bar.textContent = !v ? `📵 مفيش نت${n ? ` — ${n} حاجة مستنية على الموبايل وهتتبعت لوحدها أول ما النت يرجع` : ' — بتشوف آخر بيانات اتحملت'}` : n ? `⏳ ${n} حاجة بتتبعت دلوقتي…` : '';
    bar.classList.toggle('hidden', !bar.textContent);
  }

  async function rpc(name, args) {
    let r = await sb.rpc(name, args || {});
    if (r.error && /JWT|expired|401/i.test(r.error.message || '') && !isNetwork(r.error)) {
      const ref = await sb.auth.refreshSession();
      if (!ref.error) r = await sb.rpc(name, args || {});
    }
    if (r.error) {
      const e = new Error(r.error.message || 'حصل خطأ');
      e.network = isNetwork(r.error);
      e.auth = !e.network && /JWT|expired|401|مش حساب مندوب/i.test(r.error.message || '');
      throw e;
    }
    return r.data;
  }

  // ---------- (sql/086) خلفية عرض السعر من السيرفر: بتنزل مرة واحدة وبتتحفظ على الموبايل لحد ما تتغيّر
  let quoteBg = null;                                                       // { at, p }
  function loadQuoteBg() {
    const m = st() && st().quote_bg; if (!m) return Promise.resolve(null);
    if (!quoteBg || quoteBg.at !== m.at) {
      const mine = { at: m.at }; quoteBg = mine;
      mine.p = (async () => {
        const store = window.caches ? await caches.open('emek-quote-bg').catch(() => null) : null, url = './quote-bg?' + encodeURIComponent(m.at);
        const hit = store && await store.match(url).catch(() => null);
        let src = hit && await hit.text();
        if (!src) {
          const r = await rpc('portal_quote_bg'); if (!r || !r.image) throw new Error('الخلفية لسه موصلتش');
          src = r.image;
          if (store && r.at === m.at) try { for (const k of await store.keys()) await store.delete(k); await store.put(url, new Response(src)); } catch (_) {}
        }
        return QuotePdf.load(src);
      })();
      mine.p.catch(() => { if (quoteBg === mine) quoteBg = null; });
    }
    return quoteBg.p.then(img => ({ img, top: Number(m.top), bottom: Number(m.bottom), side: Number(m.side) }));
  }

  // ---------- نسخة جديدة من الصفحة ← بتتحمل لوحدها، إلا لو فيه حاجة بتتكتب أو شيت مفتوح (بتستنى لما يخلص)
  let blankDraft = null, updateAt = 0;
  const typing = () => !!$('#sheetRoot').children.length || sending || (!!orderDraft && JSON.stringify(orderDraft) !== blankDraft) || (!user && !!($('#loginUser').value || $('#loginPass').value));
  async function checkUpdate() {
    if (document.visibilityState !== 'visible' || typing() || Date.now() - updateAt < 60000) return;
    updateAt = Date.now();
    try {
      const r = await fetch('sw.js', { cache: 'no-store' }), v = r.ok && (/emek-portal-([^']+)'/.exec(await r.text()) || [])[1];
      if (!v || v === C.VERSION || typing()) return;
      // (نفس النسخة متتجربش أكتر من مرة كل 10 دقايق — الموقع ممكن ياخد وقت لحد ما كل ملفاته تتحدّث)
      const [tried, at] = (sessionStorage.getItem('emek-update') || '').split('|'); if (tried === v && Date.now() - Number(at) < 600000) return;
      sessionStorage.setItem('emek-update', v + '|' + Date.now());
      await Promise.all(['./', ...$$('script[src],link[rel="stylesheet"]').map(x => x.src || x.href)].map(u => fetch(u, { cache: 'reload' })));   // (الملفات كلها جديدة قبل ما تفتح)
      if (!typing()) location.reload(); else sessionStorage.removeItem('emek-update');
    } catch (_) {}
  }
  document.addEventListener('visibilitychange', checkUpdate);
  setInterval(checkUpdate, 120000);

  // ---------- الشيت اللي بيطلع من تحت
  function openSheet(title, body, { onClose } = {}) {
    const root = document.createElement('div');
    root.className = 'sheet';
    root.innerHTML = `<div class="sheet-back"></div><div class="sheet-card" role="dialog" aria-modal="true"><div class="sheet-title"><h2>${esc(title)}</h2><button type="button" class="x" aria-label="إغلاق">×</button></div><div class="sheet-body">${body}</div></div>`;
    let closed = false;
    const close = () => { if (closed) return; closed = true; root.remove(); if (onClose) onClose(); };
    root.querySelector('.x').onclick = close; root.querySelector('.sheet-back').onclick = close;
    $('#sheetRoot').appendChild(root);
    return { el: root.querySelector('.sheet-body'), close };
  }
  function confirmSheet(title, html, okText, cls = 'primary') {
    return new Promise(resolve => {
      let answered = false;
      const s = openSheet(title, `${html}<div class="actions"><button type="button" class="${cls}" data-ok>${esc(okText)}</button><button type="button" class="secondary" data-no>رجوع</button></div>`, { onClose: () => { if (!answered) resolve(false); } });
      $('[data-ok]', s.el).onclick = () => { answered = true; s.close(); resolve(true); };
      $('[data-no]', s.el).onclick = () => s.close();
    });
  }
  const showErr = (box, msg) => { box.textContent = msg; box.classList.remove('hidden'); box.scrollIntoView({ block: 'nearest' }); };

  // ---------- الدخول
  // الخروج من الموبايل ده بس — المكتبة لوحدها بتخرّج كل أجهزة الحساب (scope=global)، والمندوب ممكن يبقى داخل من موبايلين
  const signOutHere = () => sb.auth.signOut({ scope: 'local' }).catch(() => {});
  function showLogin(msg) {
    lockedNow = false; clearInterval(lockTimer); document.body.classList.remove('locked'); $('#lockScreen').classList.add('hidden');   // (🔒 لو كانت مقفولة)
    $('#appScreen').classList.add('hidden'); $('#loginScreen').classList.remove('hidden');
    if (msg) showErr($('#loginError'), msg);
  }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#loginError'), btn = $('#loginBtn');
    err.classList.add('hidden'); btn.disabled = true; btn.textContent = '⏳ دخول';
    try {
      const { data: d, error } = await sb.auth.signInWithPassword({ email: toEmail($('#loginUser').value), password: $('#loginPass').value });
      if (error) throw new Error(isNetwork(error) ? 'مفيش نت — اتأكد من النت وحاول تاني' : /Invalid login|invalid_grant|credentials/i.test(error.message) ? 'اسم الدخول أو الباسورد غلط' : /Too many|محاولات/i.test(error.message) ? 'محاولات كتير ورا بعض — استنى دقيقة وحاول تاني' : error.message);
      user = d.user;
      try { await rpc('portal_me'); }
      catch (ex) { await signOutHere(); user = null; throw new Error(/مش حساب مندوب/.test(ex.message) ? 'الحساب ده مش حساب مندوب — صفحة المناديب للمناديب بس' : ex.message); }
      $('#loginPass').value = '';
      await startApp(true);
    } catch (ex) { showErr(err, ex.message); }
    finally { btn.disabled = false; btn.textContent = 'دخول'; }
  });
  $('#logoutBtn').addEventListener('click', async () => {
    const waiting = outbox().filter(x => x.state !== 'failed').length;
    if (!await confirmSheet('خروج', waiting ? `<div class="note warn">فيه ${waiting} حاجة لسه متبعتتش — هتفضل على الموبايل وهتتبعت لما تدخل تاني.</div>` : 'تخرج من الصفحة؟', 'خروج', 'danger')) return;
    clearInterval(refreshTimer); clearInterval(lockTimer);
    await signOutHere();
    user = null; data = null; pinSt = null;
    showLogin();
  });

  // ---------- 🔒 باسورد الفتح (sql/029): الصفحة بتتقفل لوحدها لو فضلت X دقيقة من غير حركة، وأول ما تتفتح والحساب لسه داخل
  // (مش بعد الدخول باسم الدخول والباسورد على طول). الفتح بيتراجع على السحابة (5 مرات غلط ← خروج) — ومن غير نت: ببصمة
  // الباسورد اللي اتحفظت على الموبايل من آخر مرة كان فيه نت (عشان المندوب يقدر يسجّل طلب وهو في حتة مفيهاش نت).
  let pinSt = null, lastAct = Date.now(), lockedNow = false, mustUnlock = false, lockTimer = null, pinAt = 0;
  const pinOn = () => !!(pinSt && pinSt.has_pin);
  for (const ev of ['touchstart', 'mousedown', 'keydown', 'scroll', 'wheel']) window.addEventListener(ev, () => { if (!lockedNow) lastAct = Date.now(); }, { passive: true, capture: true });
  async function loadPin() {
    try {
      pinSt = await rpc('app_pin_state', { p_offline: true }); pinAt = Date.now();
      try { localStorage.setItem(key('pin'), JSON.stringify(pinSt)); } catch (_) {}
    } catch (e) { if (!e.network && /app_pin_state|Could not find/i.test(e.message)) pinSt = null; }   // (من غير نت: اللي على الموبايل — ولو ملف 029 لسه متشغّلش: مفيش قفل)
    if (mustUnlock && pinOn() && !lockedNow) lockPage();
    else if (!pinOn() && lockedNow) unlockPage();
    if (!pinOn()) mustUnlock = false;
    return pinSt;
  }
  function checkIdle() {
    if (!user || lockedNow) return;
    if (Date.now() - pinAt > 5 * 60e3 && document.visibilityState === 'visible') loadPin();
    if (pinOn() && Date.now() - lastAct >= (Number(pinSt.minutes) || 10) * 60e3) lockPage();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkIdle(); });
  function lockPage() {
    lockedNow = true;
    document.body.classList.add('locked');
    $('#lockWho').textContent = data && data.rep ? data.rep.name : '';
    $('#lockError').classList.add('hidden'); $('#lockPin').value = '';
    $('#lockScreen').classList.remove('hidden');
    setTimeout(() => $('#lockPin').focus(), 30);
  }
  function unlockPage() {
    lockedNow = false; mustUnlock = false; lastAct = Date.now();
    document.body.classList.remove('locked');
    $('#lockScreen').classList.add('hidden');
  }
  const sha256Hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  // من غير نت: نفس القاعدة على الموبايل (5 مرات غلط ← خروج)
  async function verifyOffline(pin) {
    const s = readJson('pin', null);
    if (!s || !s.salt || !s.hash || !(crypto && crypto.subtle)) return { ok: false, nonet: true };
    const fails = Number(readJson('pinfail', 0)) || 0;
    if (await sha256Hex(s.salt + ':' + pin) === s.hash) { try { localStorage.removeItem(key('pinfail')); } catch (_) {} return { ok: true }; }
    if (fails + 1 >= 5) { try { localStorage.removeItem(key('pinfail')); } catch (_) {} return { ok: false, signout: true }; }
    try { localStorage.setItem(key('pinfail'), JSON.stringify(fails + 1)); } catch (_) {}
    return { ok: false, left: 5 - (fails + 1) };
  }
  async function lockedOut(msg) {
    clearInterval(refreshTimer); clearInterval(lockTimer);
    await signOutHere();
    user = null; data = null; pinSt = null;
    unlockPage();
    showLogin(msg);
  }
  $('#lockPin').addEventListener('input', () => { $('#lockError').classList.add('hidden'); if (/^\d{6}$/.test(normDigits($('#lockPin').value))) $('#lockForm').requestSubmit(); });
  $('#lockForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#lockError'), btn = $('#lockBtn'), v = normDigits($('#lockPin').value);
    const fail = m => { showErr(err, m); $('#lockPin').value = ''; $('#lockPin').focus(); };
    if (!/^\d{6}$/.test(v)) return fail('باسورد الفتح 6 أرقام');
    btn.disabled = true;
    try {
      let r;
      try { r = await rpc('verify_app_pin', { p_pin: v }); try { localStorage.removeItem(key('pinfail')); } catch (_) {} }
      catch (ex) { if (!ex.network) throw ex; r = await verifyOffline(v); }
      if (r.ok) return unlockPage();
      if (r.signout) return lockedOut('باسورد الفتح اتكتب غلط 5 مرات — ادخل باسم الدخول والباسورد تاني');
      if (r.nonet) return fail('مفيش نت — وصل الموبايل بالنت مرة وجرّب تاني');
      if (r.wait_until) return fail('محاولات غلط كتير — استنى 5 دقايق وجرّب تاني');
      fail(`باسورد الفتح غلط — فاضل ${r.left} ${r.left === 1 ? 'محاولة' : 'محاولات'} وبعدها الصفحة هتخرج من الحساب`);
    } catch (ex) { fail(ex.message); }
    finally { btn.disabled = false; }
  });
  $('#lockLogout').addEventListener('click', () => lockedOut());

  // fresh: لسه داخل باسم الدخول والباسورد (مفيش قفل دلوقتي)
  async function startApp(fresh) {
    $('#loginScreen').classList.add('hidden'); $('#appScreen').classList.remove('hidden');
    pinSt = readJson('pin', null); mustUnlock = !fresh; lastAct = Date.now();
    if (mustUnlock && pinOn()) lockPage();                                // (من اللي على الموبايل على طول — قبل ما البيانات تبان)
    clearInterval(lockTimer); lockTimer = setInterval(checkIdle, 15000);
    data = sortState(readJson('state', null));
    render();
    loadPin();
    await loadState();
    sendOutbox();
    clearInterval(refreshTimer);
    refreshTimer = setInterval(() => { if (document.visibilityState === 'visible') { sendOutbox(); loadState(true); } }, 60000);
  }

  // ---------- البيانات من المصنع
  async function loadState(quiet) {
    try {
      const d = await rpc('portal_my_state');
      const had = !!data, fresh = wipeOld(d.live_at);
      data = sortState(d);
      try { localStorage.setItem(key('state'), JSON.stringify(d)); } catch (_) {}
      setOnline(true);
      if (fresh && had) { render(); toast('🧹 المصنع بدأ التشغيل الفعلي — البيانات القديمة اتمسحت', 'good'); return; }
    } catch (e) {
      if (e.network) setOnline(false);
      else if (e.auth) { await signOutHere(); return showLogin(/متوقف/.test(e.message) ? e.message : 'انتهت الجلسة — ادخل تاني'); }
      else if (!quiet) toast(e.message, 'bad');
    }
    // (الفورم اللي بيتكتب أو الشيت المفتوح ميتلمسوش)
    if (!(quiet && (tab === 'order' || $('#sheetRoot').children.length))) render();
    else paintHeader();
    loadQuoteBg().catch(() => {});
    quoteReady();
  }
  const st = () => (data && data.state) || null;
  const productName = id => ((st() && st().products) || []).find(p => Number(p.id) === Number(id))?.name || 'صنف';
  const customerById = id => ((st() && st().customers) || []).find(c => Number(c.id) === Number(id));

  function paintHeader() {
    $('#repName').textContent = data && data.rep ? data.rep.name : '';
    let line = '';
    if (data) {
      if (data.mode === 'direct') line = '🟢 متصل بالمصنع';
      else if (data.factory_seen_at) {
        const mins = (Date.parse(data.server_time || new Date()) - Date.parse(data.factory_seen_at)) / 60000;
        line = mins > 15 ? `⚠️ المصنع مش متصل من ${ago(data.factory_seen_at)} — طلباتك هتوصل أول ما يرجع` : `🟢 المصنع متصل — آخر تحديث ${data.published_at ? ago(data.published_at) : ''}`;
      } else line = '⏳ المصنع لسه متصلش';
    }
    $('#factoryLine').textContent = line;
    $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  }

  // ---------- الإرسال: كل حاجة بتتحفظ على الموبايل الأول، وبعدين بتتبعت (ولو النت قاطع بتستنى)
  // بيرجّع: 'sent' اتبعت / 'waiting' مستني النت على الموبايل / { error } المصنع رفضه (بيتشال من الموبايل عشان يتصلح ويتبعت تاني)
  async function queue(kind, payload, uid = uuid()) {
    const it = { uid, kind, payload: { ...payload, phone_at: new Date().toISOString(), ...(data && 'live_at' in data ? { live: data.live_at } : {}) }, created_at: new Date().toISOString(), state: 'waiting' };
    saveOutbox(outbox().concat(it));
    await sendOutbox();
    const now = outbox().find(x => x.uid === it.uid);
    if (!now) return wiped.has(it.uid) ? { error: LIVE_MSG } : 'sent';
    if (now.state === 'failed') { dropOut(it.uid); return { error: now.error }; }
    return 'waiting';
  }
  // واحدة ورا التانية (الإرسال من الزرار ومن التحديث كل دقيقة مبيدخلوش في بعض)
  let sendChain = Promise.resolve();
  function sendOutbox() { const p = sendChain.then(doSend); sendChain = p.catch(() => {}); return p; }
  async function doSend() {
    if (!user) return false;
    sending = true;
    let changed = false;
    try {
      for (const it of outbox().filter(x => x.state !== 'failed')) {
        try {
          await rpc('portal_submit', { p_uid: it.uid, p_kind: it.kind, p_payload: it.payload });
          dropOut(it.uid); changed = true;
        } catch (e) {
          if (e.network) { setOnline(false); break; }
          if (e.auth) break;
          // المصنع رفضه (العميل اتنقل، الصنف وقف…): بيفضل ظاهر بالسبب لحد ما المندوب يمسحه
          saveOutbox(outbox().map(x => x.uid === it.uid ? { ...x, state: 'failed', error: e.message } : x)); changed = true;
        }
      }
    } finally { sending = false; }
    setOnline(online);
    if (changed) await loadState(true);
    return changed;
  }
  window.addEventListener('online', () => { sendOutbox(); loadState(true); });
  window.addEventListener('offline', () => setOnline(false));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && user) { sendOutbox(); loadState(true); } });

  // ---------- الطلبات: اللي على الموبايل + في الطريق + في المصنع + طلبات عملاؤه التانية
  // حالة التصنيع لكل صنف (لو اتعمله أمر تصنيع)
  const batchText = l => !l.batch ? '' : ` — 🏭 ${l.batch_status === 'done' ? 'اتصنع' : l.batch_status === 'cancelled' ? 'اتلغى أمر التصنيع' : 'بيتصنع'} (باتش ${l.batch})`;
  const lineText = l => `${l.item || productName(l.product_id)} — ${l.unit === 'ton' ? tons(l.kg ?? l.quantity_kg) + (l.type || l.package_type ? ` (${l.type || l.package_type} ${qty(l.weight)} كجم)` : '') : `${qty(l.count)} ${l.type || l.package_type} × ${qty(l.weight)} كجم`}${l.code ? ' — ' + l.code : ''}${l.pebble ? ' — حصوة ' + l.pebble : ''}${batchText(l)}`;
  function stageOf(g) {
    const live = g.filter(d => d.type === 'invoice' && !['cancelled', 'rejected'].includes(d.status)).pop() || g[g.length - 1];
    const ex = g.filter(d => d.exit_no).pop();                       // (آخر تسليم خرج — وأول ما المبيعات تعلّم «✅ اتسلّمت» بيبقى «وصل العميل»)
    if (ex && ex.received_at) return [`✅ وصل العميل ${fmtDate(ex.received_at)}`, 'good'];
    if (ex) return [`✅ خرج من المصنع ${fmtDate(ex.exit_at)}`, 'good'];
    if (live.status === 'cancelled') return ['اتلغى', 'bad'];
    if (live.status === 'rejected') return ['المصنع رفضه', 'bad'];
    if (live.track && live.status === 'approved') return [live.track, ''];
    if (live.type === 'invoice') return live.status === 'approved' ? ['فاتورة معتمدة — بتتجهز', ''] : ['فاتورة قيد الموافقة', 'warn'];
    if (live.confirmed_at) return live.status === 'approved' ? ['طلب — بيتجهز', ''] : ['طلب قيد الموافقة', 'warn'];
    const cs = live.status === 'approved' ? confirmState(live.id) : null;
    if (cs && cs.waiting) return ['✅ العميل أكّد — بيتبعت', 'gray'];
    if (cs && cs.error) return ['«العميل أكّد» مقبلش', 'bad'];                // (السبب تحت في الكارت)
    return live.status === 'approved' ? ['جاهز — مستني العميل', ''] : ['عرض سعر قيد الموافقة', 'warn'];
  }
  // «✅ العميل أكّد» اللي لسه في الطريق (على الموبايل أو في الصندوق) أو اللي المصنع مقبلوش
  function confirmState(docId) {
    const o = outbox().find(x => x.kind === 'quote_confirm' && Number(x.payload.doc_id) === Number(docId));
    if (o) return o.state === 'failed' ? { error: o.error, out: o } : { waiting: true };
    const ins = (data.inbox || []).filter(x => x.kind === 'quote_confirm' && Number((x.payload || {}).doc_id) === Number(docId));
    if (ins.some(x => !x.error)) return { waiting: true };
    return ins.length ? { error: ins[0].error } : null;                    // (الصندوق جاي الأحدث الأول)
  }
  // عرض السعر المعتمد اللي العميل لسه مأكّدهوش ← زرار «✅ العميل أكّد»
  const confirmable = g => {
    const q = (g || []).find(d => d.type === 'quote');
    if (!q || q.status !== 'approved' || q.confirmed_at || q.converted) return null;
    const cs = confirmState(q.id);
    return cs && cs.waiting ? null : q;
  };
  const docLabel = d => `${d.type === 'invoice' ? 'فاتورة' : d.confirmed_at ? 'طلب' : 'عرض سعر'} ${d.number}`;
  // (sql/091) ألوان الصنف: الكود (من غير مسافات ولا فرق حروف)، وسعر اللون = عبوته ← سعر طنه × الوزن ← null (سعر الصنف)
  const codeKey = c => String(c || '').replace(/\s+/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).toLowerCase();
  const colorOf = (p, code) => { const k = codeKey(code); return (k && p && (p.colors || []).find(c => codeKey(c.code) === k)) || null; };
  const colorMissing = (p, code) => !!(p && p.colors_required) && !colorOf(p, code);
  const tonByKg = (ton, kg3) => { const t = parseScaled(String(ton), 2); return t != null && kg3 != null && kg3 > 0n ? (t * kg3 + 500000n) / 1000000n : null; };
  const colorPrice = (p, code, unit, type, kg3) => {                       // (بالقرش أو null) kg3 = وزن العبوة بـ3 كسور
    const c = colorOf(p, code); if (!c) return null;
    if (unit === 'ton') return c.ton != null ? parseScaled(String(c.ton), 2) : null;
    const x = c.packages.find(k => String(k.type).trim().toLowerCase() === String(type || '').trim().toLowerCase() && parseScaled(String(Number(k.weight)), 3) === kg3);
    return x ? parseScaled(String(x.price), 2) : c.ton != null ? tonByKg(c.ton, kg3) : null;
  };
  // سعر القائمة لسطر (للي لسه على الموبايل) — null لو ملوش سعر
  const listPrice = l => {
    const p = ((st() && st().products) || []).find(x => Number(x.id) === Number(l.product_id));
    if (!p) return null;
    const cp = colorPrice(p, l.code, l.unit, l.type || l.package_type, l.weight ? parseScaled(String(Number(l.weight)), 3) : null);
    if (cp != null) return scaledToString(cp, 2);
    if (l.unit === 'ton') return p.ton ? p.ton.price : null;
    const x = p.packages.find(k => k.type === (l.type || l.package_type) && Number(k.weight) === Number(l.weight));
    if (x) return x.price;
    // (sql/062 — زي المصنع) العبوة اللي ملهاش سعر في القائمة: سعر الطن × وزنها
    const t = p.ton ? parseScaled(String(p.ton.price), 2) : null, w = parseScaled(String(Number(l.weight)), 3);
    return t != null && w != null ? scaledToString((t * w + 500000n) / 1000000n, 2) : null;
  };
  // قيمة عرض السعر (بسعر المندوب لو كاتبه، وإلا القائمة) — زي المصنع بالظبط (سطر الطن بيتقرّب للقرش، والضريبة 14% بعد الخصم) ← نص أو null
  const quoteTotal = (lines, isTax, discount) => {
    let sub = 0n;
    for (const l of lines || []) {
      const raw = l.price != null ? l.price : listPrice(l), pr = raw != null ? parseScaled(String(raw), 2) : null;
      if (pr == null) return null;
      if (l.unit === 'ton') { const t = parseScaled(String(l.kg ?? l.quantity_kg), 3); if (t == null) return null; sub += (t * pr + 500000n) / 1000000n; }
      else { const n = parseScaled(String(l.count), 0); if (n == null) return null; sub += n * pr; }
    }
    sub -= parseScaled(String(discount || 0), 2) || 0n;
    return scaledToString(sub + (isTax ? (sub * 14n + 50n) / 100n : 0n), 2);
  };
  const KIND_CHIP = '<span class="chip gray">🧾 عرض سعر</span>';
  function orderCards() {
    const s = st(); if (!s) return [];
    const isOrder = k => k === 'order' || k === 'quote';
    const inbox = (data.inbox || []).filter(i => isOrder(i.kind)), out = outbox().filter(x => isOrder(x.kind));
    const groups = new Map();
    for (const d of [...s.docs].sort((a, b) => a.id - b.id)) { const r = Number(d.root); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(d); }
    const cards = [], used = new Set(), known = new Set(s.orders.map(o => o.uid));
    const fromPayload = (p, kind) => ({ kind, lines: (p.lines || []).map(l => ({ ...l, kg: l.quantity_kg })), total: kind === 'quote' ? quoteTotal(p.lines, p.is_tax, p.discount) : null });
    for (const o of out) cards.push({ at: o.created_at, customer: o.payload.customer_id ? (customerById(o.payload.customer_id) || {}).name : o.payload.new_customer_name,
      stage: o.state === 'failed' ? ['مقبلش: ' + o.error, 'bad'] : ['على الموبايل — لسه متبعتش', 'gray'], ...fromPayload(o.payload, o.kind), out: o });
    for (const i of inbox) {
      if (known.has(i.uid) || out.some(x => x.uid === i.uid)) continue;
      const p = i.payload || {};
      cards.push({ at: i.created_at, customer: p.customer_id ? (customerById(p.customer_id) || {}).name : p.new_customer_name,
        stage: i.error ? ['مقبلش: ' + i.error, 'bad'] : i.delivered ? ['وصل المصنع', 'warn'] : ['اتبعت — مستني المصنع يستلمه', 'gray'], ...fromPayload(p, i.kind) });
    }
    for (const o of s.orders) {
      let g = null;
      if (o.doc_id) { const d = s.docs.find(x => Number(x.id) === Number(o.doc_id)); if (d) { g = groups.get(Number(d.root)); used.add(Number(d.root)); } }
      const isQ = o.kind === 'quote';
      const stage = o.status === 'rejected' ? (isQ ? ['عرض السعر اترفض', 'bad'] : ['اترفض: ' + (o.reason || ''), 'bad'])
        : o.status === 'pending' ? (isQ ? ['مستني موافقة المدير أو المالية', 'warn'] : o.lines.some(l => l.batch) ? ['وصل المصنع — بيتصنع', 'warn'] : ['وصل المصنع — بيتراجع', 'warn'])
        : g ? stageOf(g) : ['اتسجل', ''];
      const liveDoc = g ? (g.filter(d => d.type === 'invoice').pop() || g[g.length - 1]) : null;
      const q = g ? g.find(d => d.type === 'quote') : null, cs = q ? confirmState(q.id) : null;
      cards.push({ at: o.created_at, customer: o.customer, stage, lines: liveDoc ? liveDoc.lines : o.lines, number: liveDoc ? docLabel(liveDoc) : isQ ? '' : 'طلب ' + o.id, mine: true,
        kind: liveDoc ? null : o.kind, total: isQ ? (liveDoc ? liveDoc.total : quoteTotal(o.lines, o.is_tax, o.discount)) : null, invoice: exitedInvoice(g), quote: confirmable(g),
        out: cs && cs.out, why: isQ && o.status === 'rejected' ? 'السبب: ' + (o.reason || '') : cs && cs.error });
    }
    for (const [r, g] of groups) {
      if (used.has(r)) continue;
      const liveDoc = g.filter(d => d.type === 'invoice').pop() || g[g.length - 1];
      const q = g.find(d => d.type === 'quote'), cs = q ? confirmState(q.id) : null;
      cards.push({ at: g[0].created_at, customer: liveDoc.customer, stage: stageOf(g), lines: liveDoc.lines, number: docLabel(liveDoc), invoice: exitedInvoice(g), quote: confirmable(g),
        out: cs && cs.out, why: cs && cs.error });
    }
    return cards.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  // الفاتورة اللي خرجت (عشان «⚠️ مشكلة في الطلب» لو وصل ناقص أو لونه غلط)
  const exitedInvoice = g => (g || []).filter(d => d.type === 'invoice' && d.status === 'approved' && d.exit_no).pop() || null;
  const complaintsOn = docId => complaintCards().filter(k => Number(k.doc_id) === Number(docId));
  const orderCardHtml = c => {
    const ks = c.invoice ? complaintsOn(c.invoice.id) : [];
    return `<div class="item"><div class="item-head"><b>${esc(c.customer || '—')}</b><span class="chip ${c.stage[1]}">${esc(c.stage[0])}</span></div>
    <div class="item-sub">${c.kind === 'quote' ? KIND_CHIP + ' ' : ''}${c.number ? esc(c.number) + ' — ' : ''}${esc(fmtDateTime(c.at))}${c.total != null ? ' — ' + moneyHtml(c.total) : ''}</div>
    <ul class="lines">${(c.lines || []).map(l => `<li>${esc(lineText(l))}</li>`).join('')}</ul>
    ${ks.map(k => `<div class="item-sub">⚠️ ${esc(COMPLAINT_KIND[k.kind] || '')}: <span class="chip ${k.stage[1]}">${esc(k.stage[0])}</span></div>`).join('')}
    ${c.why ? `<div class="note bad mt12">${esc(c.why)}</div>` : ''}
    ${c.out && c.out.state === 'failed' ? `<div class="actions"><button type="button" class="danger" data-drop="${esc(c.out.uid)}">امسحه</button></div>` : ''}
    ${c.quote ? `<div class="actions">${c.quote.q ? `<button type="button" class="primary" data-qsend="${c.quote.id}">📤 ابعته للعميل</button>` : ''}<button type="button" class="good" data-qconfirm="${c.quote.id}">✅ العميل أكّد (يبقى طلب)</button></div>` : ''}
    ${c.invoice ? `<div class="actions"><button type="button" class="secondary" data-complain="${c.invoice.id}">⚠️ مشكلة في الطلب (ناقص / لون غلط)</button><button type="button" class="secondary" data-retform="${c.invoice.id}">↩️ مرتجع</button></div>` : ''}</div>`;
  };

  // ---------- (sql/065) المرتجع من المندوب ← المبيعات تأكد السبب والاستلام (ومبينزلش من حساب العميل غير لما يتستلم)
  const RRET_STATE = { pending: ['وصل المبيعات — مستني التأكيد', 'warn'], converted: ['اتأكد — قيد الاستلام', ''], rejected: ['اترفض', 'bad'] };
  const RET_KIND_TXT = { excess: 'زيادة عن الطلب', technical: 'مواصفات فنية' };
  const retQty = l => l.unit === 'ton' ? tons(l.kg) : `${qty(l.count)} ${l.type || ''}`;
  function returnCards() {
    const s = st(); if (!s) return [];
    const list = s.returns || [], out = outbox().filter(x => x.kind === 'rep_return'), known = new Set(list.map(x => x.uid));
    const inbox = (data.inbox || []).filter(i => i.kind === 'rep_return' && !known.has(i.uid) && !out.some(x => x.uid === i.uid));
    const fromPayload = p => { const d = s.docs.find(x => Number(x.id) === Number(p.invoice_id)) || {};
      return { customer: d.customer || '', number: d.number || '', kind: p.kind, reason: p.reason,
        lines: (p.lines || []).map(l => { const dl = (d.lines || []).find(x => Number(x.line_no) === Number(l.invoice_line_no)) || {}; return { item: dl.item || 'صنف', unit: dl.unit, kg: l.quantity_kg, count: l.count, type: dl.type }; }) }; };
    return [
      ...out.map(o => ({ at: o.created_at, ...fromPayload(o.payload), stage: o.state === 'failed' ? ['مقبلش: ' + o.error, 'bad'] : ['على الموبايل — لسه متبعتش', 'gray'], out: o })),
      ...inbox.map(i => ({ at: i.created_at, ...fromPayload(i.payload), stage: i.error ? ['مقبلش: ' + i.error, 'bad'] : ['اتبعت — مستني المصنع يستلمه', 'gray'] })),
      ...list.map(x => ({ at: x.created_at, customer: x.customer, number: x.invoice_number, kind: x.kind, reason: x.reason, lines: x.lines, note: x.note, return_number: x.return_number,
        stage: x.status === 'converted' && x.return_status === 'received' ? ['✅ اتستلم — نزل من حساب العميل', 'good'] : RRET_STATE[x.status] || [x.status, ''] })),
    ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  const returnCardHtml = k => `<div class="item"><div class="item-head"><b>↩️ ${esc(k.customer || '')}</b><span class="chip ${k.stage[1]}">${esc(k.stage[0])}</span></div>
    <div class="item-sub">فاتورة ${esc(k.number || '')} — ${esc(RET_KIND_TXT[k.kind] || '')} — ${esc(fmtDateTime(k.at))}${k.return_number ? ' — مرتجع ' + esc(k.return_number) : ''}</div>
    <ul class="lines">${(k.lines || []).map(l => `<li>${esc(l.item)} — ${esc(retQty(l))}</li>`).join('')}</ul>
    ${k.reason ? `<div class="item-sub">${esc(k.reason)}</div>` : ''}${k.note ? `<div class="item-sub">❌ ${esc(k.note)}</div>` : ''}
    ${k.out && k.out.state === 'failed' ? `<div class="actions"><button type="button" class="danger" data-drop="${esc(k.out.uid)}">امسحه</button></div>` : ''}</div>`;
  function returnForm(docId) {
    const s = st(), d = s.docs.find(x => Number(x.id) === Number(docId));
    if (!d) return toast('الفاتورة دي مش موجودة — حدّث الصفحة', 'bad');
    const sh = openSheet('↩️ مرتجع', `<div class="note">${esc(d.customer)} — فاتورة ${esc(d.number)}${d.exit_at ? ' — خرجت ' + esc(fmtDate(d.exit_at)) : ''}. المرتجع بيوصل المبيعات تأكد السبب، وبينزل من حساب العميل لما المصنع يستلم البضاعة.</div>
      <div class="seg" id="rtKind"><button type="button" data-k="excess" class="on">📦 زيادة عن الطلب</button><button type="button" data-k="technical">🔬 مواصفات فنية</button></div>
      <h3>الأصناف اللي راجعة</h3>
      <div class="list">${d.lines.map(l => `<div class="item"><label class="check-line"><input type="checkbox" data-rl="${l.line_no}"> ${esc(lineText(l))}</label>
        <input data-rq="${l.line_no}" inputmode="decimal" dir="ltr" class="hidden" placeholder="${l.unit === 'ton' ? 'الكمية الراجعة بالكيلو' : 'العدد الراجع (' + esc(l.type || '') + ')'}"></div>`).join('')}</div>
      <label class="mt12">السبب<textarea id="rtWhy" maxlength="300" placeholder="مثلًا: العميل طلب أقل / اللون مش مطابق"></textarea></label>
      <label>ملاحظة (اختياري)<input id="rtNote" maxlength="500"></label>
      <div class="error hidden" id="rtErr"></div>
      <button type="button" class="primary big" id="rtSend">📤 ابعت المرتجع للمبيعات</button>`);
    const b = sh.el;
    let kind = 'excess';
    $('#rtKind', b).onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; kind = k.dataset.k; $$('#rtKind button', b).forEach(x => x.classList.toggle('on', x === k)); };
    b.addEventListener('change', e => { const c = e.target.closest('[data-rl]'); if (c) $(`[data-rq="${c.dataset.rl}"]`, b).classList.toggle('hidden', !c.checked); });
    $('#rtSend', b).onclick = async e => {
      const btn = e.currentTarget, err = $('#rtErr', b); err.classList.add('hidden');
      const lines = [];
      for (const c of $$('[data-rl]', b).filter(x => x.checked)) {
        const l = d.lines.find(x => Number(x.line_no) === Number(c.dataset.rl)), v = normDigits($(`[data-rq="${c.dataset.rl}"]`, b).value).trim();
        if (!(Number(v) > 0)) return showErr(err, `اكتب ${l.unit === 'ton' ? 'الكمية الراجعة بالكيلو' : 'العدد الراجع'} من «${l.item}»`);
        if (l.unit !== 'ton' && !/^\d+$/.test(v)) return showErr(err, `العدد الراجع من «${l.item}» لازم رقم صحيح`);
        lines.push(l.unit === 'ton' ? { invoice_line_no: l.line_no, quantity_kg: v } : { invoice_line_no: l.line_no, count: v });
      }
      if (!lines.length) return showErr(err, 'علّم على الأصناف اللي راجعة');
      const why = $('#rtWhy', b).value.trim(), note = $('#rtNote', b).value.trim();
      if (why.length < 2) return showErr(err, 'اكتب سبب المرتجع');
      const payload = { invoice_id: d.id, kind, reason: why, lines, ...(note ? { note } : {}) };
      if (!await confirmSheet('ابعت المرتجع للمبيعات؟', `<div class="item"><b>↩️ ${esc(d.customer)} — ${esc(RET_KIND_TXT[kind])}</b><div class="item-sub">فاتورة ${esc(d.number)} — ${lines.length} صنف — ${esc(why)}</div></div>`, '📤 ابعت')) return;
      btn.disabled = true;
      try {
        const r = await queue('rep_return', payload);
        if (r.error) return showErr(err, 'المصنع مقبلوش: ' + r.error);
        sh.close(); render();
        toast(r === 'sent' ? '✅ المرتجع وصل المبيعات' : '📱 اتحفظ على الموبايل — هيتبعت لوحده أول ما النت يرجع', r === 'sent' ? 'good' : '');
      } catch (ex) { showErr(err, ex.message); }
      finally { if (btn.isConnected) btn.disabled = false; }
    };
  }

  // ---------- (sql/085) عرض السعر للعميل: PDF على ورقة الشركة، أو كلام على الواتساب
  function quoteSheetData(d) {
    const q = d.q, co = (st() && st().company) || {}, day = t => new Date(t).toLocaleDateString('en-GB', { timeZone: 'Africa/Cairo' });
    const sum = l => l.sum != null ? l.sum : 0, n = v => Number(v || 0);
    return { company: co.name, number: d.number, date: day(d.created_at), customer: { name: d.customer, address: q.address, phone: q.phone, site: q.site, tax: d.is_tax ? q.tax : null },
      seller: d.is_tax && co.name ? { name: co.name, address: co.address, tax: co.tax, commercial: co.commercial } : null,
      lines: d.lines.map(l => ({ item: l.item + (l.pebble ? ' — حصوة ' + l.pebble : ''), code: l.code, qty: l.unit === 'ton' ? tons(l.kg) : `${qty(l.count)} ${l.type} × ${qty(l.weight)} كجم`,
        price: money(l.price), per: l.unit === 'ton' ? 'للطن' : 'لل' + l.type, sum: money(sum(l)) })),
      totals: [...(n(q.subtotal) !== n(d.total) ? [['الإجمالي', money(q.subtotal)]] : []), ...(n(q.discount) ? [['الخصم', '− ' + money(q.discount)]] : []), ...(d.is_tax ? [['ضريبة 14%', money(q.vat)]] : []),
        ...(n(q.transport) ? [['النقل', money(q.transport)]] : []), ['الإجمالي النهائي', money(d.total), true]],
      notes: [q.note && 'ملاحظات: ' + q.note, q.valid_until && 'العرض سارٍ حتى ' + day(q.valid_until), co.terms].filter(Boolean),
      foot: 'المندوب: ' + ((data.rep && data.rep.name) || '') };
  }
  const quoteText = (d, x) => [`عرض سعر رقم ${d.number}${st().company && st().company.name ? ' — ' + st().company.name : ''}`, 'السادة: ' + d.customer, '',
    ...x.lines.map(l => `• ${l.item}${l.code ? ' (' + l.code + ')' : ''}\n  ${l.qty} — السعر ${l.price} ${l.per} = ${l.sum}`), '', ...x.totals.map(([a, b]) => a + ': ' + b), ...(x.notes.length ? ['', ...x.notes] : [])].join('\n');
  async function quoteSend(id) {
    const d = ((st() && st().docs) || []).find(v => Number(v.id) === Number(id)); if (!d || !d.q) return toast('حدّث الصفحة وجرّب تاني', 'bad');
    const x = quoteSheetData(d), wa = waLink(d.q.phone, quoteText(d, x)), urls = [];
    const sh = openSheet('عرض سعر ' + d.number, `<div class="actions top0"><button type="button" class="primary" id="qsShare" disabled>⏳ بيجهّز الـPDF…</button></div>
      <div class="actions top0">${wa ? `<a class="btn-link wa" href="${esc(wa)}" target="_blank" rel="noopener">💬 كلام على واتساب العميل</a>` : ''}<a class="btn-link hidden" id="qsDown">⬇️ نزّل PDF</a></div>
      <div class="error hidden" id="qsErr"></div><div id="qsPages"></div>`, { onClose: () => urls.forEach(u => URL.revokeObjectURL(u)) });
    const btn = $('#qsShare', sh.el), down = $('#qsDown', sh.el);
    try {
      const pgs = QuotePdf.pages(x, await loadQuoteBg().catch(() => null)), blob = await QuotePdf.pdf(pgs), name = `عرض سعر ${String(d.number).replace(/\//g, '-')}.pdf`;
      const file = new File([blob], name, { type: 'application/pdf' }), url = URL.createObjectURL(blob); urls.push(url);
      for (const c of pgs) { c.className = 'doc-page'; $('#qsPages', sh.el).appendChild(c); }
      down.href = url; down.download = name; down.classList.remove('hidden');
      if (!(navigator.canShare && navigator.canShare({ files: [file] }))) { btn.parentElement.classList.add('hidden'); return; }       // (المتصفح مبيشاركش ملفات ← التنزيل)
      btn.textContent = '📤 ابعت PDF للعميل'; btn.disabled = false;
      btn.onclick = async () => { try { await navigator.share({ files: [file], title: 'عرض سعر ' + d.number }); } catch (e) { if (e.name !== 'AbortError') toast('المشاركة مفتحتش — نزّل الـPDF وابعته', 'bad'); } };
    } catch (e) { btn.parentElement.classList.add('hidden'); showErr($('#qsErr', sh.el), e.message); }
  }
  // بعد الإرسال: أول ما المصنع يسجّله وياخد رقم (دقيقة بالكتير) بيتفتح لوحده — ولو بيعمل حاجة تانية رسالة بس
  let quoteWait = null, quoteTimer = null;
  function waitQuote(uid) {
    quoteWait = uid; clearInterval(quoteTimer); let n = 0;
    quoteTimer = setInterval(() => { if (!quoteWait || ++n > 30) return clearInterval(quoteTimer); if (document.visibilityState === 'visible' && online) loadState(true); }, 5000);
    quoteReady();
  }
  function quoteReady() {
    if (!quoteWait || !st()) return;
    const bad = (data.inbox || []).find(i => i.uid === quoteWait && i.error), o = st().orders.find(v => v.uid === quoteWait), d = o && st().docs.find(v => Number(v.id) === Number(o.doc_id));
    if (!bad && !(d && d.q)) return;
    quoteWait = null; clearInterval(quoteTimer);
    if (bad) return toast('المصنع مقبلش عرض السعر: ' + bad.error, 'bad');
    if (tab === 'home' && !lockedNow && !$('#sheetRoot').children.length) quoteSend(d.id); else toast(`✅ عرض السعر ${d.number} جاهز — ابعته من الرئيسية`, 'good');
  }

  // «✅ العميل أكّد» عرض السعر ← بيبقى طلب (المبيعات بتتابعه والمصنع بيبدأ)
  async function quoteConfirm(id) {
    const d = st().docs.find(x => Number(x.id) === Number(id)); if (!d) return;
    if (!await confirmSheet('العميل أكّد عرض السعر؟', `<div class="item"><div class="item-head"><b>${esc(d.customer)}</b>${moneyHtml(d.total)}</div>
      <div class="item-sub">عرض سعر ${esc(d.number)}${d.is_tax ? ' — ضريبية' : ''}</div><ul class="lines">${(d.lines || []).map(l => `<li>${esc(lineText(l))}</li>`).join('')}</ul></div>
      <div class="note">بعد التأكيد بيبقى «طلب»: المبيعات بتتابعه والمصنع بيبدأ يجهّزه.</div>`, '✅ العميل أكّد', 'good')) return;
    try {
      const r = await queue('quote_confirm', { doc_id: Number(id) });
      if (r.error) return toast('المصنع مقبلش: ' + r.error, 'bad');
      $$('#sheetRoot .sheet').forEach(x => x.remove());
      render();
      toast(r === 'sent' ? '✅ اتبعت — عرض السعر بقى طلب' : '📱 اتحفظ على الموبايل — هيتبعت لوحده أول ما النت يرجع', r === 'sent' ? 'good' : '');
    } catch (ex) { toast(ex.message, 'bad'); }
  }

  // ---------- الشكاوى وطلبات الاستبدال
  const COMPLAINT_KIND = { short: 'وصل ناقص', wrong_color: 'لونه غلط', not_requested: 'مش ده المطلوب', damaged: 'وصل تالف', other: 'مشكلة تانية' };
  const COMPLAINT_STATE = { new: ['وصلت المصنع', 'warn'], in_progress: ['بيجهّزوا البديل', ''], done: ['خلصت', 'good'], rejected: ['اترفضت', 'bad'] };
  // الشكوى على فاتورة خرجت (doc_id) أو على عينة (sample_id)
  function complaintCards() {
    const s = st(); if (!s) return [];
    const list = s.complaints || [], out = outbox().filter(x => x.kind === 'complaint'), known = new Set(list.map(k => k.uid));
    const inbox = (data.inbox || []).filter(i => i.kind === 'complaint' && !known.has(i.uid) && !out.some(x => x.uid === i.uid));
    const docOf = id => s.docs.find(d => Number(d.id) === Number(id)) || null, smpOf = id => (s.samples || []).find(x => Number(x.id) === Number(id)) || null;
    // (اللي لسه على الموبايل أو في الصندوق: الاسم والأصناف من الفاتورة أو العينة)
    const fromPayload = p => {
      const src = p.sample_id ? smpOf(p.sample_id) : docOf(p.doc_id);
      return { doc_id: p.doc_id || null, sample_id: p.sample_id || null, number: p.sample_id ? '' : (src || {}).number || '', customer: (src || {}).customer || '', kind: p.kind, replacement: p.replacement,
        lines: (p.lines || []).map(l => ({ item: ((src && src.lines.find(x => Number(x.line_no) === Number(l.line_no))) || {}).item || (p.sample_id ? 'عينة' : 'صنف'), qty: l.qty })) };
    };
    return [
      ...out.map(o => ({ at: o.created_at, ...fromPayload(o.payload), stage: o.state === 'failed' ? ['مقبلش: ' + o.error, 'bad'] : ['على الموبايل — لسه متبعتش', 'gray'], out: o })),
      ...inbox.map(i => ({ at: i.created_at, ...fromPayload(i.payload), stage: i.error ? ['مقبلش: ' + i.error, 'bad'] : ['اتبعت — مستني المصنع يستلمها', 'gray'] })),
      ...list.map(k => ({ at: k.created_at, doc_id: k.doc_id, sample_id: k.sample_id, number: k.doc_number, customer: k.customer, kind: k.kind, replacement: k.replacement, note: k.status_note,
        stage: k.sample_id && k.status === 'in_progress' ? ['بيجهّزوا عينة تانية', ''] : COMPLAINT_STATE[k.status] || [k.status, ''], lines: k.lines.map(l => ({ ...l, unit: null })) })),
    ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  const complaintCardHtml = k => `<div class="item"><div class="item-head"><b>⚠️ ${esc(COMPLAINT_KIND[k.kind] || '')} — ${esc(k.customer || '')}</b><span class="chip ${k.stage[1]}">${esc(k.stage[0])}</span></div>
    <div class="item-sub">${k.sample_id ? '🧪 عينات' : 'فاتورة ' + esc(k.number || '')}${k.replacement ? (k.sample_id ? ' — عايز عينة تانية' : ' — طلب استبدال') : ''} — ${esc(fmtDateTime(k.at))}</div>
    <ul class="lines">${(k.lines || []).map(l => `<li>${esc(l.item)}${l.code ? ' — ' + esc(l.code) : ''}${l.qty ? ' — ' + esc(l.qty) : ''}${esc(batchText(l))}</li>`).join('')}</ul>
    ${k.note ? `<div class="item-sub">${esc(k.note)}</div>` : ''}
    ${k.out && k.out.state === 'failed' ? `<div class="actions"><button type="button" class="danger" data-drop="${esc(k.out.uid)}">امسحه</button></div>` : ''}</div>`;
  function complaintForm(docId) {
    const s = st(), d = s.docs.find(x => Number(x.id) === Number(docId));
    if (!d) return toast('الفاتورة دي مش موجودة — حدّث الصفحة', 'bad');
    const sh = openSheet('⚠️ مشكلة في الطلب', `<div class="note">${esc(d.customer)} — فاتورة ${esc(d.number)}${d.exit_at ? ' — خرجت ' + esc(fmtDate(d.exit_at)) : ''}. المبيعات هتشوفها على طول، ولو طلبت استبدال بيتعمل أمر تصنيع للبديل.</div>
      <div class="seg" id="kpKind"><button type="button" data-k="short" class="on">ناقص</button><button type="button" data-k="wrong_color">لون غلط</button><button type="button" data-k="damaged">تالف</button><button type="button" data-k="other">حاجة تانية</button></div>
      <h3>الأصناف اللي فيها المشكلة</h3>
      <div class="list">${d.lines.map(l => `<div class="item"><label class="check-line"><input type="checkbox" data-ln="${l.line_no}"> ${esc(lineText(l))}</label>
        <input data-q="${l.line_no}" maxlength="40" placeholder="الكمية اللي فيها المشكلة (زي «5 شكاير»)" class="hidden"></div>`).join('')}</div>
      <label class="check-line mt12"><input type="checkbox" id="kpRepl" checked> عايز استبدال (البديل يتصنع ويتبعت)</label>
      <label class="mt12">اكتب المشكلة<textarea id="kpNote" maxlength="500" placeholder="مثلًا: اللون أغمق من العينة / ناقص 5 شكاير"></textarea></label>
      <label>صورة (اختياري)<input id="kpPhoto" type="file" accept="image/*"></label>
      <img id="kpPrev" class="photo-prev hidden" alt="صورة المشكلة">
      <div class="error hidden" id="kpErr"></div>
      <button type="button" class="primary big" id="kpSend">📤 ابعت للمصنع</button>`);
    const b = sh.el;
    let kind = 'short', image = null;
    $('#kpKind', b).onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; kind = k.dataset.k; $$('#kpKind button', b).forEach(x => x.classList.toggle('on', x === k)); };
    b.addEventListener('change', e => { const c = e.target.closest('[data-ln]'); if (c) $(`[data-q="${c.dataset.ln}"]`, b).classList.toggle('hidden', !c.checked); });
    $('#kpPhoto', b).onchange = async e => {
      const f = e.target.files && e.target.files[0]; image = null; $('#kpPrev', b).classList.add('hidden');
      if (!f) return;
      try { image = await shrinkImage(f); $('#kpPrev', b).src = image; $('#kpPrev', b).classList.remove('hidden'); }
      catch (ex) { showErr($('#kpErr', b), ex.message); e.target.value = ''; }
    };
    $('#kpSend', b).onclick = async e => {
      const btn = e.currentTarget, err = $('#kpErr', b); err.classList.add('hidden');
      const lines = $$('[data-ln]', b).filter(c => c.checked).map(c => ({ line_no: Number(c.dataset.ln), ...($(`[data-q="${c.dataset.ln}"]`, b).value.trim() ? { qty: $(`[data-q="${c.dataset.ln}"]`, b).value.trim() } : {}) }));
      if (!lines.length) return showErr(err, 'علّم على الأصناف اللي فيها المشكلة');
      const note = $('#kpNote', b).value.trim();
      if (kind === 'other' && !note) return showErr(err, 'اكتب المشكلة');
      const payload = { doc_id: d.id, kind, replacement: $('#kpRepl', b).checked, lines, ...(note ? { note } : {}), ...(image ? { image } : {}) };
      if (!await confirmSheet('ابعت للمصنع؟', `<div class="item"><b>⚠️ ${esc(COMPLAINT_KIND[kind])}${payload.replacement ? ' — طلب استبدال' : ''}</b><div class="item-sub">${esc(d.customer)} — فاتورة ${esc(d.number)} — ${lines.length} صنف</div></div>`, '📤 ابعت')) return;
      btn.disabled = true;
      try {
        const r = await queue('complaint', payload);
        if (r.error) return showErr(err, 'المصنع مقبلهاش: ' + r.error);
        sh.close(); render();
        toast(r === 'sent' ? '✅ اتبعتت للمصنع' : '📱 اتحفظت على الموبايل — هتتبعت لوحدها أول ما النت يرجع', r === 'sent' ? 'good' : '');
      } catch (ex) { showErr(err, ex.message); }
      finally { if (btn.isConnected) btn.disabled = false; }
    };
  }

  // ---------- العينات (مجانية)
  const SAMPLE_STATE = { new: ['وصلت المصنع', 'warn'], preparing: ['بتتجهز', ''], ready: ['✅ جاهزة', 'good'], delivered: ['اتسلّمت', 'gray'], rejected: ['اترفضت', 'bad'] };
  function sampleCards() {
    const s = st(); if (!s) return [];
    const list = s.samples || [], out = outbox().filter(x => x.kind === 'sample'), known = new Set(list.map(x => x.uid));
    const inbox = (data.inbox || []).filter(i => i.kind === 'sample' && !known.has(i.uid) && !out.some(x => x.uid === i.uid));
    const who = p => p.customer_id ? (customerById(p.customer_id) || {}).name : p.prospect_name;
    const ls = p => (p.lines || []).map(l => ({ item: productName(l.product_id), code: l.code, qty: l.qty, pebble: l.pebble }));
    // (اعتماد لسه على الموبايل أو في الصندوق: «⏳ الاعتماد لسه متبعتش» جنب العينة)
    const apOut = outbox().filter(o => o.kind === 'sample_approve' && o.state !== 'failed').concat((data.inbox || []).filter(i => i.kind === 'sample_approve' && !i.error));
    const pendingAp = id => new Set(apOut.filter(o => Number(o.payload.sample_id) === Number(id)).flatMap(o => (o.payload.lines || []).map(l => Number(l.line_no))));
    return [
      ...out.map(o => ({ at: o.created_at, customer: who(o.payload), prospect: !o.payload.customer_id, stage: o.state === 'failed' ? ['مقبلش: ' + o.error, 'bad'] : ['على الموبايل — لسه متبعتش', 'gray'], lines: ls(o.payload), out: o })),
      ...inbox.map(i => ({ at: i.created_at, customer: who(i.payload), prospect: !i.payload.customer_id, stage: i.error ? ['مقبلش: ' + i.error, 'bad'] : ['اتبعت — مستني المصنع يستلمه', 'gray'], lines: ls(i.payload) })),
      ...list.map(x => ({ id: x.id, status: x.status, at: x.created_at, customer: x.customer, prospect: x.prospect, stage: SAMPLE_STATE[x.status] || [x.status, ''], lines: x.lines, note: x.status_note, pending: pendingAp(x.id) })),
    ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  // العينة اللي جهزت أو اتسلّمت: «✅ العميل اعتمدها» (ويعمل بيها طلبية) و«⚠️ مشكلة في العينة»
  const sampleCanAct = x => x.id && ['ready', 'delivered'].includes(x.status);
  const sampleCardHtml = x => {
    const ks = x.id ? complaintCards().filter(k => Number(k.sample_id) === Number(x.id)) : [];
    return `<div class="item"><div class="item-head"><b>🧪 ${esc(x.customer || '—')}${x.prospect ? ' <span class="chip gray">بيجرّب</span>' : ''}</b><span class="chip ${x.stage[1]}">${esc(x.stage[0])}</span></div>
    <div class="item-sub">${esc(fmtDateTime(x.at))}</div>
    <ul class="lines">${(x.lines || []).map(l => `<li>${esc(l.item)}${l.code ? ' — ' + esc(l.code) : ''}${l.pebble ? ' — حصوة ' + esc(l.pebble) : ''}${l.qty ? ' — ' + esc(l.qty) : ''}${l.approved_at ? ' <span class="chip good">✅ اعتمدها</span>' : x.pending && x.pending.has(Number(l.line_no)) ? ' <span class="chip gray">⏳ الاعتماد لسه متبعتش</span>' : ''}${l.order_id ? ' <span class="chip">📦 اتعمل بيها طلب</span>' : ''}</li>`).join('')}</ul>
    ${x.note ? `<div class="item-sub">${esc(x.note)}</div>` : ''}
    ${ks.map(k => `<div class="item-sub">⚠️ ${esc(COMPLAINT_KIND[k.kind] || '')}: <span class="chip ${k.stage[1]}">${esc(k.stage[0])}</span></div>`).join('')}
    ${sampleCanAct(x) ? `<div class="actions"><button type="button" class="good" data-sapprove="${x.id}">✅ العميل اعتمدها</button><button type="button" class="secondary" data-sproblem="${x.id}">⚠️ مشكلة في العينة</button></div>` : ''}
    ${x.out && x.out.state === 'failed' ? `<div class="actions"><button type="button" class="danger" data-drop="${esc(x.out.uid)}">امسحه</button></div>` : ''}</div>`;
  };
  const sampleById = id => ((st() || {}).samples || []).find(x => Number(x.id) === Number(id)) || null;

  // ---------- العميل اعتمد العينة: يختار واحدة أو أكتر ← يسجّل الاعتماد بس، أو يعمل بيهم طلبية
  function sampleApproveSheet(id) {
    const x = sampleById(id);
    if (!x) return toast('طلب العينات ده مش موجود — حدّث الصفحة', 'bad');
    const sh = openSheet('✅ العميل اعتمد العينة', `<div class="note">${esc(x.customer)}${x.prospect ? ' (بيجرّب)' : ''} — علّم على العينات اللي العميل اعتمدها (واحدة أو أكتر). تقدر تعمل بيهم طلبية على طول، أو تسجّل الاعتماد بس.</div>
      <div class="list">${x.lines.map(l => `<div class="item"><label class="check-line"><input type="checkbox" data-al="${l.line_no}"${x.lines.length === 1 ? ' checked' : ''}> ${esc(l.item)}${l.code ? ' — ' + esc(l.code) : ''}${l.pebble ? ' — حصوة ' + esc(l.pebble) : ''}${l.qty ? ' — ' + esc(l.qty) : ''}</label>
        ${l.approved_at ? '<div class="item-sub">✅ اتسجل إنه اعتمدها قبل كده</div>' : ''}</div>`).join('')}</div>
      <div class="error hidden" id="apErr"></div>
      <button type="button" class="primary big" id="apOrder">📦 اعمل بيهم طلبية</button>
      <button type="button" class="good big mt12" id="apOnly">✅ سجّل الاعتماد بس</button>`);
    const b = sh.el, err = $('#apErr', b);
    b.addEventListener('change', () => err.classList.add('hidden'));
    const picked = () => $$('[data-al]', b).filter(c => c.checked).map(c => Number(c.dataset.al));
    $('#apOrder', b).onclick = () => {
      const ls = picked(); if (!ls.length) return showErr(err, 'علّم على العينات اللي العميل اعتمدها');
      sh.close(); orderFromSample(x, ls);
    };
    $('#apOnly', b).onclick = async e => {
      const btn = e.currentTarget; err.classList.add('hidden');
      const ls = picked(); if (!ls.length) return showErr(err, 'علّم على العينات اللي العميل اعتمدها');
      btn.disabled = true;
      try {
        const r = await queue('sample_approve', { sample_id: x.id, lines: ls.map(n => ({ line_no: n })) });
        if (r.error) return showErr(err, 'المصنع مقبلش: ' + r.error);
        sh.close(); render();
        toast(r === 'sent' ? '✅ اتسجل إن العميل اعتمدها — المبيعات هتشوف' : '📱 اتحفظ على الموبايل — هيتبعت لوحده أول ما النت يرجع', r === 'sent' ? 'good' : '');
      } catch (ex) { showErr(err, ex.message); }
      finally { if (btn.isConnected) btn.disabled = false; }
    };
  }
  // طلبية من العينات اللي اعتمدها: صفحة «طلب جديد» متجهزة (العميل والأصناف والكود) — يكتب الكميات بس
  function orderFromSample(x, lineNos) {
    const mine = x.customer_id && customerById(x.customer_id);
    orderDraft = { customer: x.customer_id ? (mine ? String(x.customer_id) : '') : 'new', newName: x.customer_id ? '' : x.customer, newPhone: x.customer_id ? '' : (x.phone || ''),
      newAddress: x.customer_id ? '' : (x.address || ''), note: '',                                             // (sql/064) والعنوان والحصوة من العينة
      sample_id: x.id, lines: x.lines.filter(l => lineNos.includes(Number(l.line_no))).map(l => ({ product_id: String(l.product_id), unit: 'ton', code: l.code || '', pebble: l.pebble || '', sline: l.line_no })) };
    tab = 'order'; render(); window.scrollTo(0, 0);
  }

  // ---------- مشكلة في العينة (زي «مشكلة في الطلب»): السبب لازم، والصورة اختياري
  function sampleProblemForm(id) {
    const x = sampleById(id);
    if (!x) return toast('طلب العينات ده مش موجود — حدّث الصفحة', 'bad');
    const sh = openSheet('⚠️ مشكلة في العينة', `<div class="note">${esc(x.customer)}${x.prospect ? ' (بيجرّب)' : ''} — اكتب السبب، والمبيعات هتشوفه على طول. لو عايز عينة تانية علّم عليها.</div>
      <div class="seg" id="spKind"><button type="button" data-k="wrong_color" class="on">لون غلط</button><button type="button" data-k="not_requested">مش المطلوب</button><button type="button" data-k="damaged">تالفة</button><button type="button" data-k="other">حاجة تانية</button></div>
      <h3>العينات اللي فيها المشكلة</h3>
      <div class="list">${x.lines.map(l => `<div class="item"><label class="check-line"><input type="checkbox" data-pl="${l.line_no}"${x.lines.length === 1 ? ' checked' : ''}> ${esc(l.item)}${l.code ? ' — ' + esc(l.code) : ''}${l.qty ? ' — ' + esc(l.qty) : ''}</label></div>`).join('')}</div>
      <label class="check-line mt12"><input type="checkbox" id="spRepl" checked> عايز عينة تانية</label>
      <label class="mt12">السبب<textarea id="spNote" maxlength="500" placeholder="مثلًا: اللون أغمق من المطلوب / العميل كان عايز مطفي مش لامع"></textarea></label>
      <label>صورة بالمشكلة (اختياري)<input id="spPhoto" type="file" accept="image/*"></label>
      <img id="spPrev" class="photo-prev hidden" alt="صورة المشكلة">
      <div class="error hidden" id="spErr"></div>
      <button type="button" class="primary big" id="spSend">📤 ابعت للمصنع</button>`);
    const b = sh.el;
    let kind = 'wrong_color', image = null;
    ['input', 'change'].forEach(ev => b.addEventListener(ev, () => $('#spErr', b).classList.add('hidden')));      // (اتعدّل ← رسالة الخطأ القديمة تختفي)
    $('#spKind', b).onclick = e => { const k = e.target.closest('[data-k]'); if (!k) return; kind = k.dataset.k; $$('#spKind button', b).forEach(y => y.classList.toggle('on', y === k)); };
    $('#spPhoto', b).onchange = async e => {
      const f = e.target.files && e.target.files[0]; image = null; $('#spPrev', b).classList.add('hidden');
      if (!f) return;
      try { image = await shrinkImage(f); $('#spPrev', b).src = image; $('#spPrev', b).classList.remove('hidden'); }
      catch (ex) { showErr($('#spErr', b), ex.message); e.target.value = ''; }
    };
    $('#spSend', b).onclick = async e => {
      const btn = e.currentTarget, err = $('#spErr', b); err.classList.add('hidden');
      const lines = $$('[data-pl]', b).filter(c => c.checked).map(c => ({ line_no: Number(c.dataset.pl) }));
      if (!lines.length) return showErr(err, 'علّم على العينات اللي فيها المشكلة');
      const note = $('#spNote', b).value.trim();
      if (!note) return showErr(err, 'اكتب السبب (إيه المشكلة في العينة بالظبط)');
      const payload = { sample_id: x.id, kind, replacement: $('#spRepl', b).checked, lines, note, ...(image ? { image } : {}) };
      if (!await confirmSheet('ابعت للمصنع؟', `<div class="item"><b>⚠️ ${esc(COMPLAINT_KIND[kind])}${payload.replacement ? ' — عايز عينة تانية' : ''}</b><div class="item-sub">${esc(x.customer)} — ${lines.length} عينة</div><div class="item-sub">${esc(note)}</div></div>`, '📤 ابعت')) return;
      btn.disabled = true;
      try {
        const r = await queue('complaint', payload);
        if (r.error) return showErr(err, 'المصنع مقبلهاش: ' + r.error);
        sh.close(); render();
        toast(r === 'sent' ? '✅ اتبعتت للمصنع' : '📱 اتحفظت على الموبايل — هتتبعت لوحدها أول ما النت يرجع', r === 'sent' ? 'good' : '');
      } catch (ex) { showErr(err, ex.message); }
      finally { if (btn.isConnected) btn.disabled = false; }
    };
  }
  function renderSamples(v) {
    const cards = sampleCards();
    v.innerHTML = `<h2>العينات</h2>
      <div class="note">العينات مجانية. اطلبها لعميل من عملاءك، أو لعميل لسه بيجرّب (اسمه بيتحفظ باسمك ومش لازم يتسجل غير لما يطلب منتج).
        لما العينة تجهز: «✅ العميل اعتمدها» (وتعمل بيها طلبية على طول — واحدة أو أكتر)، أو «⚠️ مشكلة في العينة» لو لونها غلط أو مش هي المطلوبة.</div>
      <button type="button" class="primary big" id="smNew">➕ طلب عينة</button>
      <h3>طلبات العينات</h3>
      <div class="list">${cards.map(sampleCardHtml).join('') || '<div class="empty">لسه مفيش طلبات عينات</div>'}</div>`;
    $('#smNew', v).onclick = () => sampleForm();
  }
  function sampleForm(pre = {}) {
    const s = st();
    const sh = openSheet('🧪 طلب عينة', `<label>العميل<select id="sfCustomer"><option value="">— اختار —</option>${s.customers.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
        <option value="new">عميل لسه بيجرّب (مش متسجل)</option></select></label>
      <div id="sfNew" class="hidden"><div class="row"><label>اسمه<input id="sfName" maxlength="120" list="sfProspects"></label><label>رقم الموبايل<input id="sfPhone" dir="ltr" inputmode="tel" maxlength="15" placeholder="01xxxxxxxxx"></label></div>
        <label>العنوان<input id="sfAddress" maxlength="300" placeholder="المحافظة / المنطقة / الشارع"></label></div>
      <div id="sfFix" class="hidden"><div class="note warn" id="sfFixNote"></div>
        <div class="row"><label id="sfFixPhoneW">رقم موبايل العميل<input id="sfFixPhone" dir="ltr" inputmode="tel" maxlength="15" placeholder="01xxxxxxxxx"></label></div>
        <label id="sfFixAddressW">عنوان العميل<input id="sfFixAddress" maxlength="300" placeholder="المحافظة / المنطقة / الشارع"></label></div>
      <datalist id="sfProspects">${(s.prospects || []).map(p => `<option value="${esc(p.name)}"></option>`).join('')}</datalist>
      <div id="sfLines"></div>
      <button type="button" class="secondary big" id="sfAdd">+ عينة تانية</button>
      <label class="mt12">ملاحظة (اختياري)<textarea id="sfNote" maxlength="500"></textarea></label>
      <div class="error hidden" id="sfErr"></div>
      <button type="button" class="primary big" id="sfSend">📤 ابعت طلب العينة</button>`);
    const b = sh.el, box = $('#sfLines', b);
    const prodOpts = '<option value="">— اختار الصنف —</option>' + s.products.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
    const addLine = () => {
      const d = document.createElement('div'); d.className = 'oline';
      d.innerHTML = `<div class="oline-head"><span data-n></span><button type="button" class="x" data-del aria-label="شيل العينة">×</button></div>
        <label>الصنف<select data-f="product">${prodOpts}</select></label>
        <div class="row"><label>الكود / اللون<input data-f="code" maxlength="60"></label><label>الكمية<input data-f="qty" maxlength="40" placeholder="علبة 1 كيلو"></label></div>
        <div class="row"><label class="narrow w-pebble">الحصوة<select data-f="pebble">${pebbleOpts('')}</select></label></div>`;   // (sql/064) زي الطلبية
      box.appendChild(d);
      $$('.oline', box).forEach((x, i) => { $('[data-n]', x).textContent = 'العينة ' + (i + 1); });
    };
    addLine();
    box.onclick = e => { if (e.target.closest('[data-del]') && $$('.oline', box).length > 1) { e.target.closest('.oline').remove(); $$('.oline', box).forEach((x, i) => { $('[data-n]', x).textContent = 'العينة ' + (i + 1); }); } };
    $('#sfAdd', b).onclick = () => { if ($$('.oline', box).length >= 30) return toast('الحد 30 عينة', 'bad'); addLine(); };
    const sel = $('#sfCustomer', b);
    // (sql/064) العميل لازم يبقى معاه موبايل وعنوان: اللي بيجرّب بيتكتب كله، والمتسجل الناقص بيتكتب هنا ويتسجل له (زي الطلبية)
    const custGap = () => { const c = sel.value && sel.value !== 'new' ? customerById(sel.value) : null;
      return c ? { c, phone: !String(c.phone || '').replace(/[^0-9]/g, ''), address: !String(c.address || '').trim() } : null; };
    sel.onchange = () => {
      $('#sfNew', b).classList.toggle('hidden', sel.value !== 'new');
      const g = custGap(), need = !!g && (g.phone || g.address);
      $('#sfFix', b).classList.toggle('hidden', !need);
      if (!need) return;
      $('#sfFixNote', b).textContent = `«${g.c.name}» ${g.phone && g.address ? 'ملوش رقم موبايل ولا عنوان' : g.phone ? 'ملوش رقم موبايل' : 'ملوش عنوان'} في المصنع — اكتبه هنا وهيتسجل للعميل مع طلب العينة.`;
      $('#sfFixPhoneW', b).classList.toggle('hidden', !g.phone); $('#sfFixAddressW', b).classList.toggle('hidden', !g.address);
    };
    $('#sfName', b).oninput = () => { const p = (s.prospects || []).find(x => x.name === $('#sfName', b).value.trim()); if (!p) return;
      if (p.phone && !$('#sfPhone', b).value) $('#sfPhone', b).value = p.phone; if (p.address && !$('#sfAddress', b).value) $('#sfAddress', b).value = p.address; };
    if (pre.customer_id) sel.value = String(pre.customer_id);
    if (pre.prospect) { sel.value = 'new'; $('#sfName', b).value = pre.prospect.name || ''; $('#sfPhone', b).value = pre.prospect.phone || ''; $('#sfAddress', b).value = pre.prospect.address || ''; }
    sel.onchange();
    $('#sfSend', b).onclick = async e => {
      const btn = e.currentTarget, err = $('#sfErr', b); err.classList.add('hidden');
      const payload = { lines: [] };
      let who;
      if (!sel.value) return showErr(err, 'اختار العميل');
      if (sel.value === 'new') {
        // (sql/064) الاسم ورقم الموبايل والعنوان إجباري
        const nm = $('#sfName', b).value.trim().replace(/\s+/g, ' '), ph = normDigits($('#sfPhone', b).value).replace(/[^0-9]/g, ''), ad = $('#sfAddress', b).value.trim().replace(/\s+/g, ' ');
        if (nm.length < 2) return showErr(err, 'اكتب اسم العميل');
        if (!ph) return showErr(err, 'اكتب رقم موبايل العميل');
        if (ph.length < 10 || ph.length > 15) return showErr(err, 'رقم موبايل العميل مش مظبوط (من 10 لـ15 رقم)');
        if (ad.length < 3) return showErr(err, 'اكتب عنوان العميل');
        payload.prospect_name = nm; payload.prospect_phone = ph; payload.prospect_address = ad; who = nm + ' (بيجرّب)';
      } else {
        payload.customer_id = Number(sel.value); who = (customerById(sel.value) || {}).name;
        const g = custGap();
        if (g && g.phone) {
          const ph = normDigits($('#sfFixPhone', b).value).replace(/[^0-9]/g, '');
          if (!ph) return showErr(err, `اكتب رقم موبايل «${who}»`);
          if (ph.length < 10 || ph.length > 15) return showErr(err, 'رقم موبايل العميل مش مظبوط (من 10 لـ15 رقم)');
          payload.customer_phone = ph;
        }
        if (g && g.address) {
          const ad = $('#sfFixAddress', b).value.trim().replace(/\s+/g, ' ');
          if (ad.length < 3) return showErr(err, `اكتب عنوان «${who}»`);
          payload.customer_address = ad;
        }
      }
      for (const [i, d] of $$('.oline', box).entries()) {
        const pid = $('[data-f=product]', d).value;
        if (!pid) return showErr(err, `العينة ${i + 1}: اختار الصنف`);
        const code = $('[data-f=code]', d).value.trim(), q = $('[data-f=qty]', d).value.trim(), pebble = $('[data-f=pebble]', d).value;
        payload.lines.push({ product_id: Number(pid), ...(code ? { code } : {}), ...(q ? { qty: q } : {}), ...(pebble ? { pebble } : {}) });
      }
      const note = $('#sfNote', b).value.trim(); if (note) payload.note = note;
      if (!await confirmSheet('ابعت طلب العينة؟', `<div class="item"><b>${esc(who)}</b><ul class="lines">${payload.lines.map(l => `<li>${esc(productName(l.product_id))}${l.code ? ' — ' + esc(l.code) : ''}${l.pebble ? ' — حصوة ' + esc(l.pebble) : ''}${l.qty ? ' — ' + esc(l.qty) : ''}</li>`).join('')}</ul></div>`, '📤 ابعت')) return;
      btn.disabled = true;
      try {
        const r = await queue('sample', payload);
        if (r.error) return showErr(err, 'المصنع مقبلش: ' + r.error);
        // (الموبايل / العنوان اللي اتكتب للعميل ← ميتسألش تاني لحد ما بيانات المصنع تتحدّث)
        const cu = payload.customer_id && customerById(payload.customer_id);
        if (cu) { if (payload.customer_phone) cu.phone = payload.customer_phone; if (payload.customer_address) cu.address = payload.customer_address; }
        sh.close(); tab = 'samples'; render();
        toast(r === 'sent' ? '✅ طلب العينة اتبعت للمصنع' : '📱 اتحفظ على الموبايل — هيتبعت لوحده أول ما النت يرجع', r === 'sent' ? 'good' : '');
      } catch (ex) { showErr(err, ex.message); }
      finally { if (btn.isConnected) btn.disabled = false; }
    };
  }

  // ---------- بلاغات التحصيل
  const COL_STATE = { pending: ['مستني تأكيد الخزنة', 'warn'], confirmed: ['اتأكد', 'good'], rejected: ['مش واصل', 'bad'] };
  // (sql/039) الشيك: مع المندوب لحد ما الخزنة تستلمه ← تحت التحصيل ← اتصرف / ارتد / اترجع
  const CHEQUE_STAGE = { pending: ['🧾 في الخزنة — تحت التحصيل', 'good'], cleared: ['✅ الشيك اتصرف', 'good'], bounced: ['⚠️ الشيك ارتد', 'bad'], returned: ['الشيك اترجع للعميل', 'gray'] };
  const colStage = c => c.status === 'confirmed' && c.reversed ? ['اتلغى التوريد (تصحيح من المصنع)', 'bad']
    : c.method === 'cheque' && c.status === 'pending' ? ['مستني الخزنة تستلم الشيك', 'warn']
    : c.method === 'cheque' && c.status === 'confirmed' ? CHEQUE_STAGE[c.cheque_status] || COL_STATE.confirmed
    : COL_STATE[c.status] || [c.status, ''];
  const colMethod = c => c.method === 'cash' ? 'نقدي معايا' : c.method === 'cheque' ? `شيك${c.cheque_no ? ' رقم ' + c.cheque_no : ''}${c.cheque_bank ? ' — ' + c.cheque_bank : ''}${c.cheque_due ? ' — ميعاده ' + fmtDate(c.cheque_due) : ''}`
    : 'تحويل' + (c.account ? ' على «' + c.account + '»' : '');
  function collectionCards() {
    const s = st(); if (!s) return [];
    const out = outbox().filter(x => x.kind === 'collection'), known = new Set(s.collections.map(c => c.uid));
    const inbox = (data.inbox || []).filter(i => i.kind === 'collection' && !known.has(i.uid) && !out.some(x => x.uid === i.uid));
    const acc = id => (s.accounts.find(a => Number(a.id) === Number(id)) || {}).name;
    const chq = p => ({ cheque_no: p.cheque_no, cheque_bank: p.cheque_bank, cheque_due: p.cheque_due });
    return [
      ...out.map(o => ({ at: o.created_at, customer: (customerById(o.payload.customer_id) || {}).name, amount: o.payload.amount, method: o.payload.method, account: acc(o.payload.account_id), ...chq(o.payload),
        target: colTarget(o.payload), stage: o.state === 'failed' ? ['مقبلش: ' + o.error, 'bad'] : ['على الموبايل — لسه متبعتش', 'gray'], out: o })),
      ...inbox.map(i => ({ at: i.created_at, customer: (customerById(i.payload.customer_id) || {}).name, amount: i.payload.amount, method: i.payload.method, account: acc(i.payload.account_id), ...chq(i.payload || {}),
        target: colTarget(i.payload), stage: i.error ? ['مقبلش: ' + i.error, 'bad'] : ['اتبعت — مستني المصنع يستلمه', 'gray'] })),
      ...s.collections.map(c => ({ at: c.created_at, customer: c.customer, amount: c.amount, method: c.method, account: c.account, ...chq(c),
        target: c.on_opening && !c.doc_number ? 'رصيد قديم' : c.doc_number ? 'فاتورة ' + c.doc_number : '',
        stage: colStage(c),
        extra: c.status === 'confirmed' && Number(c.confirmed_amount) !== Number(c.amount) ? 'وصل ' + money(c.confirmed_amount) : c.status === 'rejected' ? c.note : c.status === 'confirmed' && c.note ? c.note : '' })),
    ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  // البلاغ على إيه: «فاتورة N» أو «رصيد قديم»
  const colTarget = p => {
    if (!p) return '';
    if (p.opening) return 'رصيد قديم';
    if (!p.doc_id) return '';
    const c = customerById(p.customer_id), v = ((c && c.invoices) || []).find(x => Number(x.id) === Number(p.doc_id)) || ((st() && st().docs) || []).find(x => Number(x.id) === Number(p.doc_id));
    return v ? 'فاتورة ' + v.number : 'فاتورة';
  };
  const collectionCardHtml = c => `<div class="item"><div class="item-head"><b>${esc(c.customer || '—')}</b><span class="chip ${c.stage[1]}">${esc(c.stage[0])}</span></div>
    <div class="item-sub">${moneyHtml(normDigits(c.amount))}${c.target ? ' — ' + esc(c.target) : ''} — ${esc(colMethod(c))} — ${esc(fmtDateTime(c.at))}</div>
    ${c.extra ? `<div class="item-sub">${esc(c.extra)}</div>` : ''}
    ${c.out && c.out.state === 'failed' ? `<div class="actions"><button type="button" class="danger" data-drop="${esc(c.out.uid)}">امسحه</button></div>` : ''}</div>`;
  // النقدي اللي معايا ولسه متسلمش (عهدة)
  const cashWithMe = () => collectionCards().filter(c => c.method === 'cash' && !/مقبلش|اتأكد|مش واصل/.test(c.stage[0])).reduce((s, c) => s + Number(normDigits(c.amount)), 0);

  // ---------- الشاشات
  function render() {
    paintHeader();
    const v = $('#view');
    if (!data) { v.innerHTML = '<div class="empty">⏳ بيحمّل…</div>'; return; }
    if (!st()) { v.innerHTML = '<div class="note bad">حسابك متوقف من المصنع أو لسه متجهزش — كلّم المصنع.</div>'; return; }
    v.onclick = null;                    // (كل شاشة بتحط بتاعتها)
    ({ home: renderHome, order: renderOrder, samples: renderSamples, customers: renderCustomers, prices: renderPrices, month: renderMonth })[tab](v);
  }
  // (الطلب اللي بيتكتب بيفضل محفوظ لو راح يبص على الأسعار ورجع — لحد ما يتبعت أو «ابدأ من جديد»)
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; render(); window.scrollTo(0, 0); });
  $('#refreshBtn').addEventListener('click', async () => { const b = $('#refreshBtn'); b.disabled = true; try { await sendOutbox(); await loadState(); toast(online ? '✅ اتحدّث' : '📵 مفيش نت'); updateAt = 0; checkUpdate(); } finally { b.disabled = false; } });
  // (الأزرار اللي جوه الكروت — في الصفحة نفسها وفي الشيت اللي بيطلع من تحت)
  async function cardClick(e) {
    const d = e.target.closest('[data-drop]');
    if (d) { if (await confirmSheet('مسح', 'تمسح الحاجة دي من الموبايل؟ (مبتتبعتش)', 'امسح', 'danger')) { dropOut(d.dataset.drop); render(); } return; }
    const k = e.target.closest('[data-complain]');
    if (k) return complaintForm(Number(k.dataset.complain));
    const rf = e.target.closest('[data-retform]'); if (rf) return returnForm(Number(rf.dataset.retform));      // (sql/065)
    const ap = e.target.closest('[data-sapprove]'); if (ap) return sampleApproveSheet(Number(ap.dataset.sapprove));
    const sp = e.target.closest('[data-sproblem]'); if (sp) return sampleProblemForm(Number(sp.dataset.sproblem));
    const qs = e.target.closest('[data-qsend]'); if (qs) return quoteSend(Number(qs.dataset.qsend));
    const qc = e.target.closest('[data-qconfirm]'); if (qc) return quoteConfirm(Number(qc.dataset.qconfirm));
  }
  $('#view').addEventListener('click', cardClick);
  $('#sheetRoot').addEventListener('click', e => { if (e.target.closest('[data-drop], [data-complain], [data-retform], [data-sapprove], [data-sproblem], [data-qsend], [data-qconfirm]')) cardClick(e); });

  function renderHome(v) {
    const s = st(), orders = orderCards(), cols = collectionCards(), ks = complaintCards(), rts = returnCards();
    const debt = s.customers.reduce((t, c) => t + Math.max(0, Number(c.balance)), 0);
    const waiting = orders.filter(c => !['good', 'bad'].includes(c.stage[1])).length;      // (لسه مخرجتش ومش ملغية)
    const ready = (s.samples || []).filter(x => x.status === 'ready').length;
    const openKs = ks.filter(k => !['good', 'bad'].includes(k.stage[1]));
    v.innerHTML = `${ready ? `<button type="button" class="note good big-note" data-go="samples">🧪 فيه ${ready} طلب عينات جاهز — اضغط هنا</button>` : ''}
      <div class="cards">
        <div class="card"><small>عملائي</small><strong>${s.customers.length}</strong></div>
        <div class="card"><small>مديونية عملائي</small><strong>${moneyHtml(debt)}</strong></div>
        <div class="card${cashWithMe() ? ' warn' : ''}"><small>نقدي معايا لسه متسلمش</small><strong>${moneyHtml(cashWithMe())}</strong></div>
        <div class="card"><small>طلبات لسه مخرجتش</small><strong>${waiting}</strong></div>
      </div>
      <div class="actions top0"><button type="button" class="primary" data-go="order">➕ طلب جديد</button><button type="button" class="good" data-col>💵 بلّغ عن تحصيل</button></div>
      <h3>طلباتي وطلبات عملائي</h3>
      <div class="list">${orders.slice(0, 20).map(orderCardHtml).join('') || '<div class="empty">لسه مفيش طلبات</div>'}</div>
      ${ks.length ? `<h3>الشكاوى وطلبات الاستبدال${openKs.length ? ` (${openKs.length} مفتوحة)` : ''}</h3><div class="list">${ks.slice(0, 10).map(complaintCardHtml).join('')}</div>` : ''}
      ${rts.length ? `<h3>↩️ المرتجعات</h3><div class="list">${rts.slice(0, 10).map(returnCardHtml).join('')}</div>` : ''}
      <h3>بلاغات التحصيل</h3>
      <div class="list">${cols.slice(0, 15).map(collectionCardHtml).join('') || '<div class="empty">لسه مفيش بلاغات</div>'}</div>`;
    $$('[data-go]', v).forEach(b => { b.onclick = () => { tab = b.dataset.go; render(); window.scrollTo(0, 0); }; });
    $('[data-col]', v).onclick = () => collectionForm(null);
  }

  // (sql/084) موقع العميل: لينك خرائط (ولو جوه كلام) أو «خط العرض,خط الطول» ← لينك، وغير كده null (نفس فحص المصنع _map_url)
  function mapUrl(v) {
    const t = String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/،/g, ',').trim();
    const c = /^\(?\s*(-?\d{1,2}(?:\.\d{1,12})?)\s*,\s*(-?\d{1,3}(?:\.\d{1,12})?)\s*\)?$/.exec(t);
    if (c) return Math.abs(c[1]) <= 90 && Math.abs(c[2]) <= 180 ? `https://www.google.com/maps?q=${c[1]},${c[2]}` : null;
    for (const x of t.match(/https?:\/\/[^\s<>"'`]+/gi) || []) {
      const u = x.replace(/^http:/i, 'https:');
      if (u.length <= 1000 && /^https:\/\/(maps\.google\.(com|co)(\.[a-z]{2})?([/?].*)?|(www\.)?google\.(com|co)(\.[a-z]{2})?\/maps([/?].*)?|maps\.app\.goo\.gl\/.+|goo\.gl\/maps\/.+|maps\.apple\.com([/?].*)?|maps\.apple\/.+)$/i.test(u)) return u;
    }
    return null;
  }
  const gpsNow = () => new Promise((res, rej) => {
    if (!navigator.geolocation || !window.isSecureContext) return rej(new Error('الموبايل مش سامح بتحديد الموقع من هنا — افتح الخرائط وانسخ الموقع'));
    navigator.geolocation.getCurrentPosition(p => res(`https://www.google.com/maps?q=${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`),
      e => rej(new Error(e.code === 1 ? 'اسمح للصفحة بالموقع من إعدادات المتصفح' : 'مقدرتش أحدد الموقع — اتأكد إن الـGPS شغال وجرّب تاني')), { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 });
  });

  // ---------- طلب جديد
  function renderOrder(v) {
    const s = st();
    let fresh = !orderDraft;
    const d = orderDraft || { customer: '', lines: [{}], note: '' };
    // «طلب» ← المبيعات تتابعه. «عرض سعر» ← بأسعار القائمة بيتعتمد لوحده (sql/085 — مش من العينات)، وسعر متغيّر أو خصم ← مدير الحسابات والمالية الأول (sql/087)
    let kind = d.sample_id ? 'order' : d.kind === 'quote' ? 'quote' : 'order';
    v.innerHTML = `<h2>طلب جديد</h2>
      ${d.sample_id ? `<div class="note good">🧪 طلبية من العينات اللي العميل اعتمدها (طلب عينات رقم ${esc(d.sample_id)}) — الأصناف والكود متكتبين، اكتب الكمية لكل صنف (بالطن أو بالعبوة). الأصناف دي هتتسجل إن العميل اعتمدها.</div>`
        : '<div class="seg" id="ofKind"><button type="button" data-k="order">📥 طلب (المبيعات تتابعه)</button><button type="button" data-k="quote">🧾 عرض سعر للعميل</button></div>'}
      <div class="note" id="ofKindNote"></div>
      <label>العميل<select id="ofCustomer"><option value="">— اختار العميل —</option>
        ${s.customers.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}<option value="new">+ عميل جديد</option></select></label>
      <div id="ofNew" class="hidden"><div class="row"><label>اسم العميل الجديد<input id="ofNewName" maxlength="120" list="ofProspects"></label><label>رقم الموبايل<input id="ofNewPhone" dir="ltr" inputmode="tel" maxlength="15" placeholder="01xxxxxxxxx"></label></div>
        <label>العنوان<input id="ofNewAddress" maxlength="300" placeholder="المحافظة / المنطقة / الشارع"></label></div>
      <div id="ofFix" class="hidden"><div class="note warn" id="ofFixNote"></div>
        <div class="row"><label id="ofFixPhoneW">رقم موبايل العميل<input id="ofFixPhone" dir="ltr" inputmode="tel" maxlength="15" placeholder="01xxxxxxxxx"></label></div>
        <label id="ofFixAddressW">عنوان العميل<input id="ofFixAddress" maxlength="300" placeholder="المحافظة / المنطقة / الشارع"></label></div>
      <div id="ofLocBox" class="hidden"><label>📍 موقع العميل (اختياري)<input id="ofLoc" dir="ltr" maxlength="1500" placeholder="الصق لينك الموقع هنا"></label>
        <div class="actions loc-actions"><button type="button" class="secondary" id="ofLocMe">📍 أنا عنده دلوقتي</button><button type="button" class="secondary" id="ofLocPaste">📋 لصق</button><button type="button" class="secondary" id="ofLocMap">🗺️ خرائط جوجل</button></div></div>
      <datalist id="ofProspects">${(s.prospects || []).map(p => `<option value="${esc(p.name)}"></option>`).join('')}</datalist>
      <datalist id="pkTypes"><option value="شكارة"></option><option value="بستلة"></option><option value="جالون"></option><option value="برميل"></option><option value="كرتونة"></option></datalist>
      <div id="ofLines"></div>
      <button type="button" class="secondary big" id="ofAdd">+ صنف تاني</button>
      <label class="mt12"><span id="ofNoteLbl"></span><textarea id="ofNote" maxlength="500"></textarea></label>
      <label class="hidden" id="ofDiscBox">خصم على العرض كله بالجنيه (اختياري)<input id="ofDisc" inputmode="decimal" dir="ltr" maxlength="14" placeholder="0"></label>
      <label class="check-line hidden" id="ofTaxBox"><input type="checkbox" id="ofTax"> <span>ضريبية (+14% ضريبة القيمة المضافة)</span></label>
      <div class="total"><span id="ofTotalLbl">تقريبًا (حسب القائمة)</span><b id="ofTotal">—</b></div>
      <div class="error hidden" id="ofErr"></div>
      <button type="button" class="primary big" id="ofSend">📤 ابعت الطلب</button>
      <button type="button" class="link mt12" id="ofReset">🗑️ ابدأ من جديد</button>`;
    const box = $('#ofLines', v);
    const products = s.products;
    const prodOpts = sel => '<option value="">— اختار الصنف —</option>' + products.map(p => `<option value="${p.id}"${Number(p.id) === Number(sel) ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
    const prodOf = div => products.find(p => Number(p.id) === Number($('[data-f=product]', div).value));
    // (sql/087) المصنع بيقبل تغيير السعر والتسعير بالطن
    const canEdit = () => kind === 'quote' && !!s.quote_edit;
    // السعر بالطن ولا بالعبوة: زي الكمية لحد ما المندوب يختار (وصنف ملوش سعر طن ← بالعبوة)
    const basisOf = (div, p) => div.dataset.price || (div.dataset.unit === 'ton' && !(p && !p.ton && p.packages.length) ? 'ton' : 'package');
    // سعر القائمة (قرش أو null) للتسعير والعبوة المختارين
    const codeIn = div => $('[data-f=code]', div).value.trim();
    const listOf = (div, p) => {
      const tonP = p.ton ? parseScaled(String(p.ton.price), 2) : null, pk = $('[data-f=pk]', div).value, x0 = pk === 'other' ? null : p.packages[Number(pk)];
      const cp = colorPrice(p, codeIn(div), basisOf(div, p), x0 ? x0.type : $('[data-f=ptype]', div).value, parseScaled(x0 ? String(Number(x0.weight)) : $('[data-f=weight]', div).value, 3));
      if (cp != null) return cp;                                             // (sql/091) سعر اللون
      if (basisOf(div, p) === 'ton') return tonP;
      if (pk !== 'other') { const x = p.packages[Number(pk)]; return x ? parseScaled(String(x.price), 2) : null; }
      const w = parseScaled($('[data-f=weight]', div).value, 3);
      return tonP != null && w != null && w > 0n ? (tonP * w + 500000n) / 1000000n : null;
    };
    const perText = (div, p) => { if (basisOf(div, p) === 'ton') return 'للطن'; const pk = $('[data-f=pk]', div).value, t = pk === 'other' ? $('[data-f=ptype]', div).value.trim() : (p.packages[Number(pk)] || {}).type; return 'لل' + (t || 'عبوة'); };
    // خانة السعر: بتتملي من القائمة كل ما الصنف أو العبوة أو طريقة التسعير تتغيّر، واللي المندوب كتبه بيفضل غير كده
    const paintPrice = div => {
      const p = prodOf(div), on = canEdit();
      if (p) [...$('[data-f=pk]', div).options].forEach(o => { const x = p.packages[Number(o.value)]; if (!x) return;   // (sql/091) السعر في القايمة بسعر اللون
        const cp = colorPrice(p, codeIn(div), 'package', x.type, parseScaled(String(Number(x.weight)), 3)), t = `${x.type} ${qty(x.weight)} كجم — ${money(cp != null ? scaledToString(cp, 2) : x.price)}`; if (o.textContent !== t) o.textContent = t; });
      $('[data-pbox]', div).classList.toggle('hidden', !on); $('[data-pseg]', div).classList.toggle('hidden', !on); $('[data-qlbl]', div).classList.toggle('hidden', !on);
      if (!on) { $('[data-hint]', div).classList.remove('changed'); return; }
      const b = basisOf(div, p), inp = $('[data-f=price]', div);
      $$('[data-pb]', div).forEach(x => x.classList.toggle('on', x.dataset.pb === b));
      $('[data-plbl]', div).textContent = b === 'ton' ? 'سعر الطن (ج.م)' : 'سعر العبوة (ج.م)';
      const list = p ? listOf(div, p) : null, pk = $('[data-f=pk]', div).value;
      const key = p ? [p.id, b, b === 'ton' ? '' : pk === 'other' ? 'w' + $('[data-f=weight]', div).value : pk, colorOf(p, codeIn(div)) ? codeKey(codeIn(div)) : ''].join('|') : '';
      if (div.dataset.pkey !== key) { if (div.dataset.pkey !== undefined || !inp.value) inp.value = list != null ? String(Number(scaledToString(list, 2))) : ''; div.dataset.pkey = key; }
      const v = parseScaled(inp.value, 2), hint = $('[data-hint]', div), changed = !!p && v != null && v !== list;
      hint.classList.toggle('changed', changed);
      if (p && colorMissing(p, codeIn(div))) { hint.classList.add('changed'); hint.textContent = codeIn(div) ? `⚠️ الكود «${codeIn(div)}» مش متسجل في ألوان الصنف — العرض هيروح للمدير` : '⚠️ اكتب كود اللون'; return; }
      hint.textContent = !p ? '' : list == null ? '⚠️ ملوش سعر في القائمة — اكتب السعر، والمدير أو المالية يوافق' : changed ? `سعر القائمة ${money(scaledToString(list, 2))} — السعر اتغيّر` : `سعر ${colorOf(p, codeIn(div)) ? 'اللون ' + colorOf(p, codeIn(div)).code : 'القائمة'} ${perText(div, p)}: ${money(scaledToString(list, 2))}`;
    };
    const paintLine = div => {
      const p = prodOf(div), unit = div.dataset.unit || 'ton';
      $$('[data-u]', div).forEach(b => b.classList.toggle('on', b.dataset.u === unit));
      $('[data-box=ton]', div).classList.toggle('hidden', unit !== 'ton');
      $('[data-box=package]', div).classList.toggle('hidden', unit !== 'package');
      // (الصنف اتغير ← العبوة بترجع لأول عبوة في قائمة أسعاره)
      const pid = p ? String(p.id) : '', same = div.dataset.pid === pid;
      if (!same || !$('datalist', div).children.length) $('datalist', div).innerHTML = ((p && p.colors) || []).map(c => `<option value="${esc(c.code)}"></option>`).join('');
      $('[data-clbl]', div).textContent = p && p.colors_required ? 'كود اللون' : 'الكود / اللون (اختياري)';
      div.dataset.pid = pid;
      const pk = $('[data-f=pk]', div), cur = same ? pk.value : '';
      const list = p ? p.packages : [];
      // (عرض السعر بأسعار القائمة بس ← «عبوة تانية» بس لو ليه سعر طن: سعرها = سعر الطن × وزنها)
      // (sql/062) العبوة ووزنها إجباري حتى بالطن — الطن بيتحوّل لعدد عبوات
      const other = kind !== 'quote' || canEdit() || (p && p.ton);
      pk.innerHTML = list.map((x, i) => `<option value="${i}">${esc(x.type)} ${qty(x.weight)} كجم — ${esc(money(x.price))}</option>`).join('') + (other ? '<option value="other">عبوة تانية…</option>' : '');
      pk.value = [...pk.options].some(o => o.value === cur) ? cur : (list.length ? '0' : other ? 'other' : '');
      $('[data-other]', div).classList.toggle('hidden', pk.value !== 'other');
      $('[data-hint]', div).textContent = !p ? '' : kind === 'quote' && !list.length && !p.ton ? '⚠️ ملوش سعر في القائمة — اعمله «طلب»' : unit === 'ton' ? (p.ton ? `سعر الطن في القائمة: ${money(p.ton.price)} — اختار العبوة ووزنها` : 'اختار العبوة ووزنها — الطن بيتحسب عبوات')
        : kind === 'quote' && !list.length && !p.ton ? '⚠️ ملوش سعر في القائمة — اعمله «طلب»' : '';
      paintPrice(div);
    };
    let codesNo = 0;
    const addLine = (l = {}) => {
      const div = document.createElement('div');
      div.className = 'oline'; div.dataset.unit = l.unit || 'ton'; const codesId = 'olc' + (++codesNo);
      if (l.price_by) div.dataset.price = l.price_by;
      if (l.sline) div.dataset.sline = l.sline;                              // (الصنف ده من عينة العميل اعتمدها)
      div.innerHTML = `<div class="oline-head"><span><span data-n></span>${l.sline ? ' <span class="chip good" data-schip>🧪 من العينة</span>' : ''}</span><button type="button" class="x" data-del aria-label="شيل الصنف">×</button></div>
        <label>الصنف<select data-f="product">${prodOpts(l.product_id)}</select></label>
        <div class="row segs"><div class="hidden" data-pseg><small>السعر</small><div class="seg"><button type="button" data-pb="ton">بالطن</button><button type="button" data-pb="package">بالعبوة</button></div></div>
          <div><small class="hidden" data-qlbl>الكمية</small><div class="seg"><button type="button" data-u="ton">بالطن</button><button type="button" data-u="package">بالعبوة</button></div></div></div>
        <div class="row"><label>العبوة<select data-f="pk"></select></label>
          <label class="narrow w-count" data-box="package">العدد<input data-f="count" inputmode="numeric" dir="ltr" value="${esc(l.count || '')}"></label>
          <label class="narrow w-count" data-box="ton">الكمية (طن)<input data-f="tons" inputmode="decimal" dir="ltr" value="${esc(l.tons || '')}" placeholder="1.5"></label></div>
        <div class="row hidden" data-other><label>نوع العبوة<input data-f="ptype" list="pkTypes" maxlength="30" value="${esc(l.ptype || '')}"></label><label>الوزن (كجم)<input data-f="weight" inputmode="decimal" dir="ltr" value="${esc(l.weight || '')}"></label></div>
        <div class="hint" data-conv></div>
        <label class="hidden" data-pbox><span data-plbl></span><input data-f="price" inputmode="decimal" dir="ltr" maxlength="14" value="${esc(l.price || '')}"></label>
        <div class="hint" data-hint></div>
        <div class="row"><label><span data-clbl></span><input data-f="code" list="${codesId}" autocomplete="off" maxlength="60" value="${esc(l.code || '')}"><datalist id="${codesId}"></datalist></label>
          <label class="narrow w-pebble">الحصوة<select data-f="pebble">${pebbleOpts(l.pebble || '')}</select></label></div>`;
      box.appendChild(div);
      if (l.pkey && l.price) div.dataset.pkey = l.pkey;                       // (سعر متغيّر من اللي كان بيكتبه ← بيفضل)
      const pkey = div.dataset.pkey, pval = l.price || '';
      paintLine(div);
      if (l.pk != null && [...$('[data-f=pk]', div).options].some(o => o.value === String(l.pk))) { $('[data-f=pk]', div).value = String(l.pk); paintLine(div); }
      if (pkey && div.dataset.pkey === pkey) { $('[data-f=price]', div).value = pval; paintPrice(div); }
      number();
    };
    const number = () => $$('.oline', box).forEach((d, i) => { $('[data-n]', d).textContent = 'الصنف ' + (i + 1); });
    // سطر ← { ok, line (للإرسال), est (قرش أو null), bad }
    const readLine = div => {
      const p = prodOf(div), unit = div.dataset.unit;
      if (!p) return { bad: 'اختار الصنف' };
      const code = (colorOf(p, codeIn(div)) || { code: codeIn(div) }).code, pebble = $('[data-f=pebble]', div).value;
      const extra = { ...(code ? { code } : {}), ...(pebble ? { pebble } : {}), ...(div.dataset.sline ? { sample_line_no: Number(div.dataset.sline) } : {}) };
      // (sql/062) كل صنف بالعبوة ووزنها — حتى بالطن (الطن بيتحوّل لعدد عبوات بالتقريب لفوق)
      const pk = $('[data-f=pk]', div).value, tonP = p.ton ? parseScaled(String(p.ton.price), 2) : null, ed = canEdit();
      if (pk === '') return { bad: kind === 'quote' ? `«${p.name}» ملوش سعر في القائمة — اعمله «طلب»` : 'اختار العبوة' };
      let tp, w, each;                                                         // w = الوزن بالكيلو (3 كسور)، each = سعر العبوة بالقرش أو null
      if (pk !== 'other') { const x = p.packages[Number(pk)]; tp = x.type; w = parseScaled(String(Number(x.weight)), 3); each = parseScaled(String(x.price), 2); }
      else {
        tp = $('[data-f=ptype]', div).value.trim(); w = parseScaled($('[data-f=weight]', div).value, 3);
        if (!tp) return { bad: 'اكتب نوع العبوة' };
        if (w == null || w <= 0n) return { bad: 'اكتب وزن العبوة' };
        each = tonP != null ? (tonP * w + 500000n) / 1000000n : null;          // (زي المصنع: سعر الطن × الوزن)
      }
      each = colorPrice(p, code, 'package', tp, w) ?? each;                    // (sql/091)
      const miss = kind === 'quote' && colorMissing(p, code);
      if (kind === 'quote' && miss && !code) return { bad: `«${p.name}»: اكتب كود اللون` };
      if (kind === 'quote' && !ed && each == null) return { bad: `«${p.name}» ملوش سعر في القائمة — اعمله «طلب»` };
      let cnt, conv = '', t = null, own = {}, edited = false;
      if (ed) {                                                                // (sql/087) السعر بيتبعت بس لو مختلف عن القائمة
        const list = listOf(div, p), v = parseScaled($('[data-f=price]', div).value, 2);
        if (v == null || v <= 0n) return { bad: 'اكتب السعر' };
        each = v; edited = v !== list || miss; if (v !== list) own = { price: scaledToString(v, 2) };
        if (basisOf(div, p) === 'ton') {
          let kg;
          if (unit === 'ton') { kg = parseScaled($('[data-f=tons]', div).value, 6); if (kg == null || kg <= 0n) return { bad: 'اكتب الكمية بالطن' }; cnt = (kg + w - 1n) / w; conv = `${cnt * w === kg ? '=' : 'حوالي'} ${cnt} ${tp} × ${qty(scaledToString(w, 3))} كجم`; }
          else { cnt = parseScaled($('[data-f=count]', div).value, 0); if (cnt == null || cnt <= 0n) return { bad: 'اكتب عدد العبوات' }; kg = cnt * w; conv = `= ${qty(scaledToString(kg, 6))} طن`; }
          return { line: { product_id: p.id, unit: 'ton', quantity_kg: scaledToString(kg, 3), package_type: tp, weight: String(Number(scaledToString(w, 3))), ...own, ...extra }, est: (kg * v + 500000n) / 1000000n, conv, edited };
        }
      }
      if (unit === 'ton') {
        t = parseScaled($('[data-f=tons]', div).value, 6);             // طن بـ6 كسور = كيلو بـ3 (زي الوزن)
        if (t == null || t <= 0n) return { bad: 'اكتب الكمية بالطن' };
        cnt = (t + w - 1n) / w;
        conv = `= ${cnt} ${tp} × ${qty(scaledToString(w, 3))} كجم${cnt * w !== t ? ` (${qty(scaledToString(cnt * w, 6))} طن)` : ''}`;
      } else {
        cnt = parseScaled($('[data-f=count]', div).value, 0);
        if (cnt == null || cnt <= 0n) return { bad: 'اكتب عدد العبوات' };
      }
      return { line: { product_id: p.id, unit: 'package', package_type: tp, weight: String(Number(scaledToString(w, 3))), count: cnt.toString(), ...own, ...extra },
        est: each != null ? cnt * each : null, conv, edited };
    };
    const isTax = () => kind === 'quote' && $('#ofTax', v).checked;
    const discOf = () => canEdit() ? parseScaled($('#ofDisc', v).value.trim() || '0', 2) : 0n;       // (null = مش مكتوب صح)
    const recalc = () => {
      let total = 0n, any = false, unknown = false, ask = false;
      for (const div of $$('.oline', box)) { paintPrice(div); const r = readLine(div); $('[data-conv]', div).textContent = r.conv || ''; ask = ask || !!r.edited; if (r.est != null) { total += r.est; any = true; } else if (!r.bad) unknown = true; }
      const disc = discOf() || 0n; if (disc > 0n) { ask = true; total = total > disc ? total - disc : 0n; }
      if (canEdit()) paintAsk(ask);
      if (isTax()) total += (total * 14n + 50n) / 100n;                      // (زي المصنع: 14% على الإجمالي، بالقرش)
      $('#ofTotal', v).textContent = any ? money(scaledToString(total, 2)) + (unknown ? ' + أصناف سعرها من المصنع' : '') : '—';
      orderDraft = snapshot();
      if (fresh) { fresh = false; blankDraft = JSON.stringify(orderDraft); }
    };
    // (sql/062) العميل لازم يبقى معاه موبايل وعنوان: الجديد بيتكتب كله، والموجود الناقص بيتكتب هنا ويتسجل للعميل
    const custGap = () => { const cv = $('#ofCustomer', v).value, c = cv && cv !== 'new' ? customerById(cv) : null;
      return c ? { c, phone: !String(c.phone || '').replace(/[^0-9]/g, ''), address: !String(c.address || '').trim() } : null; };
    let locFor = null;                                                      // (الموقع المتسجل للعميل بيتكتب لوحده لما يتختار)
    const savedLoc = () => { const cv = $('#ofCustomer', v).value, c = cv && cv !== 'new' ? customerById(cv) : null; return (c && c.location) || ''; };
    const paintCust = () => {
      const lc = $('#ofCustomer', v).value;
      $('#ofLocBox', v).classList.toggle('hidden', !lc);
      if (locFor !== null && locFor !== lc) $('#ofLoc', v).value = savedLoc();
      locFor = lc;
      $('#ofNew', v).classList.toggle('hidden', $('#ofCustomer', v).value !== 'new');
      const g = custGap(), need = !!g && (g.phone || g.address);
      $('#ofFix', v).classList.toggle('hidden', !need);
      if (!need) return;
      $('#ofFixNote', v).textContent = `«${g.c.name}» ${g.phone && g.address ? 'ملوش رقم موبايل ولا عنوان' : g.phone ? 'ملوش رقم موبايل' : 'ملوش عنوان'} في المصنع — اكتبه هنا وهيتسجل للعميل مع الطلب.`;
      $('#ofFixPhoneW', v).classList.toggle('hidden', !g.phone); $('#ofFixAddressW', v).classList.toggle('hidden', !g.address);
    };
    // (sql/087) سعر متغيّر أو خصم ← مدير الحسابات والمالية، وأول واحد يوافق
    const paintAsk = ask => {
      const nt = $('#ofKindNote', v); nt.classList.toggle('warn', ask);
      nt.innerHTML = ask ? 'فيه سعر متغيّر أو خصم: العرض بيروح <b>لمدير الحسابات والمالية</b>، وأول ما واحد فيهم يوافق تبعته للعميل.' : 'بأسعار القائمة: بياخد رقم من المصنع وتبعته للعميل على طول. لو غيّرت سعر أو عملت خصم، المدير أو المالية لازم يوافق الأول.';
      $('#ofSend', v).textContent = ask ? '📤 ابعته للموافقة' : '🧾 اعمل عرض السعر';
    };
    // نوع الطلب: النص والضريبة والعميل الجديد والعبوات
    const paintKind = () => {
      const q = kind === 'quote';
      $$('#ofKind button', v).forEach(b => b.classList.toggle('on', b.dataset.k === kind));
      $('#ofKindNote', v).classList.remove('warn'); $('#ofDiscBox', v).classList.toggle('hidden', !canEdit());
      $('#ofKindNote', v).innerHTML = q
        ? 'بأسعار القائمة بالظبط. بياخد رقم من المصنع وتبعته للعميل PDF أو على الواتساب، ولما يوافق دوس <b>«✅ العميل أكّد»</b>.'
        : 'الطلب بيوصل للمبيعات في المصنع يراجعوه ويحولوه لعرض سعر أو فاتورة. الأسعار تحت تقريبية من قائمة الأسعار — السعر النهائي من المصنع.';
      $('#ofTaxBox', v).classList.toggle('hidden', !q);
      $('#ofNoteLbl', v).textContent = q ? 'ملاحظات (بتظهر للعميل في عرض السعر — اختياري)' : 'ملاحظات للمصنع (اختياري)';
      paintCust();
      $('#ofTotalLbl', v).textContent = q ? 'إجمالي عرض السعر' : 'تقريبًا (حسب القائمة)';
      $('#ofSend', v).textContent = q ? '🧾 اعمل عرض السعر' : '📤 ابعت الطلب';
      $$('.oline', box).forEach(paintLine);
    };
    const snapshot = () => ({ kind, disc: $('#ofDisc', v).value, tax: $('#ofTax', v).checked, customer: $('#ofCustomer', v).value, newName: $('#ofNewName', v).value, newPhone: $('#ofNewPhone', v).value, newAddress: $('#ofNewAddress', v).value,
      fixPhone: $('#ofFixPhone', v).value, fixAddress: $('#ofFixAddress', v).value, loc: $('#ofLoc', v).value, note: $('#ofNote', v).value, sample_id: d.sample_id || null,
      lines: $$('.oline', box).map(div => ({ product_id: $('[data-f=product]', div).value, unit: div.dataset.unit, tons: $('[data-f=tons]', div).value, pk: $('[data-f=pk]', div).value,
        count: $('[data-f=count]', div).value, ptype: $('[data-f=ptype]', div).value, weight: $('[data-f=weight]', div).value, code: $('[data-f=code]', div).value,
        pebble: $('[data-f=pebble]', div).value, sline: div.dataset.sline || null,
        price_by: div.dataset.price || null, ...(canEdit() && readLine(div).edited ? { price: $('[data-f=price]', div).value, pkey: div.dataset.pkey } : {}) })) });
    box.addEventListener('click', e => {
      const div = e.target.closest('.oline'); if (!div) return;
      const u = e.target.closest('[data-u]'); if (u) { div.dataset.unit = u.dataset.u; paintLine(div); recalc(); return; }
      const pb = e.target.closest('[data-pb]'); if (pb) { div.dataset.price = pb.dataset.pb; recalc(); return; }
      if (e.target.closest('[data-del]')) { if ($$('.oline', box).length > 1) div.remove(); number(); recalc(); }
    });
    box.addEventListener('change', e => {
      const div = e.target.closest('.oline');
      // (الصنف اتغير في سطر جاي من عينة ← مبقاش من العينة)
      if (div && e.target.matches('[data-f=product]') && div.dataset.sline) { delete div.dataset.sline; const c = $('[data-schip]', div); if (c) c.remove(); }
      if (div && e.target.matches('[data-f=product], [data-f=pk]')) paintLine(div);
      recalc();
    });
    box.addEventListener('input', recalc);
    $('#ofCustomer', v).addEventListener('change', () => { paintCust(); recalc(); });
    ['#ofDisc', '#ofNote', '#ofNewName', '#ofNewPhone', '#ofNewAddress', '#ofFixPhone', '#ofFixAddress', '#ofLoc'].forEach(s2 => $(s2, v).addEventListener('input', recalc));
    const setLoc = t => { $('#ofLoc', v).value = t; recalc(); };
    $('#ofLocMe', v).addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; b.textContent = '⏳ بيحدد…';
      try { setLoc(await gpsNow()); toast('✅ اتحدد الموقع', 'good'); } catch (ex) { toast(ex.message, 'bad'); } finally { b.disabled = false; b.textContent = '📍 أنا عنده دلوقتي'; } });
    $('#ofLocPaste', v).addEventListener('click', async () => { let t = '';
      try { t = await navigator.clipboard.readText(); } catch (_) { $('#ofLoc', v).focus(); return toast('اضغط ضغطة طويلة في خانة الموقع واختار «لصق»'); }
      const u = mapUrl(t); if (!u) return toast('اللي منسوخ مش موقع — انسخ لينك الموقع من الخرائط', 'bad'); setLoc(u); });
    $('#ofLocMap', v).addEventListener('click', () => { const cv = $('#ofCustomer', v).value, c = customerById(cv), ad = cv === 'new' ? $('#ofNewAddress', v).value : (c && c.address) || $('#ofFixAddress', v).value;
      window.open(mapUrl($('#ofLoc', v).value) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ad.trim() || 'مصر'), '_blank'); });
    // (عميل بيجرّب من العينات ← تليفونه بيتكتب لوحده)
    $('#ofNewName', v).addEventListener('input', () => { const p = (s.prospects || []).find(x => x.name === $('#ofNewName', v).value.trim()); if (!p) return;
      if (p.phone && !$('#ofNewPhone', v).value) $('#ofNewPhone', v).value = p.phone; if (p.address && !$('#ofNewAddress', v).value) $('#ofNewAddress', v).value = p.address; recalc(); });
    $('#ofAdd', v).addEventListener('click', () => { if ($$('.oline', box).length >= 50) return toast('الحد 50 صنف', 'bad'); addLine(); recalc(); });
    // (لو رجع للطلب اللي كان بيكتبه)
    $('#ofCustomer', v).value = [...$('#ofCustomer', v).options].some(o => o.value === String(d.customer)) ? String(d.customer) : '';
    $('#ofNewName', v).value = d.newName || ''; $('#ofNewPhone', v).value = d.newPhone || ''; $('#ofNewAddress', v).value = d.newAddress || ''; $('#ofNote', v).value = d.note || '';
    $('#ofLoc', v).value = d.loc ?? savedLoc();
    $('#ofFixPhone', v).value = d.fixPhone || ''; $('#ofFixAddress', v).value = d.fixAddress || '';
    $('#ofTax', v).checked = !!d.tax; $('#ofDisc', v).value = d.disc || '';
    (d.lines && d.lines.length ? d.lines : [{}]).forEach(addLine);
    if ($('#ofKind', v)) $('#ofKind', v).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === kind) return; kind = b.dataset.k; paintKind(); recalc(); });
    $('#ofTax', v).addEventListener('change', recalc);
    paintKind();
    recalc();
    $('#ofReset', v).onclick = async () => { if (await confirmSheet('ابدأ من جديد', 'تمسح الطلب اللي بتكتبه؟', 'امسح', 'danger')) { orderDraft = null; renderOrder(v); } };

    $('#ofSend', v).addEventListener('click', async e => {
      const btn = e.currentTarget;                                     // (بعد أي await بيبقى null)
      const err = $('#ofErr', v); err.classList.add('hidden');
      const cv = $('#ofCustomer', v).value, q = kind === 'quote';
      if (!cv) return showErr(err, 'اختار العميل');
      const payload = { lines: [] };
      let who;
      if (cv === 'new') {
        // (sql/062) الاسم ورقم الموبايل والعنوان إجباري
        const nm = $('#ofNewName', v).value.trim().replace(/\s+/g, ' '), ph = normDigits($('#ofNewPhone', v).value).replace(/[^0-9]/g, ''), ad = $('#ofNewAddress', v).value.trim().replace(/\s+/g, ' ');
        if (nm.length < 2) return showErr(err, 'اكتب اسم العميل الجديد');
        if (!ph) return showErr(err, 'اكتب رقم موبايل العميل الجديد');
        if (ph.length < 10 || ph.length > 15) return showErr(err, 'رقم موبايل العميل مش مظبوط (من 10 لـ15 رقم)');
        if (ad.length < 3) return showErr(err, 'اكتب عنوان العميل الجديد');
        payload.new_customer_name = nm; payload.new_customer_phone = ph; payload.new_customer_address = ad; who = nm + ' (عميل جديد)';
      } else {
        payload.customer_id = Number(cv); who = (customerById(cv) || {}).name;
        const g = custGap();
        if (g && g.phone) {
          const ph = normDigits($('#ofFixPhone', v).value).replace(/[^0-9]/g, '');
          if (!ph) return showErr(err, `اكتب رقم موبايل «${who}»`);
          if (ph.length < 10 || ph.length > 15) return showErr(err, 'رقم موبايل العميل مش مظبوط (من 10 لـ15 رقم)');
          payload.customer_phone = ph;
        }
        if (g && g.address) {
          const ad = $('#ofFixAddress', v).value.trim().replace(/\s+/g, ' ');
          if (ad.length < 3) return showErr(err, `اكتب عنوان «${who}»`);
          payload.customer_address = ad;
        }
      }
      const locT = $('#ofLoc', v).value.trim(), loc = mapUrl(locT);
      if (locT && !loc) return showErr(err, 'الموقع لازم يكون لينك من خرائط جوجل');
      if (loc && cv === 'new') payload.new_customer_location = loc; else if (loc && loc !== savedLoc()) payload.customer_location = loc;
      const rows = $$('.oline', box).map(readLine);
      const bad = rows.findIndex(r => r.bad);
      if (bad >= 0) return showErr(err, `الصنف ${bad + 1}: ${rows[bad].bad}`);
      payload.lines = rows.map(r => r.line);
      if (d.sample_id && payload.lines.some(l => l.sample_line_no)) payload.sample_id = d.sample_id;      // (طلبية من عينات العميل اعتمدها)
      const note = $('#ofNote', v).value.trim(); if (note) payload.note = note;
      if (q) payload.is_tax = isTax();
      const disc = discOf();
      if (disc == null || disc < 0n) return showErr(err, 'الخصم لازم يكون رقم');
      if (disc > 0n && disc >= rows.reduce((t, r) => t + (r.est || 0n), 0n)) return showErr(err, 'الخصم لازم يبقى أقل من الإجمالي');
      if (disc > 0n) payload.discount = scaledToString(disc, 2);
      const ask = q && (disc > 0n || rows.some(r => r.edited));                // (sql/087) محتاج موافقة
      const tot = q ? quoteTotal(payload.lines, payload.is_tax, payload.discount) : null;
      const at = (l, i) => q ? ` — ${money(l.price ?? listPrice(l))} ${l.unit === 'ton' ? 'للطن' : 'لل' + l.package_type}${l.price != null ? ' (متغيّر)' : ''}` : '';
      if (!await confirmSheet(ask ? 'تبعته للموافقة؟' : q ? 'تعمل عرض السعر؟' : 'ابعت الطلب؟', `<div class="item"><div class="item-head"><b>${esc(who)}</b>${tot != null ? moneyHtml(tot) : ''}</div>${q ? `<div class="item-sub">${KIND_CHIP} ${ask ? 'محتاج موافقة المدير أو المالية' : 'بأسعار القائمة'}${payload.discount ? ' — خصم ' + esc(money(payload.discount)) : ''}${payload.is_tax ? ' — ضريبية' : ''}</div>` : ''}<ul class="lines">${payload.lines.map((l, i) => `<li>${esc(lineText({ ...l, kg: l.quantity_kg }) + at(l, i))}</li>`).join('')}</ul>${note ? `<div class="item-sub">${esc(note)}</div>` : ''}</div>`, q && !ask ? '🧾 اعمله' : '📤 ابعت')) return;
      btn.disabled = true;
      try {
        const qid = uuid(), r = await queue(q ? 'quote' : 'order', payload, qid);
        if (r.error) return showErr(err, (q ? 'المصنع مقبلش عرض السعر: ' : 'المصنع مقبلش الطلب: ') + r.error);
        // (الموبايل / العنوان اللي اتكتب للعميل ← ميتسألش تاني لحد ما بيانات المصنع تتحدّث)
        const cu = payload.customer_id && customerById(payload.customer_id);
        if (cu && payload.customer_phone) cu.phone = payload.customer_phone;
        if (cu && payload.customer_address) cu.address = payload.customer_address;
        if (cu && payload.customer_location) cu.location = payload.customer_location;
        orderDraft = null; tab = 'home'; render();
        toast(r === 'sent' ? (ask ? '✅ اتبعت للمدير والمالية — أول ما حد يوافق ابعته للعميل من الرئيسية' : q ? '✅ اتبعت — أول ما ياخد رقم هيفتح لوحده' : '✅ الطلب اتبعت للمصنع') : `📱 ${q ? 'عرض السعر' : 'الطلب'} اتحفظ على الموبايل — هيتبعت لوحده أول ما النت يرجع`, r === 'sent' ? 'good' : '');
        if (q && !ask) waitQuote(qid);
      } catch (ex) { showErr(err, ex.message); }
      finally { if (btn.isConnected) btn.disabled = false; }
    });
  }

  // ---------- بلاغ تحصيل
  // الباقي اللي ينفع يتبلّغ عنه: على فاتورة (doc) أو من الرصيد القديم ('opening') — بعد البلاغات اللي لسه على الموبايل أو في الطريق
  function collectLeft(c, target) {
    const s = st(), known = new Set(s.collections.map(x => x.uid));
    const base = target === 'opening' ? Number(c.opening_left || 0) : Number(((c.invoices || []).find(v => Number(v.id) === Number(target)) || {}).left || 0);
    const same = p => Number(p.customer_id) === Number(c.id) && (target === 'opening' ? !!p.opening : Number(p.doc_id) === Number(target));
    const waiting = [...outbox().filter(x => x.kind === 'collection' && x.state !== 'failed').map(x => x.payload),
      ...(data.inbox || []).filter(i => i.kind === 'collection' && !i.error && !known.has(i.uid) && !outbox().some(x => x.uid === i.uid)).map(i => i.payload || {})];
    let left = parseScaled(base.toFixed(2), 2);
    for (const p of waiting) if (same(p)) left -= parseScaled(String(p.amount), 2) || 0n;
    return left > 0n ? left : 0n;
  }
  function collectionForm(customerId, docId) {
    const s = st();
    const accounts = s.accounts || [];
    const sh = openSheet('💵 بلاغ تحصيل', `<div class="note">بلّغ بالفلوس اللي حصّلتها — على فاتورة (البضاعة بتخرج بفاتورة). الخزنة بتأكد لما الفلوس توصل فعلًا، وساعتها بس مديونية العميل بتنزل.</div>
      <label>العميل<select id="cfCustomer"><option value="">— اختار العميل —</option>${s.customers.map(c => `<option value="${c.id}"${Number(c.id) === Number(customerId) ? ' selected' : ''}>${esc(c.name)} — عليه ${esc(money(c.balance))}</option>`).join('')}</select></label>
      <label id="cfDocBox" class="hidden">الفلوس دي على<select id="cfDoc"></select></label>
      <div class="note warn hidden" id="cfNoDoc">مفيش فواتير عليها فلوس للعميل ده — التحصيل بيبقى على فاتورة.</div>
      <label>المبلغ (ج.م)<input id="cfAmount" inputmode="decimal" dir="ltr"></label>
      <div class="hint" id="cfLeft"></div>
      <div class="seg" id="cfMethod"><button type="button" data-m="cash" class="on">نقدي (معايا)</button><button type="button" data-m="transfer">تحويل</button><button type="button" data-m="cheque">شيك</button></div>
      <div id="cfTransfer" class="hidden">
        ${accounts.length ? `<label>حوّل على<select id="cfAccount"><option value="">— اختار الحساب —</option>${accounts.map(a => `<option value="${a.id}">${esc(a.name)} — ${esc(a.number || '')}</option>`).join('')}</select></label>` : '<div class="note warn">مفيش حسابات للتحويل متسجلة — كلّم المصنع.</div>'}
        <label>رقم العملية (اختياري)<input id="cfRef" dir="ltr" maxlength="100"></label>
      </div>
      <div id="cfCheque" class="hidden">
        <div class="note">الشيك بيفضل معاك لحد ما تسلّمه للخزنة، ومبيخصمش من مديونية العميل غير لما يتصرف.</div>
        <label>رقم الشيك<input id="cfChqNo" dir="ltr" maxlength="40"></label>
        <label>البنك<input id="cfChqBank" list="cfBanks" maxlength="80"></label>
        <datalist id="cfBanks">${['البنك الأهلي المصري', 'بنك مصر', 'بنك القاهرة', 'البنك التجاري الدولي CIB', 'بنك QNB الأهلي', 'بنك الإسكندرية', 'البنك الزراعي المصري', 'بنك فيصل الإسلامي'].map(x => `<option value="${x}"></option>`).join('')}</datalist>
        <label>ميعاد الشيك (تاريخ الاستحقاق)<input id="cfChqDue" type="date"></label>
      </div>
      <div id="cfPhotoBox" class="hidden">
        <label id="cfPhotoLabel">صورة التحويل (اختياري)<input id="cfPhoto" type="file" accept="image/*"></label>
        <img id="cfPrev" class="photo-prev hidden" alt="الصورة">
      </div>
      <label>ملاحظة (اختياري)<input id="cfNote" maxlength="300"></label>
      <div class="error hidden" id="cfErr"></div>
      <button type="button" class="good big" id="cfSend">📤 ابعت البلاغ</button>`);
    const b = sh.el;
    let method = 'cash', image = null;
    // العميل اتغير ← فواتيره اللي عليها فلوس (الأقدم الأول) + الرصيد القديم لو فاضل منه
    const paintDocs = keep => {
      const c = customerById($('#cfCustomer', b).value);
      const opts = !c ? [] : [...(c.invoices || []).map(v => ({ v: String(v.id), t: `فاتورة ${v.number} — باقي ${money(scaledToString(collectLeft(c, v.id), 2))}`, left: collectLeft(c, v.id) })),
        ...(Number(c.opening_left) > 0 ? [{ v: 'opening', t: `رصيد قديم — باقي ${money(scaledToString(collectLeft(c, 'opening'), 2))}`, left: collectLeft(c, 'opening') }] : [])].filter(o => o.left > 0n);
      $('#cfDocBox', b).classList.toggle('hidden', !c || !opts.length);
      $('#cfNoDoc', b).classList.toggle('hidden', !c || !!opts.length);
      $('#cfDoc', b).innerHTML = (opts.length > 1 ? '<option value="">— اختار الفاتورة —</option>' : '') + opts.map(o => `<option value="${o.v}">${esc(o.t)}</option>`).join('');
      if (keep != null && opts.some(o => o.v === String(keep))) $('#cfDoc', b).value = String(keep);
      paintLeft();
    };
    const paintLeft = () => {
      const c = customerById($('#cfCustomer', b).value), t = $('#cfDoc', b).value;
      const v = c && t && t !== 'opening' ? (c.invoices || []).find(x => String(x.id) === t) : null;
      $('#cfLeft', b).textContent = !c || !t ? '' : t === 'opening' ? `الباقي من الرصيد القديم (ديون من قبل البرنامج): ${money(scaledToString(collectLeft(c, t), 2))}`
        : `الباقي على الفاتورة: ${money(scaledToString(collectLeft(c, t), 2))}${v ? ` — فاتورة ${fmtDate(v.created_at)} بـ ${money(v.total)}` : ''}`;
    };
    $('#cfCustomer', b).onchange = () => paintDocs(null);
    $('#cfDoc', b).onchange = paintLeft;
    paintDocs(docId);
    $('#cfMethod', b).onclick = e => {
      const m = e.target.closest('[data-m]'); if (!m) return; method = m.dataset.m;
      $$('#cfMethod button', b).forEach(x => x.classList.toggle('on', x === m));
      $('#cfTransfer', b).classList.toggle('hidden', method !== 'transfer');
      $('#cfCheque', b).classList.toggle('hidden', method !== 'cheque');
      $('#cfPhotoBox', b).classList.toggle('hidden', method === 'cash');
      $('#cfPhotoLabel', b).firstChild.textContent = method === 'cheque' ? 'صورة الشيك (اختياري)' : 'صورة التحويل (اختياري)';
    };
    if ($('#cfPhoto', b)) $('#cfPhoto', b).onchange = async e => {
      const f = e.target.files && e.target.files[0]; image = null; $('#cfPrev', b).classList.add('hidden');
      if (!f) return;
      try { image = await shrinkImage(f); $('#cfPrev', b).src = image; $('#cfPrev', b).classList.remove('hidden'); }
      catch (ex) { showErr($('#cfErr', b), ex.message); e.target.value = ''; }
    };
    $('#cfSend', b).onclick = async e => {
      const btn = e.currentTarget;
      const err = $('#cfErr', b); err.classList.add('hidden');
      const cid = $('#cfCustomer', b).value, amt = parseScaled($('#cfAmount', b).value, 2), target = $('#cfDoc', b).value;
      if (!cid) return showErr(err, 'اختار العميل');
      if (!target) return showErr(err, $('#cfDocBox', b).classList.contains('hidden') ? 'مفيش فواتير عليها فلوس للعميل ده — التحصيل بيبقى على فاتورة' : 'اختار الفاتورة اللي الفلوس عليها');
      if (amt == null || amt <= 0n) return showErr(err, 'اكتب المبلغ (لحد قرشين)');
      const left = collectLeft(customerById(cid), target);
      if (amt > left) return showErr(err, `المبلغ أكبر من الباقي ${target === 'opening' ? 'من الرصيد القديم' : 'على الفاتورة'} (الباقي ${money(scaledToString(left, 2))})`);
      const payload = { customer_id: Number(cid), amount: scaledToString(amt, 2), method, ...(target === 'opening' ? { opening: true } : { doc_id: Number(target) }) };
      if (method === 'transfer') {
        const acc = $('#cfAccount', b) ? $('#cfAccount', b).value : '';
        if (!acc) return showErr(err, 'اختار الحساب اللي العميل حوّل عليه');
        payload.account_id = Number(acc);
        const ref = $('#cfRef', b).value.trim(); if (ref) payload.reference = ref;
        if (image) payload.image = image;
      }
      if (method === 'cheque') {
        const no = $('#cfChqNo', b).value.trim(), bank = $('#cfChqBank', b).value.trim(), due = $('#cfChqDue', b).value;
        if (!no) return showErr(err, 'اكتب رقم الشيك');
        if (bank.length < 2) return showErr(err, 'اكتب اسم البنك');
        if (!due) return showErr(err, 'اختار ميعاد الشيك');
        Object.assign(payload, { cheque_no: no, cheque_bank: bank, cheque_due: due });
        if (image) payload.image = image;
      }
      const note = $('#cfNote', b).value.trim(); if (note) payload.note = note;
      const c = customerById(cid);
      if (!await confirmSheet('ابعت البلاغ؟', `<div class="item"><b>${esc(c ? c.name : '')}</b><div class="item-sub">${moneyHtml(payload.amount)} — ${esc(colTarget(payload))} — ${esc(colMethod({ method, ...payload }))}</div></div>`, '📤 ابعت', 'good')) return;
      btn.disabled = true;
      try {
        const r = await queue('collection', payload);
        if (r.error) return showErr(err, 'المصنع مقبلش البلاغ: ' + r.error);
        sh.close(); tab = 'home'; render();
        toast(r === 'sent' ? '✅ البلاغ اتبعت — مستني تأكيد الخزنة' : '📱 البلاغ اتحفظ على الموبايل — هيتبعت لوحده أول ما النت يرجع', r === 'sent' ? 'good' : '');
      } catch (ex) { showErr(err, ex.message); }
      finally { if (btn.isConnected) btn.disabled = false; }
    };
  }
  async function shrinkImage(file) {
    if (!/^image\//.test(file.type || 'image/')) throw new Error('اختار صورة');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('الصورة مش بتتفتح')); i.src = url; });
      const s = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.72, 0.6, 0.45, 0.32]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= 1400000) return d; }
      throw new Error('الصورة كبيرة قوي — صوّر تاني');
    } finally { URL.revokeObjectURL(url); }
  }

  // ---------- العملاء
  function renderCustomers(v) {
    const s = st();
    const prospects = s.prospects || [];
    v.innerHTML = `<h2>عملائي (${s.customers.length})</h2>
      <input type="search" class="search" id="cuSearch" placeholder="🔍 بحث باسم العميل">
      <div class="list" id="cuList"></div>
      ${prospects.length ? `<h3>عملاء بيجرّبوا (طلبوا عينات ولسه مش متسجلين — محفوظين باسمك)</h3>
        <div class="list">${prospects.map((p, i) => `<div class="item"><div class="item-head"><b>${esc(p.name)}</b><span class="chip gray">بيجرّب</span></div>
          <div class="item-sub">${p.phone ? `<span class="num">${esc(p.phone)}</span> — ` : ''}آخر عينة ${esc(fmtDate(p.last_at))}</div>
          <div class="actions"><button type="button" class="secondary" data-ps-sample="${i}">🧪 عينة تانية</button><button type="button" class="primary" data-ps-order="${i}">➕ طلب منتج</button></div></div>`).join('')}</div>` : ''}`;
    v.onclick = e => {
      const a = e.target.closest('[data-ps-sample]'); if (a) return sampleForm({ prospect: prospects[Number(a.dataset.psSample)] });
      const o = e.target.closest('[data-ps-order]');
      if (o) { const p = prospects[Number(o.dataset.psOrder)]; orderDraft = { customer: 'new', newName: p.name, newPhone: p.phone || '', lines: [{}] }; tab = 'order'; render(); }
    };
    const paint = () => {
      const q = $('#cuSearch', v).value.trim().toLowerCase();
      const list = s.customers.filter(c => !q || c.name.toLowerCase().includes(q));
      $('#cuList', v).innerHTML = list.map(c => `<button type="button" class="item" data-cu="${c.id}"><div class="item-head"><b>${esc(c.name)}</b>${balanceHtml(c.balance)}</div>
        ${Number(c.pending) ? `<div class="item-sub">⏳ مبلّغ عنه ومستني الخزنة: ${moneyHtml(c.pending)}</div>` : ''}
        ${Number(c.cheques) ? `<div class="item-sub">🧾 شيكات تحت التحصيل (لسه متصرفتش): ${moneyHtml(c.cheques)}</div>` : ''}</button>`).join('') || '<div class="empty">مفيش عملاء</div>';
    };
    paint();
    $('#cuSearch', v).addEventListener('input', paint);
    $('#cuList', v).addEventListener('click', e => { const b = e.target.closest('[data-cu]'); if (b) customerSheet(Number(b.dataset.cu)); });
  }
  const balanceHtml = n => Number(n) > 0.004 ? `<span class="chip bad">عليه ${esc(money(n))}</span>` : Number(n) < -0.004 ? `<span class="chip good">ليه ${esc(money(-n))}</span>` : '<span class="chip gray">خالص</span>';
  function customerSheet(id) {
    const c = customerById(id); if (!c) return;
    const phone = String(c.phone || '').replace(/[^0-9]/g, '');
    const wa = waLink(phone);
    const orders = orderCards().filter(o => o.customer === c.name).slice(0, 10), cols = collectionCards().filter(x => x.customer === c.name).slice(0, 10);
    const invs = c.invoices || [];
    const sh = openSheet(c.name, `<div class="cards pair">
        <div class="card"><small>الرصيد</small><strong>${balanceHtml(c.balance)}</strong></div>
        <div class="card"><small>مبلّغ عنه ومستني الخزنة</small><strong>${moneyHtml(c.pending)}</strong></div></div>
      ${Number(c.cheques) ? `<div class="note">🧾 شيكات تحت التحصيل ${moneyHtml(c.cheques)} — الرصيد بيقل لما تتصرف.</div>` : ''}
      ${c.address ?`<div class="item-sub">📍 ${esc(c.address)}</div>` : ''}
      ${phone || mapUrl(c.location) ? `<div class="actions">${phone ? `<a class="btn-link" href="tel:${esc(phone)}">📞 اتصال</a><a class="btn-link wa" href="${esc(wa)}" target="_blank" rel="noopener">واتساب</a>` : ''}${mapUrl(c.location) ? `<a class="btn-link" href="${esc(mapUrl(c.location))}" target="_blank" rel="noopener">📍 الموقع</a>` : ''}</div>` : ''}
      <div class="actions"><button type="button" class="primary" data-act="order">➕ طلب للعميل ده</button><button type="button" class="good" data-act="col">💵 بلّغ عن تحصيل</button></div>
      <h3>فواتير عليها فلوس</h3><div class="list">${invs.map(x => `<div class="item"><div class="item-head"><b>فاتورة ${esc(x.number)}</b><span class="chip bad">باقي ${esc(money(x.left))}</span></div>
        <div class="item-sub">${esc(fmtDate(x.created_at))} — إجمالي ${moneyHtml(x.total)}</div>
        <div class="actions"><button type="button" class="good" data-colinv="${x.id}">💵 حصّلت منها</button></div></div>`).join('')
        || '<div class="empty">مفيش فواتير عليها فلوس</div>'}
        ${Number(c.opening_left) > 0 ? `<div class="item"><div class="item-head"><b>رصيد قديم (من قبل البرنامج)</b><span class="chip bad">باقي ${esc(money(c.opening_left))}</span></div>
          <div class="actions"><button type="button" class="good" data-colinv="opening">💵 حصّلت منه</button></div></div>` : ''}</div>
      <h3>طلباته</h3><div class="list">${orders.map(orderCardHtml).join('') || '<div class="empty">مفيش طلبات قريبة</div>'}</div>
      <h3>بلاغات التحصيل</h3><div class="list">${cols.map(collectionCardHtml).join('') || '<div class="empty">مفيش بلاغات</div>'}</div>`);
    $('[data-act="order"]', sh.el).onclick = () => { sh.close(); orderDraft = { customer: String(id), lines: [{}] }; tab = 'order'; render(); };
    $('[data-act="col"]', sh.el).onclick = () => { sh.close(); collectionForm(id); };
    $$('[data-colinv]', sh.el).forEach(x => { x.onclick = () => { sh.close(); collectionForm(id, x.dataset.colinv); }; });
  }

  // ---------- الأسعار
  function renderPrices(v) {
    const s = st();
    const recent = t => t && Date.now() - Date.parse(t) < 14 * 864e5;
    // (sql/091) الألوان اللي سعرها غير سعر الصنف
    const colorLines = p => { const cs = (p.colors || []).filter(c => c.ton != null || c.packages.length);
      return cs.length ? `<details class="color-list"><summary>🎨 ألوان ليها سعر تاني (${cs.length})</summary>${cs.map(c => (c.ton != null ? `<div class="price-line"><span>${esc(c.code)} — الطن</span><b>${moneyHtml(c.ton)}</b></div>` : '')
        + c.packages.map(x => `<div class="price-line"><span>${esc(c.code)} — ${esc(x.type)} ${qty(x.weight)} كجم</span><b>${moneyHtml(x.price)}</b></div>`).join('')).join('')}</details>` : ''; };
    v.innerHTML = `<h2>قائمة الأسعار</h2><div class="note">أسعار المصنع دلوقتي. «اتغير» = السعر اتغير في آخر أسبوعين.</div>
      <input type="search" class="search" id="prSearch" placeholder="🔍 بحث باسم الصنف"><div class="list" id="prList"></div>`;
    const paint = () => {
      const q = $('#prSearch', v).value.trim().toLowerCase();
      $('#prList', v).innerHTML = s.products.filter(p => !q || p.name.toLowerCase().includes(q)).map(p => {
        const ch = x => x && recent(x.at) && x.old != null && Number(x.old) !== Number(x.price) ? ` <span class="chip warn">اتغير — كان ${esc(money(x.old))}</span>` : '';
        return `<div class="item"><div class="item-head"><b>${esc(p.name)}</b></div>
          ${p.ton ? `<div class="price-line"><span>الطن${ch(p.ton)}</span><b>${moneyHtml(p.ton.price)}</b></div>` : ''}
          ${p.packages.map(x => `<div class="price-line"><span>${esc(x.type)} ${qty(x.weight)} كجم${ch(x)}</span><b>${moneyHtml(x.price)}</b></div>`).join('')}
          ${colorLines(p)}
          ${!p.ton && !p.packages.length && !colorLines(p) ? '<div class="item-sub">السعر من المصنع</div>' : ''}</div>`;
      }).join('') || '<div class="empty">مفيش أصناف</div>';
    };
    paint();
    $('#prSearch', v).addEventListener('input', paint);
  }

  // ---------- الكشف الشهري: الكمية اللي خرجت لعملائي وعددهم
  let monthIdx = 0;
  function renderMonth(v) {
    const ms = st().months || [];
    if (!ms.length) { v.innerHTML = '<div class="empty">مفيش بيانات</div>'; return; }
    monthIdx = Math.min(monthIdx, ms.length - 1);
    const m = ms[monthIdx];
    v.innerHTML = `<h2>كشف الشهر</h2>
      <label>الشهر<select id="mnSel">${ms.map((x, i) => `<option value="${i}"${i === monthIdx ? ' selected' : ''}>${esc(monthName(x.month))}</option>`).join('')}</select></label>
      <div class="cards pair"><div class="card"><small>الكمية اللي خرجت لعملائي</small><strong>${esc(tons(m.kg))}</strong></div><div class="card"><small>عدد العملاء</small><strong>${esc(m.customers)}</strong></div></div>
      <div class="note">دي الكميات اللي خرجت من المصنع لعملائك في الشهر ده (بأذون تسليم البضاعة). الحساب مع مدير الحسابات أول كل شهر على نفس الأرقام دي.</div>
      <div class="list">${(m.by_customer || []).map(x => `<div class="item"><div class="item-head"><b>${esc(x.name)}</b><span class="chip">${esc(tons(x.kg))}</span></div></div>`).join('') || '<div class="empty">مفيش حاجة خرجت الشهر ده</div>'}</div>`;
    $('#mnSel', v).onchange = e => { monthIdx = Number(e.target.value); renderMonth(v); };
  }

  // ---------- البداية
  (async () => {
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    checkUpdate();
    let session = null;
    try { session = (await sb.auth.getSession()).data.session; } catch (_) {}
    if (!session) return showLogin();
    user = session.user;
    startApp();
  })();
})();
