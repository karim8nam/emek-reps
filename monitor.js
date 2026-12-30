// «متابعة اميك» — موبايل مسؤول المالية (sql/077)، جنب صفحة المناديب على GitHub Pages (monitor.html).
// بتقرا من السحابة النسخة اللي سيرفر المصنع بيرفعها كل دقيقة (fin_link_state / fin_link_events)، وبتبعت الموافقة أو الرفض بس (fin_link_submit).
// السيرفر أو النت فصل: بتعرض آخر نسخة ووقتها. كلام السجل نفسه من 31-audit.js بتاع البرنامج (audit.js) والمسميات من ملفاته (audit-labels.js).
const C = PORTAL_CONFIG;
const sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'emek-monitor-auth' } });
const F = { user: null, data: null, tab: 'home', online: true, open: new Set(), log: { rows: [], more: false, last: 0, q: '', actor: '', area: '', day: 'all', date: '', loaded: false } };
document.documentElement.style.setProperty('--blue', '#C2185B');          // (نفس لون دفتر اميك الافتراضي)
document.documentElement.style.setProperty('--on-accent', '#ffffff');

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
const toEmail = v => { const s = String(v || '').trim(); return s.includes('@') ? s : s.toLowerCase() + '@' + C.USERNAME_DOMAIN; };
const isNetwork = e => /Failed to fetch|NetworkError|Load failed|network|fetch failed|ERR_|timed? ?out/i.test(String((e && (e.message || e)) || ''));
const cairoDay = t => new Date(t || Date.now()).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const shiftDay = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10);
const fmtTime = t => new Date(t).toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
const dayName = d => d === cairoDay() ? 'النهارده' : d === shiftDay(cairoDay(), -1) ? 'امبارح' : new Date(d + 'T12:00:00Z').toLocaleDateString('ar-EG', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
const debounce = (fn, ms = 400) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const kgText = v => qtyText(v) + ' كجم';

// آخر نسخة على الموبايل (بتتمسح مع الخروج)
const lkey = k => `emek-monitor-${k}:${F.user ? F.user.id : ''}`;
const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(lkey(k)) || 'null') ?? d; } catch (_) { return d; } };
const writeJson = (k, v) => { try { localStorage.setItem(lkey(k), JSON.stringify(v)); } catch (_) {} };
const forgetCopy = () => { try { Object.keys(localStorage).filter(k => k.startsWith('emek-monitor-') && k !== 'emek-monitor-auth').forEach(k => localStorage.removeItem(k)); } catch (_) {} };

// ---------- النوافذ والرسايل
function toast(msg, kind = '') {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast ' + kind;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), kind === 'bad' ? 7000 : 3500);
}
function showError(target, err) {
  const msg = err?.message || String(err);
  if (target) { target.textContent = msg; target.classList.remove('hidden'); } else toast(msg, 'bad');
}
async function busy(btn, fn) {
  if (btn && btn.disabled) return;
  if (btn) btn.disabled = true;
  try { return await fn(); } finally { if (btn && btn.isConnected) btn.disabled = false; }
}
// تأكيد (ومعاه خانة السبب لو reason) ← النص اللي اتكتب، أو null لو رجع
function askBox(title, html, { ok, cls = 'primary', reason = false }) {
  return new Promise(resolve => {
    const root = document.createElement('div'); root.className = 'modal';
    root.innerHTML = `<div class="modal-backdrop"></div><div class="modal-card" role="dialog" aria-modal="true"><div class="modal-title"><div><h3>${esc(title)}</h3></div><button type="button" class="modal-close" aria-label="إغلاق">×</button></div>
      <div class="modal-body"><div>${html}</div>${reason ? '<label>السبب<textarea data-v maxlength="300"></textarea></label><div class="form-error hidden" data-err>اكتب سبب الرفض</div>' : ''}
      <div class="modal-actions"><button type="button" class="${cls}" data-ok>${esc(ok)}</button><button type="button" class="secondary" data-no>رجوع</button></div></div></div>`;
    const done = v => { root.remove(); resolve(v); };
    root.addEventListener('click', e => {
      if (e.target.closest('[data-no],.modal-close,.modal-backdrop')) return done(null);
      if (!e.target.closest('[data-ok]')) return;
      const v = reason ? $('[data-v]', root).value.trim() : '';
      if (reason && !v) return $('[data-err]', root).classList.remove('hidden');
      done(v);
    });
    $('#modalRoot').appendChild(root);
    if (reason) $('[data-v]', root).focus();
  });
}

// ---------- الاتصال بالسحابة
async function rpc(name, args) {
  let r = await sb.rpc(name, args || {});
  if (r.error && /JWT|expired|401/i.test(r.error.message || '') && !isNetwork(r.error)) {
    const ref = await sb.auth.refreshSession();
    if (!ref.error) r = await sb.rpc(name, args || {});
  }
  if (r.error) {
    const e = new Error(r.error.message || 'حصل خطأ');
    e.network = isNetwork(r.error);
    e.auth = !e.network && /JWT|expired|401|مش حساب صفحة المالية|حساب صفحة المالية متوقف/i.test(e.message);
    throw e;
  }
  return r.data;
}

// ---------- الدخول والخروج
function showLogin(msg) {
  unlockPage(); clearInterval(F.timer); clearInterval(F.lockTimer);
  $('#appShell').classList.add('hidden'); $('#loginScreen').classList.remove('hidden');
  if (msg) showError($('#loginError'), msg);
}
async function leave(msg) {
  await Promise.race([ringOff().catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  forgetCopy(); F.user = null; F.data = null; F.pin = null; Object.assign(F.log, { rows: [], loaded: false, last: 0 }); $('#page').replaceChildren();
  showLogin(msg);
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#loginError'), btn = $('#loginBtn');
  err.classList.add('hidden'); btn.disabled = true;
  try {
    const { data: d, error } = await sb.auth.signInWithPassword({ email: toEmail($('#loginUser').value), password: $('#loginPass').value });
    if (error) throw new Error(isNetwork(error) ? 'مفيش نت — اتأكد من النت وحاول تاني' : /Invalid login|invalid_grant|credentials/i.test(error.message) ? 'اسم الدخول أو الباسورد غلط' : /Too many|محاولات/i.test(error.message) ? 'محاولات كتير ورا بعض — استنى دقيقة وحاول تاني' : error.message);
    try { await rpc('fin_link_me'); }
    catch (ex) { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); throw new Error(/مش حساب صفحة المالية/.test(ex.message) ? 'الحساب ده مش حساب صفحة المالية' : ex.message); }
    F.user = d.user; $('#loginPass').value = '';
    await startApp(true);
  } catch (ex) { showError(err, ex); }
  finally { btn.disabled = false; }
});
$('#logoutBtn').addEventListener('click', async () => { if (await askBox('خروج', 'تخرج من الصفحة؟ البيانات المحفوظة على الموبايل هتتمسح.', { ok: 'خروج', cls: 'danger' }) !== null) leave(); });

// ---------- 🔒 باسورد الفتح (sql/029)
F.pin = null; F.lastAct = Date.now(); F.locked = false; F.mustUnlock = false;
const pinOn = () => !!(F.pin && F.pin.has_pin);
for (const ev of ['mousedown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, () => { if (!F.locked) F.lastAct = Date.now(); }, { passive: true, capture: true });
async function loadPin() {
  try { F.pin = await rpc('app_pin_state', { p_offline: true }); writeJson('pin', F.pin); } catch (_) {}
  if (F.mustUnlock && pinOn() && !F.locked) lockPage(); else if (!pinOn() && F.locked) unlockPage();
  if (!pinOn()) F.mustUnlock = false;
}
function checkIdle() { if (F.user && !F.locked && pinOn() && Date.now() - F.lastAct >= (Number(F.pin.minutes) || 10) * 60e3) lockPage(); }
function lockPage() {
  F.locked = true; document.body.classList.add('locked');
  $('#lockWho').textContent = F.data && F.data.account ? F.data.account.name : '';
  $('#lockError').classList.add('hidden'); $('#lockPin').value = ''; $('#lockScreen').classList.remove('hidden');
}
function unlockPage() { F.locked = false; F.mustUnlock = false; F.lastAct = Date.now(); document.body.classList.remove('locked'); $('#lockScreen').classList.add('hidden'); }
const sha256Hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function verifyOffline(pin) {
  const s = readJson('pin', null), fails = Number(readJson('pinfail', 0)) || 0;
  if (!s || !s.salt || !(crypto && crypto.subtle)) return { ok: false, nonet: true };
  if (await sha256Hex(s.salt + ':' + pin) === s.hash) { writeJson('pinfail', 0); return { ok: true }; }
  writeJson('pinfail', fails + 1);
  return fails + 1 >= 5 ? { ok: false, signout: true } : { ok: false, left: 5 - (fails + 1) };
}
$('#lockPin').addEventListener('input', () => { $('#lockError').classList.add('hidden'); if (/^\d{6}$/.test(normDigits($('#lockPin').value))) $('#lockForm').requestSubmit(); });
$('#lockForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#lockBtn'), v = normDigits($('#lockPin').value), fail = m => { showError($('#lockError'), m); $('#lockPin').value = ''; };
  if (!/^\d{6}$/.test(v)) return fail('باسورد الفتح 6 أرقام');
  btn.disabled = true;
  try {
    let r;
    try { r = await rpc('verify_app_pin', { p_pin: v }); writeJson('pinfail', 0); } catch (ex) { if (!ex.network) throw ex; r = await verifyOffline(v); }
    if (r.ok) return unlockPage();
    if (r.signout) return leave('باسورد الفتح اتكتب غلط 5 مرات — ادخل باسم الدخول والباسورد تاني');
    fail(r.nonet ? 'مفيش نت — جرّب لما النت يرجع' : r.wait_until ? 'محاولات غلط كتير — استنى 5 دقايق وجرّب تاني' : `باسورد الفتح غلط — فاضل ${r.left}`);
  } catch (ex) { fail(ex.message); } finally { btn.disabled = false; }
});
$('#lockLogout').addEventListener('click', () => leave());

// ---------- البيانات
async function startApp(fresh) {
  $('#loginScreen').classList.add('hidden'); $('#appShell').classList.remove('hidden');
  F.pin = readJson('pin', null); F.mustUnlock = !fresh; F.lastAct = Date.now();
  if (F.mustUnlock && pinOn()) lockPage();
  clearInterval(F.lockTimer); F.lockTimer = setInterval(checkIdle, 15000);
  F.data = readJson('state', null); F.log.rows = readJson('log', []);
  if (location.hash === '#ok') { F.tab = 'ok'; history.replaceState(null, '', location.pathname); }      // (جاي من الإشعار)
  render(); loadPin(); loadRing();
  await loadState();
}
const S = () => (F.data && F.data.state && !F.data.state.error ? F.data.state : null);
const quotesOf = st => st.rquotes || [];                                  // (sql/087) عروض المناديب: سعر متغيّر أو خصم
const nWaiting = st => st.docs.length + st.batches.length + quotesOf(st).length;
const waitingDecision = (op, id) => ((F.data && F.data.inbox) || []).find(i => i.op === op && String(i.id) === String(id) && !i.delivered && !i.error);
async function loadState(quiet) {
  try { F.data = await rpc('fin_link_state'); F.online = true; writeJson('state', F.data); }
  catch (e) {
    if (e.network) F.online = false;
    else if (e.auth) return leave(/متوقف/.test(e.message) ? e.message : 'انتهت الجلسة — ادخل تاني');
    else if (!quiet) toast(e.message, 'bad');
  }
  if (F.online && (!Ring.ready || !Ring.key || (Ring.on && !Ring.confirmed))) loadRing();
  clearInterval(F.timer);
  const waiting = ((F.data && F.data.inbox) || []).some(i => !i.delivered && !i.error) || (Ring.on && !Ring.confirmed);
  F.timer = setInterval(() => { if (document.visibilityState === 'visible' && F.user) loadState(true); }, waiting ? 15000 : 60000);
  // (السجل مفتوح: الجديد بيظهر لوحده، من غير ما اللي بيتقرا أو بيتكتب يتحرّك)
  if (F.tab === 'log') { paintHeader(); if (F.online && F.log.loaded && F.data.last_event > F.log.last) { if (window.scrollY < 200) loadLog(); else $('#logNew')?.classList.remove('hidden'); } }
  else if (!(quiet && $('#modalRoot').children.length)) render();
}
$('#refreshBtn').addEventListener('click', e => busy(e.currentTarget, async () => { await loadState(); if (F.tab === 'log') await loadLog(); if (F.online) toast('✅ اتحدّث', 'good'); }));
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !F.user) return; checkIdle(); loadState(true); });
window.addEventListener('online', () => { if (F.user) loadState(true); });
window.addEventListener('offline', () => { F.online = false; paintHeader(); });

function paintHeader() {
  const d = F.data, st = S(), bar = $('#connBar');
  $('#whoami').textContent = st ? st.actor : d && d.account ? d.account.name : '';
  let line = '', bad = false;
  if (d && d.as_of) {
    const mins = (Date.parse(d.server_time) - Date.parse(d.as_of)) / 60000;
    bad = !F.online || mins > 5;
    line = !F.online ? `📵 مفيش نت على الموبايل — دي آخر بيانات وصلت: ${fmtDateTime(d.as_of)}` : bad ? `⚠️ سيرفر المصنع مش متصل — دي آخر بيانات وصلت: ${fmtDateTime(d.as_of)}` : `🟢 متصل بالمصنع — البيانات لحد ${fmtTime(d.as_of)}`;
  } else if (!F.online) { bad = true; line = '📵 مفيش نت على الموبايل'; }
  bar.textContent = line; bar.classList.toggle('bad', bad); bar.classList.toggle('hidden', !line);
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === F.tab));
  const set = (k, v) => { const el = $(`[data-count="${k}"]`); el.textContent = v; el.classList.toggle('hidden', !v); };
  set('ok', st ? st.docs.filter(x => !waitingDecision('doc', x.id)).length + st.batches.filter(x => !waitingDecision('batch', x.id)).length + quotesOf(st).filter(x => !waitingDecision('rep_quote', x.id)).length : 0);
  set('notifs', st ? st.notifs.filter(x => x.id > Number(readJson('seen', 0))).length : 0);
}

const Tabs = {};
function render() {
  if (!F.user) return;
  paintHeader();
  const el = document.createElement('div'), d = F.data;
  if (!d) el.innerHTML = F.online ? '<div class="empty">⏳ جاري التحميل…</div>' : '<div class="empty">مفيش نت — افتح الصفحة تاني لما النت يرجع</div>';
  else if (!d.state) el.innerHTML = '<div class="panel"><div class="notice warn">⏳ لسه مفيش بيانات من سيرفر المصنع — أول ما يتصل بالنت هتظهر هنا لوحدها (في خلال دقيقة أو اتنين).</div></div>';
  else if (d.state.error) el.innerHTML = `<div class="panel"><div class="notice bad">${esc(d.state.error)}</div></div>`;
  else Tabs[F.tab](el, d.state);
  $('#page').replaceChildren(el);
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
function go(tab) { F.tab = tab; render(); window.scrollTo(0, 0); }

// ---------- 🔔 الرنة (sql/079): الموبايل بيرن لما ييجي طلب موافقة، حتى والصفحة مقفولة (سيرفر المصنع هو اللي بيبعت)
const Ring = { key: null, on: false, confirmed: false, ready: false, sub: null };
const isIphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
const canRing = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const to64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const subInfo = s => ({ endpoint: s.endpoint, p256dh: to64(s.getKey('p256dh')), auth: to64(s.getKey('auth')) });
async function subscribe(reg) {
  const old = await reg.pushManager.getSubscription(), k = old && old.options && old.options.applicationServerKey;
  if (old && (!k || to64(k) === Ring.key)) return old;
  if (old) await old.unsubscribe().catch(() => {});                       // (السيرفر عمل مفتاح جديد)
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: un64(Ring.key) });
}
const setRing = r => { Object.assign(Ring, { key: r.key, on: r.on, confirmed: r.confirmed, ready: true }); $$('[data-ring]').forEach(b => { b.innerHTML = ringHtml(b.dataset.ring); }); };
// (لو شغالة: بتتأكد إن الموبايل لسه متسجّل عند السيرفر، ولو اتشال بيتسجّل تاني)
async function loadRing() {
  try {
    const reg = canRing() && await navigator.serviceWorker.getRegistration();
    let r = await rpc('fin_link_push', {});
    Ring.key = r.key;
    if (reg && r.key && Notification.permission === 'granted' && await reg.pushManager.getSubscription()) { Ring.sub = await subscribe(reg); r = await rpc('fin_link_push', { p_sub: subInfo(Ring.sub) }); }
    setRing(r);
  } catch (_) {}
}
function ringHtml(where) {
  if (!Ring.ready || (where === 'ok' && Ring.on && Ring.confirmed)) return '';
  const note = (t, b = '', c = '') => `<div class="notice ${c}" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>${t}</span>${b}</div>`;
  if (Ring.on) return Ring.confirmed ? note('🔔 الرنة شغالة على الموبايل ده', '<button type="button" class="secondary small" data-ringoff>إيقاف</button>', 'good')
    : note('⏳ استنى رنة تجربة خلال دقيقة أو اتنين (سيرفر المصنع لازم يكون شغال)', '<button type="button" class="secondary small" data-ringoff>إيقاف</button>');
  if (!canRing()) return note(isIphone ? '🔔 عشان الآيفون يرن: دوس «مشاركة» ← «إضافة للشاشة الرئيسية»، وافتح الصفحة من الأيقونة الجديدة وارجع هنا' : '🔕 المتصفح ده مبيدعمش الرنة — افتح الصفحة من كروم');
  if (!Ring.key) return note('🔕 الرنة لسه مش جاهزة — جهاز سيرفر المصنع لازم يتحدّث لآخر نسخة ويتصل بالنت');
  if (Notification.permission === 'denied') return note('🔕 الإشعارات مقفولة للصفحة دي على الموبايل — افتحها من إعدادات المتصفح (إعدادات المواقع ← الإشعارات) وارجع هنا', '', 'warn');
  return note('🔔 خلّي الموبايل يرن لما ييجي طلب موافقة، حتى والصفحة مقفولة', '<button type="button" class="primary small" data-ringon>شغّل الرنة</button>');
}
document.addEventListener('click', e => {
  const on = e.target.closest('[data-ringon]'), off = e.target.closest('[data-ringoff]');
  if (on) busy(on, async () => {
    try {
      const p = await Notification.requestPermission();
      if (p !== 'granted') { setRing(Ring); return toast('لازم توافق على الإشعارات عشان الموبايل يرن', 'bad'); }
      await navigator.serviceWorker.register('sw.js');
      Ring.sub = await subscribe(await navigator.serviceWorker.ready);
      setRing(await rpc('fin_link_push', { p_sub: subInfo(Ring.sub) }));
      toast('✅ اتسجّل الموبايل — استنى رنة التجربة', 'good');
    } catch (ex) { toast(ex.network ? 'مفيش نت — جرّب تاني' : 'الرنة متفتحتش: ' + ex.message, 'bad'); }
  });
  if (off) busy(off, async () => { try { await ringOff(); toast('الرنة اتوقفت على الموبايل ده'); } catch (ex) { toast(ex.message, 'bad'); } });
});
async function ringOff() {
  const reg = canRing() && await navigator.serviceWorker.getRegistration(), s = reg && await reg.pushManager.getSubscription();
  if (s) { await s.unsubscribe().catch(() => {}); setRing(await rpc('fin_link_push', { p_off: s.endpoint })); }
  else setRing({ ...Ring, on: false, confirmed: false });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'open-ok' && F.user) { go('ok'); loadState(true); } });

// ---------- 📊 النهارده
const item = (title, side, sub, cls = '') => `<div class="mi ${cls}"><div class="mi-t"><div>${title}</div>${side ? `<div>${side}</div>` : ''}</div>${sub ? `<div class="mi-s">${sub}</div>` : ''}</div>`;
const join = (...xs) => xs.filter(Boolean).map(esc).join(' — ');
Tabs.home = (el, st) => {
  const sum = l => l.reduce((s, x) => s + Number(x.total ?? x.amount), 0), inv = st.invoices.filter(x => !['cancelled', 'rejected'].includes(x.status));
  const card = (l, v, mini) => `<div class="card"><small>${esc(l)}</small><strong>${v}</strong>${mini ? `<div class="mini">${esc(mini)}</div>` : ''}</div>`;
  const nOk = nWaiting(st), old = st.day !== cairoDay();
  const fold = (k, title, list, row, empty) => `<div class="panel"><details class="fold" data-k="${k}"${F.open.has(k) ? ' open' : ''}><summary><span>${title}</span><span class="badge">${list.length}</span></summary>${list.length ? list.map(row).join('') : `<div class="empty">${empty}</div>`}</details></div>`;
  el.innerHTML = `${old ? `<div class="notice warn">الأرقام دي ليوم ${esc(dayName(st.day))} — لسه مفيش بيانات من السيرفر بعده.</div>` : ''}
    ${nOk ? `<div class="notice warn" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><b>✅ ${nOk} مستني موافقتك</b><button type="button" class="primary small" data-go="ok">افتح</button></div>` : ''}
    <div class="grid cards">
      ${card('الفلوس في كل الحسابات', moneyHtml(st.treasury.closing), `${st.treasury.accounts.length} حساب`)}
      ${card('مبيعات اليوم', moneyHtml(sum(inv)), `${inv.length} فاتورة`)}
      ${card('دخل النهارده', moneyHtml(st.treasury.in, 'in'))}
      ${card('اتصرف النهارده', moneyHtml(st.treasury.out, 'out'))}
      ${card('مستحق على العملاء', moneyHtml(st.sales.due_total), `${Number(st.sales.due_count || 0)} فاتورة`)}
      ${card('عدّى ميعاد سدادها', moneyHtml(st.debt.overdue_amount, 'out'), `${Number(st.debt.overdue || 0)} عميل`)}
      ${card('علينا للموردين', moneyHtml(st.suppliers))}
      ${card('باتشات بتتعمل', st.running.length, `${st.done.length} خلصت النهارده`)}
    </div>
    ${fold('acc', '🏦 حسابات الخزنة', st.treasury.accounts, a => item(`<b>${esc(a.name)}</b>`, moneyHtml(a.closing), `دخل ${esc(money(a.in))} — اتصرف ${esc(money(a.out))}`), 'مفيش حسابات')}
    ${fold('moves', '💵 حركات الخزنة النهارده', st.moves, m => item(`${esc(MOVEMENT_LABELS[m.kind] || m.kind)}${m.party || m.title ? ' — ' + join(m.party, m.title) : ''}`, moneyHtml(m.amount, Number(m.amount) < 0 ? 'out' : 'in'), join(m.account, m.note, m.by, fmtTime(m.at))), 'مفيش حركات النهارده')}
    ${fold('inv', '🧾 فواتير النهارده', st.invoices, x => item(`<b>${esc(x.number)}</b> — ${esc(x.customer)}`, moneyHtml(x.total), join(SDOC_STATUS[x.status], x.by, fmtTime(x.at))), 'مفيش فواتير النهارده')}
    ${fold('late', '⏰ عملاء عدّى ميعادهم', st.late, x => item(`<b>${esc(x.name)}</b>`, moneyHtml(x.overdue, 'out'), join(x.days ? `متأخر ${x.days} يوم` : '', 'كل اللي عليه ' + money(x.balance))), 'مفيش حد متأخر')}
    ${fold('req', '🛒 مشتريات ومصروفات لسه مفتوحة', st.requests, x => item(`<b>${esc(x.title)}</b>`, moneyHtml(x.amount), join(x.number, KIND_LABELS[x.kind], x.supplier, STATUS_LABELS[x.status], x.by, fmtDate(x.at))), 'مفيش حاجة مفتوحة')}
    ${fold('run', '🏭 باتشات بتتعمل', st.running, x => item(`<b>${esc(x.number)}</b> — ${esc(x.product)}`, esc(kgText(x.quantity_kg)), join(x.code, x.customer, x.started ? 'جاري التنفيذ' : 'لسه مبدأش')), 'مفيش باتشات شغالة')}
    ${fold('done', '✅ خلصت النهارده', st.done, x => item(`<b>${esc(x.number)}</b> — ${esc(x.product)}`, esc(kgText(x.quantity_kg)), join(x.code, x.customer, fmtTime(x.at))), 'لسه مفيش')}
    ${fold('low', '📦 قربت تخلص في المخزن', st.low, x => item(esc(x.name), `<b>${esc(qtyText(x.qty))} ${x.kg ? 'كجم' : 'قطعة'}</b>`, `حد التنبيه ${esc(qtyText(x.min))}`), 'المخزن تمام')}`;
  el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  $$('details.fold', el).forEach(x => x.addEventListener('toggle', () => F.open[x.open ? 'add' : 'delete'](x.dataset.k)));
};

// ---------- ✅ الموافقات: عروض أسعار المناديب اللي سعرها اتغيّر (واصلة لمدير الحسابات كمان)، وعروض الأسعار والباتشات اللي اتبعتتله
const lineQty = l => l.price_unit === 'ton' ? `${qtyText(Number(l.quantity_kg) / 1000)} طن` : `${qtyText(l.package_count)} ${l.package_type} × ${qtyText(l.unit_weight_kg)} كجم`;
const rqQty = l => l.unit === 'ton' ? `${qtyText(Number(l.kg) / 1000)} طن (${l.type} ${qtyText(l.weight)} كجم)` : `${qtyText(l.count)} ${l.type} × ${qtyText(l.weight)} كجم`;
const rqDiff = l => l.list == null ? '<br><b>ملوش سعر في القائمة</b>' : Math.abs(Number(l.price) - Number(l.list)) < 0.005 ? '' : `<br><b class="money out">${Number(l.price) < Number(l.list) ? '▼ أقل من' : '▲ أعلى من'} القائمة ${esc(money(l.list))}</b>`;
Tabs.ok = (el, st) => {
  const seen = new Set(readJson('errs', [])), errs = F.data.inbox.filter(i => i.error && !seen.has(i.uid));
  const buttons = (op, x) => {
    const w = waitingDecision(op, x.id);
    return w ? `<div class="notice" style="margin:10px 0 0">⏳ قرارك اتبعت (${w.approve ? 'موافقة' : 'رفض'}) — مستني سيرفر المصنع يسجّله</div>`
      : `<div class="decide"><button type="button" class="good" data-yes="${op}:${x.id}">✅ موافق</button><button type="button" class="danger" data-nope="${op}:${x.id}">⛔ رفض</button></div>`;
  };
  const ask = x => `<div class="mi-s">بعته ${join(x.by, x.at ? fmtDateTime(x.at) : '')}${x.ask ? `<br><b>${esc(x.ask)}</b>` : ''}</div>`;
  el.innerHTML = `<div data-ring="ok">${ringHtml('ok')}</div>${errs.map(i => `<div class="notice bad" style="display:flex;justify-content:space-between;gap:10px;align-items:center"><span><b>${esc(i.label || '')}</b> — القرار متسجلش: ${esc(i.error)}</span><button type="button" class="secondary small" data-err="${esc(i.uid)}">تمام</button></div>`).join('')}
    ${quotesOf(st).map(x => `<div class="panel"><div class="mi-t"><h2>📱 عرض سعر من ${esc(x.rep)}</h2><strong>${moneyHtml(x.total)}</strong></div><div><b>${esc(x.customer)}</b></div>
      <div class="mi-s">${esc(fmtDateTime(x.at))}${x.note ? `<br><b>📝 ${esc(x.note)}</b>` : ''}</div>
      ${Number(x.discount) ? `<div class="notice bad" style="margin:10px 0">خصم ${esc(money(x.discount))} — ${esc(qtyText(Math.round(Number(x.discount) / Number(x.subtotal) * 10000) / 100))}% من ${esc(money(x.subtotal))}</div>` : ''}
      ${x.lines.map(l => item(`${esc(l.product)}${l.code ? ` <span class="muted">كود ${esc(l.code)}</span>` : ''}${esc(pebbleTag(l.pebble))}`, moneyHtml(l.line_total), `${esc(rqQty(l))} × ${esc(money(l.price))} ${l.unit === 'ton' ? 'للطن' : 'لل' + esc(l.type)}${rqDiff(l)}`)).join('')}
      <div class="mi-s">${join(Number(x.vat) ? 'ضريبة ' + money(x.vat) : '', 'واصل لمدير الحسابات كمان — أول قرار بيمشي')}</div>${buttons('rep_quote', x)}</div>`).join('')}
    ${st.docs.map(d => `<div class="panel"><div class="mi-t"><h2>عرض سعر ${esc(d.number)}</h2><strong>${moneyHtml(d.total)}</strong></div><div><b>${esc(d.customer)}</b>${d.site ? ` — 📍 ${esc(d.site)}` : ''}</div>${ask(d)}
      ${d.lines.map(l => item(`${esc(l.description)}${l.code ? ` <span class="muted">كود ${esc(l.code)}</span>` : ''}${esc(pebbleTag(l.pebble))}`, moneyHtml(l.line_total), `${esc(lineQty(l))} × ${esc(money(l.unit_price))}`)).join('')}
      <div class="mi-s">${join(Number(d.discount) ? 'خصم ' + money(d.discount) : '', Number(d.transport) ? 'نقل ' + money(d.transport) : '', Number(d.vat) ? 'ضريبة ' + money(d.vat) : '', d.note, 'كتبه ' + d.created_by)}</div>${buttons('doc', d)}</div>`).join('')}
    ${st.batches.map(b => `<div class="panel"><div class="mi-t"><h2>باتش ${esc(b.number)}</h2><strong>${esc(kgText(b.quantity_kg))}</strong></div><div><b>${esc(b.product)}</b>${b.code ? ` — كود ${esc(b.code)}` : ''}${esc(pebbleTag(b.pebble))}</div>${ask(b)}
      <div class="mi-s">${join(b.customer, ...b.packages.map(k => `${qtyText(k.count)} ${k.package_type} × ${qtyText(k.unit_weight_kg)} كجم`), b.note)}</div>${buttons('batch', b)}</div>`).join('')}
    ${nWaiting(st) ? '' : '<div class="panel"><div class="empty">✓ مفيش حاجة مستنية موافقتك</div></div>'}`;
  el.addEventListener('click', e => {
    const er = e.target.closest('[data-err]'); if (er) { writeJson('errs', [...seen, er.dataset.err].slice(-100)); return render(); }
    const b = e.target.closest('[data-yes],[data-nope]'); if (!b) return;
    const yes = !!b.dataset.yes, [op, id] = (b.dataset.yes || b.dataset.nope).split(':'), x = ({ doc: st.docs, batch: st.batches, rep_quote: quotesOf(st) })[op].find(v => String(v.id) === id);
    const label = op === 'rep_quote' ? `عرض سعر ${x.rep} — ${x.customer}` : op === 'doc' ? `عرض سعر ${x.number}` : `باتش ${x.number}`;
    busy(b, async () => {
      const note = await askBox(`${yes ? 'موافقة على' : 'رفض'} ${label}`, op !== 'batch' ? `${esc(x.customer)} — <b>${esc(money(x.total))}</b>${op === 'rep_quote' ? `<br>${yes ? 'المندوب هيبعته للعميل.' : 'السبب بيظهر للمندوب.'}` : ''}` : `${esc(x.product)} — <b>${esc(kgText(x.quantity_kg))}</b>${yes ? '' : '<br>الباتش هيتلغي.'}`,
        { ok: yes ? '✅ موافق' : '⛔ ارفض', cls: yes ? 'good' : 'danger', reason: !yes });
      if (note === null) return;
      try {
        const r = await rpc('fin_link_submit', { p_uid: uuid(), p_payload: { op, id: String(x.id), approve: yes, note: note || null, label, ...(op === 'doc' ? { total: String(x.total) } : {}) } });
        toast(r.delivered ? '✅ اتسجل القرار' : '📨 قرارك اتبعت — هيتسجل خلال دقيقة لو السيرفر متصل', 'good');
      } catch (ex) { toast(ex.network ? 'مفيش نت — القرار متبعتش، جرّب تاني' : ex.message, 'bad'); }
      await loadState(true);
    });
  });
};

// ---------- 🔔 الإشعارات
Tabs.notifs = (el, st) => {
  const seen = Number(readJson('seen', 0));
  el.innerHTML = `<div data-ring="all">${ringHtml('all')}</div><div class="panel"><h2>الإشعارات</h2>${st.notifs.map(n => item(`<b>${esc(n.title)}</b>`, '', `${n.body ? esc(n.body) + '<br>' : ''}${esc(timeAgo(n.at))}`, n.id > seen ? 'unread' : '')).join('') || '<div class="empty">مفيش إشعارات لسه</div>'}</div>`;
  if (st.notifs.length && !F.locked) { writeJson('seen', Math.max(seen, ...st.notifs.map(n => n.id))); setTimeout(paintHeader, 1500); }
};

// ---------- 👀 مين عمل إيه
const AREAS = {
  money: ['💰 الخزنة والمشتريات', ['spend_requests', 'spend_request_lines', 'treasury_movements', 'treasury_accounts', 'cheques', 'cheque_events', 'cash_journals', 'cash_journal_lines', 'purchase_receipts', 'purchase_receipt_lines', 'purchase_returns', 'purchase_return_lines', 'suppliers', 'employee_advances', 'branch_transfers', 'expense_items', 'direct_entries']],
  sales: ['🧾 المبيعات والعملاء', ['sales_docs', 'sales_doc_lines', 'sales_doc_edits', 'exit_permits', 'sales_returns', 'sales_return_lines', 'customers', 'price_list', 'price_changes', 'order_status_log', 'order_messages', 'order_holds', 'delivery_notes', 'delivery_note_lines', 'debt_due_dates', 'debt_followups',
    'rep_orders', 'rep_order_lines', 'rep_collections', 'rep_returns', 'rep_commissions', 'rep_settlements', 'sales_reps', 'sample_requests', 'sample_request_lines', 'sample_approvals', 'rep_complaints', 'rep_complaint_lines',
    'branch_orders', 'branch_order_lines', 'branch_order_adds', 'branch_order_edits', 'branch_bills', 'branch_bill_invoices', 'branch_returns', 'sales_branches']],
  make: ['🏭 التصنيع', ['batches', 'batch_packages', 'batch_pack_adjustments', 'batch_reviews', 'batch_closures', 'batch_leftovers', 'leftovers', 'products', 'product_packaging', 'production_plans', 'production_plan_batches', 'stock_orders', 'stock_order_lines']],
  stock: ['📦 المخزن', ['stock_movements', 'stock_transfers', 'stock_transfer_lines', 'packaging_items', 'stores', 'drum_lots', 'ready_counts', 'ready_count_lines']],
  admin: ['👥 الموظفين والإعدادات', ['profiles', 'user_roles', 'auth_users', 'app_pins', 'company_info', 'employees', 'attendance', 'order_statuses']],
};
// (أقسام ملهاش اسم في صفحة السجل بتاعة البرنامج)
const T2 = { batch_closures: 'قفل الباتشات', batch_pack_adjustments: 'تعبئة الباتشات', batch_reviews: 'مراجعة الباتشات', branch_bill_invoices: 'فواتير مجمّعة', branch_bills: 'فواتير مجمّعة', branch_order_adds: 'طلبات الفروع',
  branch_order_edits: 'طلبات الفروع', branch_orders: 'طلبات الفروع', branch_returns: 'مرتجعات الفروع', branch_transfers: 'تحويلات الفروع', cash_journal_lines: 'يومية الخزنة', cash_journals: 'يومية الخزنة', expense_items: 'بنود المصروفات',
  rep_returns: 'مرتجعات المناديب', sales_doc_edits: 'تعديل الفواتير', sales_return_lines: 'أصناف المرتجعات', sales_returns: 'المرتجعات' };
const areaLabel = t => AUDIT_TABLES[t] || T2[t] || t;
// كلام الأقسام دي وقت الإضافة
const INS = {
  cash_journals: n => `يومية ${n.number || ''} — يوم ${n.day ? fmtDate(n.day) : ''}`,
  cash_journal_lines: (n, m) => `سطر في يومية الخزنة: ${money(n.amount)}${[n.item, n.party_text, m.customer, m.supplier, m.employee, m.other, n.note].filter(Boolean).map(x => ' — ' + x).join('')}`,
  branch_orders: (n, m) => `طلب جديد من ${m.branch || 'فرع'}${n.ext_customer ? ' — للعميل ' + n.ext_customer : ''}${m.doc ? ' (' + m.doc + ')' : ''}`,
  branch_order_adds: (n, m) => `${m.branch || 'الفرع'} زوّد على الطلب${m.doc ? ' ' + m.doc : ''}: ${money(n.total_before)} ← ${money(n.total_after)}`,
  branch_order_edits: (n, m) => `${m.branch || 'الفرع'} ${n.cancelled ? 'لغى' : 'عدّل'} الطلب${m.doc ? ' ' + m.doc : ''}${n.cancelled ? '' : `: ${money(n.total_before)} ← ${money(n.total_after)}`}${n.reason ? ' — ' + n.reason : ''}`,
  branch_transfers: (n, m) => `تحويل فلوس من ${m.branch || 'فرع'}: ${money(n.amount)}${n.note ? ' — ' + n.note : ''}`,
  branch_returns: (n, m) => `مرتجع من ${m.branch || 'فرع'}: ${money(n.branch_total)}${n.note ? ' — ' + n.note : ''}`,
  rep_returns: (n, m) => `طلب مرتجع من المندوب ${m.rep || ''}${m.customer ? ' — ' + m.customer : ''}${n.reason ? ' — ' + n.reason : ''}`,
  sales_returns: (n, m) => `مرتجع ${n.number}: ${money(n.total)}${m.customer ? ' — ' + m.customer : ''}${n.reason ? ' — ' + n.reason : ''}`,
  sales_return_lines: n => `سطر ${n.line_no}: ${n.description}${n.code ? ' كود ' + n.code : ''} — ${lineQtyText(n)} = ${money(n.line_total)}`,
  sales_doc_edits: (n, m) => `طلب تعديل ${m.doc || 'فاتورة'}: الإجمالي الجديد ${money(n.new_total)}${n.reason ? ' — ' + n.reason : ''}`,
  batch_closures: (n, m) => `اتقفل باتش ${m.batch || ''}${n.reason ? ' — ' + n.reason : ''}`,
  batch_reviews: (n, m) => `اتراجع باتش ${m.batch || ''}${n.note ? ' — ' + n.note : ''}`,
  batch_pack_adjustments: (n, m) => `تعبئة باتش ${m.batch || ''}: ${Number(n.delta) > 0 ? '+' : ''}${qtyText(n.delta)} ${n.package_type} × ${qtyText(n.unit_weight_kg)} كجم`,
  branch_bills: (n, m) => `فاتورة مجمّعة ${n.number}${m.branch ? ' — ' + m.branch : ''}`,
  branch_bill_invoices: (n, m) => `فاتورة ${m.doc || ''} في الفاتورة المجمّعة`,
  expense_items: n => `بند مصروفات جديد: ${n.name}`,
};
// خطوات مهمة في التعديل (بدل أسامي الخانات)
const STEPS = [
  ['finance_review', 'waiting', 'اتبعت لمسؤول المالية يوافق'], ['approval_status', 'waiting', 'اتبعت لمسؤول المالية يوافق'], ['approval_status', 'approved', 'اتوافق عليه'], ['approval_status', 'rejected', 'اترفض'],
  ['confirmed_at', null, 'العميل أكّد الطلب'], ['started_at', null, 'بدأ التنفيذ'], ['received_at', null, 'تم التسليم'], ['closed_at', null, 'اتقفل'], ['deleted_at', null, 'اتمسح'],
];
// (سطور العملية: بتبان تحت العملية نفسها مش لوحدها)
const isDetail = t => /_lines$/.test(t) || ['batch_packages', 'stock_movements', 'batch_leftovers', 'order_status_log', 'order_holds', 'production_plan_batches', 'drum_lots', 'cheque_events', 'branch_bill_invoices'].includes(t);
// كلام البرنامج نفسه (auditSummary) بالأسامي اللي جاية مع السطر
function evText(e) {
  const n = e.new_data || {}, o = e.old_data || {}, d = e.new_data || e.old_data || {}, nm = e.nm || {}, t = e.table_name;
  if (nm.product) AuditNames.products.set(Number(d.product_id), nm.product);
  if (nm.material) AuditNames.materials.set(Number(d.material_id), nm.material);
  if (nm.employee) AuditNames.employees.set(Number(d.employee_id), nm.employee);
  if (nm.batch) AuditNames.batches.set(Number(d.batch_id || d.continues_batch_id), nm.batch);
  if (nm.store) STORE_LABELS[d.store] = nm.store;
  let s, steps = [];
  if (e.action === 'update') {
    // (اللي بقى فاضي مبيوصلش، واللي ملوش اسم عربي مبيتعرضش)
    for (const k of Object.keys(o)) if (!(k in n)) n[k] = null;
    steps = STEPS.filter(([k, v]) => n[k] != null && n[k] !== o[k] && (v === null || n[k] === v)).map(x => x[2]);
    for (const k of Object.keys(n)) if (n[k] !== o[k] && (!AUDIT_FIELDS[k] || (k === 'status' && t === 'batches' && steps.length && !BATCH_STATUS_LABELS[n[k]]))) delete n[k];
  }
  if (t === 'employees' && e.action === 'insert') s = `موظف جديد: ${n.name}`;
  else if (e.action === 'delete' && t !== 'user_roles') s = `اتمسح: ${d.name || d.title || d.item || d.description || d.number || nm.customer || nm.product || areaLabel(t)}`;
  else if (e.action === 'insert' && INS[t]) s = INS[t](n, nm);
  else s = auditSummary({ ...e, new_data: e.new_data ? n : null, old_data: e.old_data ? o : null });
  if (steps.length) s = /تحديث$/.test(s) ? s.replace(/تحديث$/, steps.join('، ')) : s + '، ' + steps.join('، ');
  if (e.action === 'update' && T2[t]) s = `${T2[t]}${n.number ? ' ' + n.number : ''}: ${s}`;
  if (e.action === 'insert' && !INS[t] && / ← /.test(s) && /: — ← /.test(s)) s = `إضافة${d.number || d.name || d.title || d.item || nm.product ? ': ' + (d.number || d.name || d.title || d.item || nm.product) : ''}${d.amount ? ' — ' + money(d.amount) : ''}${d.note ? ' — ' + d.note : ''}`;
  if (t !== 'spend_requests') s = s.split(STATUS_LABELS.approved).join('معتمد');
  s = s.replace(/← customer(?![a-z])/, '← العميل').replace(/← rep(?![a-z])/, '← مندوب').replace(/← branch(?![a-z])/, '← فرع');
  if (s === 'تحديث') s = 'تعديل' + (d.name || d.title || d.number || d.label || nm.product || nm.batch ? ': ' + (d.name || d.title || d.number || d.label || nm.product || nm.batch) : '');
  if (nm.pack) s = s.replace(/صنف تعبئة رقم \d+/, nm.pack);
  if (nm.customer) s = s.replace(/عميل رقم \d+/, nm.customer);
  if (nm.doc) s = s.replace(/فاتورة رقم \d+/, 'فاتورة ' + nm.doc);
  if (nm.request) s = s.replace(/رقم \(\d+\)/, nm.request);
  return { text: s, about: ['customer', 'supplier', 'employee', 'account', 'doc', 'batch', 'branch', 'rep'].map(k => nm[k]).filter(v => v && !s.includes(v)) };
}
// كل اللي اتسجل في نفس العملية (نفس الوقت بالظبط ونفس الشخص) = سطر واحد
function groupOps(rows) {
  const out = [];
  for (const r of rows) { const g = out[out.length - 1]; if (g && g.at === r.at && g.actor === r.actor) g.rows.push(r); else out.push({ at: r.at, actor: r.actor, who: r.who, rows: [r] }); }
  for (const g of out) {
    g.rows.sort((a, b) => a.id - b.id);
    g.head = g.rows.find(r => !isDetail(r.table_name) && r.action === 'insert') || g.rows.find(r => !isDetail(r.table_name)) || g.rows[0];
  }
  return out;
}
const logRange = () => { const L = F.log, t = cairoDay(); return L.day === 'today' ? [t, t] : L.day === 'yest' ? [shiftDay(t, -1), shiftDay(t, -1)] : L.day === 'week' ? [shiftDay(t, -6), t] : L.day === 'pick' && L.date ? [L.date, L.date] : [null, null]; };
let logToken = 0;
async function loadLog(older) {
  const L = F.log, my = ++logToken, [from, to] = logRange(), plain = !L.q && !L.actor && !L.area && L.day === 'all';
  try {
    const r = await rpc('fin_link_events', { p_actor: L.actor || null, p_areas: L.area ? AREAS[L.area][1] : null, p_from: from, p_to: to, p_q: L.q.trim() || null, p_before: older && L.rows.length ? L.rows[L.rows.length - 1].id : null, p_limit: 150 });
    if (my !== logToken) return;
    L.rows = older ? L.rows.concat(r.rows) : r.rows; L.more = r.more; L.loaded = true; L.err = '';
    if (!older) { L.last = F.data ? F.data.last_event : 0; if (plain) writeJson('log', r.rows); }
  } catch (e) { if (my !== logToken) return; if (e.auth) return leave('انتهت الجلسة — ادخل تاني'); L.err = e.network ? 'مفيش نت — دي آخر حركات وصلت الموبايل' : e.message; if (e.network && !plain) L.rows = readJson('log', []); }
  if (F.tab === 'log') paintLog();
}
function paintLog() {
  const box = $('#logList'), L = F.log; if (!box) return;
  $('#logNew').classList.add('hidden');
  let day = '';
  box.innerHTML = (L.err ? `<div class="notice warn">${esc(L.err)}</div>` : '') + (groupOps(L.rows).map(g => {
    const d = cairoDay(g.at), h = d !== day ? `<div class="day-head">${esc(dayName(day = d))}</div>` : '', m = evText(g.head), rest = g.rows.filter(r => r !== g.head);
    return `${h}<div class="mi"><div class="mi-t"><b>${esc(g.who || 'النظام (لوحده)')}</b><span class="muted nowrap">${esc(fmtTime(g.at))}</span></div>
      <div style="margin-top:4px">${esc(m.text)}</div><div class="mi-s"><span class="badge">${esc(areaLabel(g.head.table_name))}</span> ${esc(m.about.join(' — '))}</div>
      ${rest.length ? `<details><summary>التفاصيل (${rest.length})</summary>${rest.map(r => `<div>• ${esc(evText(r).text)}</div>`).join('')}</details>` : ''}</div>`;
  }).join('') || `<div class="empty">${L.loaded ? 'مفيش حركات هنا' : '⏳ جاري التحميل…'}</div>`) + (L.more ? '<div class="modal-actions" style="justify-content:center"><button type="button" class="secondary" data-older>⬇️ حركات أقدم</button></div>' : '');
}
Tabs.log = (el, st) => {
  const L = F.log, opt = (v, l, c) => `<option value="${esc(v)}"${v === c ? ' selected' : ''}>${esc(l)}</option>`;
  People.map = new Map(st.people.map(p => [p.id, p.name]));
  el.innerHTML = `<div class="panel"><div class="log-filters">
      <input type="search" id="lgQ" placeholder="🔎 بحث" value="${esc(L.q)}" aria-label="بحث">
      <select id="lgWho" aria-label="الموظف">${opt('', 'كل الموظفين', L.actor)}${byName(st.people).map(p => opt(p.id, p.name, L.actor)).join('')}${opt('system', 'النظام (لوحده)', L.actor)}</select>
      <select id="lgArea" aria-label="القسم">${opt('', 'كل الأقسام', L.area)}${Object.entries(AREAS).map(([k, a]) => opt(k, a[0], L.area)).join('')}</select>
      <select id="lgDay" aria-label="اليوم">${[['all', 'كل الأيام'], ['today', 'النهارده'], ['yest', 'امبارح'], ['week', 'آخر 7 أيام'], ['pick', 'يوم معيّن…']].map(([k, l]) => opt(k, l, L.day)).join('')}</select>
      <input type="date" id="lgDate" class="${L.day === 'pick' ? '' : 'hidden'}" value="${esc(L.date)}" max="${cairoDay()}" min="${shiftDay(cairoDay(), -90)}" aria-label="يوم معيّن"></div>
    <button type="button" class="primary small hidden" id="logNew">⬆️ فيه حركات جديدة</button>
    <div id="logList"></div><div class="mi-s">الصفحة دي فيها آخر 90 يوم — السجل الكامل في البرنامج.</div></div>`;
  const on = (sel, ev, f) => $(sel, el).addEventListener(ev, f);
  on('#lgQ', 'input', debounce(e => { L.q = e.target.value; loadLog(); }));
  on('#lgWho', 'change', e => { L.actor = e.target.value; loadLog(); });
  on('#lgArea', 'change', e => { L.area = e.target.value; loadLog(); });
  on('#lgDay', 'change', e => { L.day = e.target.value; $('#lgDate', el).classList.toggle('hidden', L.day !== 'pick'); if (L.day !== 'pick' || L.date) loadLog(); });
  on('#lgDate', 'change', e => { L.date = e.target.value; loadLog(); });
  on('#logNew', 'click', () => { window.scrollTo(0, 0); loadLog(); });
  on('#logList', 'click', e => { const b = e.target.closest('[data-older]'); if (b) busy(b, () => loadLog(true)); });
  setTimeout(() => { paintLog(); loadLog(); });
};

// ---------- التشغيل
(async () => {
  try { const { data } = await sb.auth.getSession(); if (data && data.session && data.session.user) { F.user = data.session.user; return startApp(false); } } catch (_) {}
  showLogin();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
